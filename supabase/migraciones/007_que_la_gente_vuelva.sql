-- 007: notificaciones, lista de espera, repetir partido, pagos, nivel y asistencia
-- Pegar completo en el SQL Editor de Supabase. Se puede ejecutar más de una vez.
-- Publicar la versión de la app que la usa DESPUÉS de ejecutarla.
-- Las notificaciones al teléfono necesitan además supabase/functions/enviar-avisos.

-- ---------------------------------------------------------------- 1) Avisos
-- Ahora también pueden ser de una reserva, vencer y enviarse al teléfono.
alter table public.avisos
  add column if not exists booking_id uuid references public.bookings (id) on delete cascade,
  add column if not exists vence_at timestamptz;

do $$
begin
  if not exists (select 1 from information_schema.columns
                  where table_schema = 'public' and table_name = 'avisos' and column_name = 'enviado_at') then
    alter table public.avisos add column enviado_at timestamptz;
    update public.avisos set enviado_at = now(); -- los antiguos no se envían
  end if;
end $$;

alter table public.avisos alter column match_id drop not null;
alter table public.avisos drop constraint if exists avisos_tipo_check;
alter table public.avisos add constraint avisos_tipo_check check (tipo in
  ('cambio', 'cancelado', 'cupo', 'falta', 'recordatorio', 'repetir', 'reserva_si', 'reserva_no'));
alter table public.avisos drop constraint if exists avisos_de_algo;
alter table public.avisos add constraint avisos_de_algo check (num_nonnulls(match_id, booking_id) = 1);

-- Estos se generan solos: uno por persona y partido o reserva.
create unique index if not exists avisos_unicos_partido on public.avisos (user_id, match_id, tipo)
  where tipo in ('recordatorio', 'falta', 'repetir') and match_id is not null;
create unique index if not exists avisos_unicos_reserva on public.avisos (user_id, booking_id, tipo)
  where tipo = 'recordatorio' and booking_id is not null;
create index if not exists avisos_por_enviar on public.avisos (created_at) where enviado_at is null;

-- Comienzo de un partido o reserva, en hora de Chile.
create or replace function public.comienzo(p_fecha date, p_hora time)
returns timestamptz
language sql
stable
set search_path = ''
as $$ select (p_fecha + coalesce(p_hora, time '23:59')) at time zone 'America/Santiago' $$;

-- ------------------------------------------------------- 2) Lista de espera
create table if not exists public.lista_espera (
  id bigint generated always as identity primary key, -- también es el orden de llegada
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (match_id, user_id)
);

alter table public.lista_espera enable row level security;
revoke all on public.lista_espera from public, anon, authenticated;
grant select, delete on public.lista_espera to authenticated;

drop policy if exists "Ver listas de espera" on public.lista_espera;
create policy "Ver listas de espera" on public.lista_espera for select to authenticated using (true);
drop policy if exists "Salir de la lista" on public.lista_espera;
create policy "Salir de la lista" on public.lista_espera for delete to authenticated
  using (user_id = (select auth.uid()));

create or replace function public.entrar_lista_espera(p_partido uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  partido public.matches;
begin
  select * into partido from public.matches where id = p_partido for update;
  if not found or partido.cancelled_at is not null
     or public.comienzo(partido.match_date, partido.start_time) <= now() then
    raise exception 'Este partido ya no recibe jugadores.';
  end if;
  if exists (select 1 from public.match_participants where match_id = p_partido and user_id = auth.uid()) then
    raise exception 'Ya estás en este partido.';
  end if;
  if (select count(*) from public.match_participants where match_id = p_partido) < partido.max_players then
    raise exception 'Se acaba de liberar un cupo: ya puedes unirte.';
  end if;
  insert into public.lista_espera (match_id, user_id) values (p_partido, auth.uid())
  on conflict (match_id, user_id) do nothing;
end;
$$;

revoke all on function public.entrar_lista_espera(uuid) from public, anon;
grant execute on function public.entrar_lista_espera(uuid) to authenticated;

-- Da los cupos libres a quienes esperan, por orden de llegada.
-- Si no espera nadie y falta poco, avisa a quien organiza.
create or replace function public.avanzar_lista(p_partido uuid, p_salio uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  partido public.matches;
  inicio timestamptz;
  inscritos integer;
  siguiente uuid;
begin
  select * into partido from public.matches where id = p_partido for update;
  if not found or partido.cancelled_at is not null then return; end if;
  inicio := public.comienzo(partido.match_date, partido.start_time);
  if inicio <= now() then return; end if;

  loop
    select count(*) into inscritos from public.match_participants where match_id = p_partido;
    exit when inscritos >= partido.max_players;
    select user_id into siguiente from public.lista_espera
     where match_id = p_partido order by id limit 1;
    exit when not found;

    delete from public.lista_espera where match_id = p_partido and user_id = siguiente;
    insert into public.match_participants (match_id, user_id, status, team)
    values (p_partido, siguiente, 'joined', 'Sin equipo')
    on conflict (match_id, user_id) do nothing;
    insert into public.avisos (user_id, match_id, tipo, texto, vence_at)
    values (siguiente, p_partido, 'cupo',
      format('¡Entraste! Se liberó un cupo en el partido de %s del %s. Si no puedes ir, sal del partido.',
        partido.sport, to_char(inicio at time zone 'America/Santiago', 'DD/MM "a las" HH24:MI')), inicio);
  end loop;

  -- Estaba completo y alguien salió sin reemplazo.
  if p_salio is not null and p_salio <> partido.creator_id
     and inscritos = partido.max_players - 1 and inicio < now() + interval '48 hours' then
    insert into public.avisos (user_id, match_id, tipo, texto, vence_at)
    values (partido.creator_id, p_partido, 'falta',
      format('Alguien salió y falta 1 jugador para tu partido de %s del %s.',
        partido.sport, to_char(inicio at time zone 'America/Santiago', 'DD/MM "a las" HH24:MI')), inicio)
    on conflict do nothing;
  end if;
end;
$$;

revoke all on function public.avanzar_lista(uuid, uuid) from public, anon, authenticated;

create or replace function public.al_salir_jugador()
returns trigger language plpgsql security definer set search_path = ''
as $$ begin perform public.avanzar_lista(old.match_id, old.user_id); return null; end; $$;
revoke all on function public.al_salir_jugador() from public, anon, authenticated;

drop trigger if exists al_salir_jugador on public.match_participants;
create trigger al_salir_jugador after delete on public.match_participants
  for each row execute function public.al_salir_jugador();

-- Al cambiar un partido: más cupos hacen avanzar la lista, otra fecha renueva los
-- recordatorios y cancelarlo avisa a quienes esperaban.
create or replace function public.al_cambiar_partido()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.cancelled_at is not null then
    if old.cancelled_at is null then
      delete from public.avisos where match_id = new.id and tipo in ('recordatorio', 'falta', 'cupo', 'repetir');
      insert into public.avisos (user_id, match_id, tipo, texto)
      select user_id, new.id, 'cancelado',
             format('Se canceló el partido de %s en que estabas en espera.', new.sport)
        from public.lista_espera where match_id = new.id;
      delete from public.lista_espera where match_id = new.id;
    end if;
    return null;
  end if;
  if (old.match_date, old.start_time) is distinct from (new.match_date, new.start_time) then
    delete from public.avisos where match_id = new.id and tipo in ('recordatorio', 'falta');
  end if;
  if new.max_players > old.max_players then perform public.avanzar_lista(new.id); end if;
  return null;
end;
$$;
revoke all on function public.al_cambiar_partido() from public, anon, authenticated;

drop trigger if exists al_cambiar_partido on public.matches;
create trigger al_cambiar_partido
  after update of match_date, start_time, max_players, cancelled_at on public.matches
  for each row execute function public.al_cambiar_partido();

-- Igual que en la 006, con dos diferencias: la lista de espera puede inscribir a
-- otra persona, y quien entra deja de esperar.
create or replace function public.controlar_cupo()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  partido public.matches;
  inscritos integer;
begin
  -- auth.uid() es nulo solo en el SQL Editor o con la clave de servicio.
  -- Con profundidad mayor que 1, quien inscribe es avanzar_lista y no una persona.
  if auth.uid() is not null and pg_catalog.pg_trigger_depth() = 1
     and new.user_id is distinct from auth.uid() then
    raise exception 'Solo puedes inscribirte a ti.';
  end if;

  select * into partido from public.matches where id = new.match_id for update;

  if partido.cancelled_at is not null or partido.status is distinct from 'active' then
    raise exception 'Este partido fue cancelado.';
  end if;
  if public.comienzo(partido.match_date, partido.start_time) <= now() then
    raise exception 'Este partido ya comenzó.';
  end if;

  select count(*) into inscritos
    from public.match_participants
   where match_id = new.match_id
     and user_id is distinct from new.user_id; -- repetirse lo rechaza la propia tabla
  if inscritos >= partido.max_players then
    raise exception 'Este partido ya está completo.';
  end if;

  delete from public.lista_espera where match_id = new.match_id and user_id = new.user_id;
  return new;
end;
$$;

-- Después de empezar nadie se borra: la asistencia y los pagos quedan registrados.
create or replace function public.partido_por_empezar(p_partido uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.matches
                  where id = p_partido and public.comienzo(match_date, start_time) > now())
$$;
revoke all on function public.partido_por_empezar(uuid) from public, anon;
grant execute on function public.partido_por_empezar(uuid) to authenticated;

drop policy if exists "Salir de un partido propio" on public.match_participants;
create policy "Salir de un partido propio"
  on public.match_participants for delete to authenticated
  using (user_id = (select auth.uid()) and public.partido_por_empezar(match_id));

-- ------------------------------------------------- 3) Pagos y asistencia
-- Tabla aparte: cada pago lo ven solo quien organiza y la propia persona.
create table if not exists public.control_inscritos (
  inscrito_id uuid primary key references public.match_participants (id) on delete cascade,
  match_id uuid not null references public.matches (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  pagado_at timestamptz,
  asistio boolean -- nulo: quien organiza no lo ha marcado
);
create index if not exists control_por_persona on public.control_inscritos (user_id);

alter table public.control_inscritos enable row level security;
revoke all on public.control_inscritos from public, anon, authenticated;
grant select on public.control_inscritos to authenticated;

drop policy if exists "Ver mi control o el de mi partido" on public.control_inscritos;
create policy "Ver mi control o el de mi partido"
  on public.control_inscritos for select to authenticated
  using (user_id = (select auth.uid())
         or exists (select 1 from public.matches m
                     where m.id = match_id and m.creator_id = (select auth.uid())));

create or replace function public.marcar_pago(p_inscrito uuid, p_pago boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.control_inscritos (inscrito_id, match_id, user_id, pagado_at)
  select mp.id, mp.match_id, mp.user_id, case when p_pago then now() end
    from public.match_participants mp
    join public.matches m on m.id = mp.match_id
   where mp.id = p_inscrito and m.creator_id = auth.uid() and m.cancelled_at is null
  on conflict (inscrito_id) do update set pagado_at = excluded.pagado_at;
  if not found then
    raise exception 'Solo quien organiza puede marcar los pagos.';
  end if;
end;
$$;
revoke all on function public.marcar_pago(uuid, boolean) from public, anon;
grant execute on function public.marcar_pago(uuid, boolean) to authenticated;

create or replace function public.marcar_asistencia(p_inscrito uuid, p_asistio boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.control_inscritos (inscrito_id, match_id, user_id, asistio)
  select mp.id, mp.match_id, mp.user_id, p_asistio
    from public.match_participants mp
    join public.matches m on m.id = mp.match_id
   where mp.id = p_inscrito and m.creator_id = auth.uid() and m.cancelled_at is null
     and public.comienzo(m.match_date, m.start_time) <= now()
  on conflict (inscrito_id) do update set asistio = excluded.asistio;
  if not found then
    raise exception 'Solo quien organiza puede marcar la asistencia, cuando el partido empiece.';
  end if;
end;
$$;
revoke all on function public.marcar_asistencia(uuid, boolean) from public, anon;
grant execute on function public.marcar_asistencia(uuid, boolean) to authenticated;

-- Asistencia de varias personas. La de otros se entrega desde 3 partidos marcados,
-- para no juzgar a nadie por uno solo. No cuenta los partidos que uno mismo organiza.
create or replace function public.asistencia_de(p_personas uuid[])
returns table (user_id uuid, partidos integer, asistidos integer)
language sql
stable
security definer
set search_path = ''
as $$
  select c.user_id, count(*)::integer, (count(*) filter (where c.asistio))::integer
    from public.control_inscritos c
    join public.matches m on m.id = c.match_id
   where c.user_id = any (p_personas[1:60])
     and c.asistio is not null
     and m.creator_id <> c.user_id
   group by c.user_id
  having count(*) >= 3 or c.user_id = auth.uid()
$$;
revoke all on function public.asistencia_de(uuid[]) from public, anon;
grant execute on function public.asistencia_de(uuid[]) to authenticated;

-- --------------------------------------- 4) Nivel por deporte y preferencia
alter table public.profiles
  add column if not exists niveles jsonb not null default '{}'::jsonb,
  add column if not exists avisar_faltan boolean not null default false;

comment on column public.profiles.niveles is
  'Nivel que declara la persona. Ej: {"futbol":"intermedio","padel":"principiante"}';
comment on column public.profiles.avisar_faltan is
  'Quiere saber cuando falte 1 jugador para un partido en su ciudad.';

alter table public.profiles drop constraint if exists profiles_niveles_validos;
alter table public.profiles add constraint profiles_niveles_validos
  check (jsonb_typeof(niveles) = 'object' and length(niveles::text) < 300);

-- ---------------------------------------------------- 5) Repetir un partido
-- Invita a quienes jugaron el anterior. Devuelve a cuántas personas se avisó.
create or replace function public.avisar_repeticion(p_nuevo uuid, p_anterior uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  nuevo public.matches;
  avisados integer;
begin
  select * into nuevo from public.matches
   where id = p_nuevo and creator_id = auth.uid() and cancelled_at is null;
  if not found or p_nuevo = p_anterior
     or not exists (select 1 from public.matches where id = p_anterior and creator_id = auth.uid()) then
    raise exception 'Solo quien organizó el partido puede repetirlo.';
  end if;

  insert into public.avisos (user_id, match_id, tipo, texto, vence_at)
  select mp.user_id, p_nuevo, 'repetir',
         format('%s repite el partido de %s: %s en %s. ¿Te sumas?',
           coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Quien organizó'), nuevo.sport,
           to_char(nuevo.match_date + nuevo.start_time, 'DD/MM "a las" HH24:MI'), nuevo.location_text),
         public.comienzo(nuevo.match_date, nuevo.start_time)
    from public.match_participants mp
    left join public.profiles p on p.id = nuevo.creator_id
   where mp.match_id = p_anterior and mp.user_id <> nuevo.creator_id
  on conflict do nothing;
  get diagnostics avisados = row_count;
  return avisados;
end;
$$;
revoke all on function public.avisar_repeticion(uuid, uuid) from public, anon;
grant execute on function public.avisar_repeticion(uuid, uuid) to authenticated;

-- ------------------------------------------- 6) Respuesta a una solicitud
create or replace function public.al_responder_reserva()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  donde text;
  cuando text := to_char(new.booking_date::date + new.start_time::time, 'DD/MM "a las" HH24:MI');
begin
  -- cancelled_at indica que la canceló la propia persona.
  if new.status = old.status or new.status not in ('confirmed', 'rejected')
     or new.cancelled_at is not null or new.user_id is not distinct from auth.uid() then
    return null;
  end if;
  select concat_ws(', ', c.name, v.name) into donde
    from public.courts c join public.venues v on v.id = c.venue_id where c.id = new.court_id;

  insert into public.avisos (user_id, booking_id, tipo, texto, vence_at)
  select p.id, new.id,
         case new.status when 'confirmed' then 'reserva_si' else 'reserva_no' end,
         case new.status when 'confirmed' then format('Aprobaron tu reserva en %s para el %s.', donde, cuando)
                         else format('No aprobaron tu reserva en %s para el %s. Prueba con otra hora.', donde, cuando) end,
         public.comienzo(new.booking_date::date, new.start_time::time)
    from public.profiles p where p.id = new.user_id;
  return null;
end;
$$;
revoke all on function public.al_responder_reserva() from public, anon, authenticated;

drop trigger if exists al_responder_reserva on public.bookings;
create trigger al_responder_reserva after update of status on public.bookings
  for each row execute function public.al_responder_reserva();

-- ------------------------- 7) Recordatorios y "falta un jugador" (cada 15 minutos)
create or replace function public.generar_avisos_programados()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ahora constant timestamp := now() at time zone 'America/Santiago';
begin
  -- Partidos que empiezan en las próximas 3 horas.
  insert into public.avisos (user_id, match_id, tipo, texto, vence_at)
  select mp.user_id, m.id, 'recordatorio',
         format('Hoy juegas %s a las %s en %s.', m.sport, to_char(m.start_time, 'HH24:MI'),
           coalesce(m.location_text, m.city, 'lugar por definir')),
         public.comienzo(m.match_date, m.start_time)
    from public.matches m
    join public.match_participants mp on mp.match_id = m.id
   where m.cancelled_at is null and m.status = 'active' and m.start_time is not null
     and m.match_date between ahora::date and ahora::date + 1
     and m.match_date + m.start_time > ahora
     and m.match_date + m.start_time <= ahora + interval '3 hours'
  on conflict do nothing;

  -- Reservas aprobadas: quien reservó y quienes aceptaron la invitación.
  insert into public.avisos (user_id, booking_id, tipo, texto, vence_at)
  select distinct p.id, b.id, 'recordatorio',
         format('Hoy tienes cancha a las %s en %s.', to_char(b.start_time::time, 'HH24:MI'), concat_ws(', ', c.name, v.name)),
         public.comienzo(b.booking_date::date, b.start_time::time)
    from public.bookings b
    join public.courts c on c.id = b.court_id
    join public.venues v on v.id = c.venue_id
    join public.profiles p on p.id = b.user_id or exists (
      select 1 from public.booking_players bp
       where bp.booking_id = b.id and bp.user_id = p.id and bp.attendance_status = 'confirmed')
   where b.status = 'confirmed'
     and b.booking_date::date between ahora::date and ahora::date + 1
     and b.booking_date::date + b.start_time::time > ahora
     and b.booking_date::date + b.start_time::time <= ahora + interval '3 hours'
  on conflict do nothing;

  -- Falta 1 jugador para un partido de las próximas 24 horas: se avisa a quienes lo
  -- pidieron en esa ciudad. Entre las 9 y las 22, para no molestar de noche.
  if ahora::time between time '09:00' and time '22:00' then
    insert into public.avisos (user_id, match_id, tipo, texto, vence_at)
    select p.id, m.id, 'falta',
           format('Falta 1 jugador para %s: %s en %s. ¿Te sumas?', m.sport,
             to_char(m.match_date + m.start_time, 'DD/MM "a las" HH24:MI'), coalesce(m.location_text, m.city)),
           public.comienzo(m.match_date, m.start_time)
      from public.matches m
      join public.profiles p on p.avisar_faltan and p.city = m.city and p.id <> m.creator_id
     where m.cancelled_at is null and m.status = 'active' and m.start_time is not null
       and m.match_date between ahora::date and ahora::date + 1
       and m.match_date + m.start_time > ahora + interval '30 minutes'
       and m.match_date + m.start_time <= ahora + interval '24 hours'
       and (select count(*) from public.match_participants mp where mp.match_id = m.id) = m.max_players - 1
       and not exists (select 1 from public.match_participants mp where mp.match_id = m.id and mp.user_id = p.id)
    on conflict do nothing;
  end if;
end;
$$;
revoke all on function public.generar_avisos_programados() from public, anon, authenticated;

-- --------------------------------------- 8) Teléfonos que reciben notificaciones
create table if not exists public.dispositivos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Solo los servicios de notificaciones de los navegadores: el servidor escribe a esta dirección.
  endpoint text not null unique check (
    length(endpoint) < 1000 and endpoint ~
    '^https://(fcm\.googleapis\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/'),
  p256dh text not null check (length(p256dh) between 80 and 100),
  auth text not null check (length(auth) between 20 and 30),
  created_at timestamptz not null default now()
);
create index if not exists dispositivos_por_persona on public.dispositivos (user_id);
alter table public.dispositivos enable row level security;
revoke all on public.dispositivos from public, anon, authenticated;

-- El mismo teléfono puede pasar a otra cuenta: manda la última que lo activó.
create or replace function public.registrar_dispositivo(p_endpoint text, p_p256dh text, p_auth text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.dispositivos (user_id, endpoint, p256dh, auth)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end;
$$;
revoke all on function public.registrar_dispositivo(text, text, text) from public, anon;
grant execute on function public.registrar_dispositivo(text, text, text) to authenticated;

create or replace function public.quitar_dispositivo(p_endpoint text)
returns void language sql security definer set search_path = ''
as $$ delete from public.dispositivos where endpoint = p_endpoint and user_id = auth.uid() $$;
revoke all on function public.quitar_dispositivo(text) from public, anon;
grant execute on function public.quitar_dispositivo(text) to authenticated;

-- Clave con que se firman las notificaciones. La crea el servicio la primera vez
-- y solo él puede leerla.
create table if not exists public.clave_notificaciones (
  id boolean primary key default true check (id),
  publica text not null,
  privada jsonb not null
);
alter table public.clave_notificaciones enable row level security;
revoke all on public.clave_notificaciones from public, anon, authenticated;
grant select, insert on public.clave_notificaciones to service_role;
grant select, delete on public.dispositivos to service_role;

-- Entrega lo pendiente al servicio y lo marca, para que nada se envíe dos veces.
create or replace function public.tomar_avisos_por_enviar()
returns table (endpoint text, p256dh text, auth text, tipo text, texto text, ruta text, vence_at timestamptz)
language sql
security definer
set search_path = ''
as $$
  with tomados as (
    update public.avisos a set enviado_at = now()
     where a.id in (select id from public.avisos
                     where enviado_at is null
                     order by created_at limit 200 for update skip locked)
    returning a.*
  )
  select d.endpoint, d.p256dh, d.auth, t.tipo, t.texto,
         case when t.match_id is not null then '/partido/' || t.match_id
              when t.tipo = 'reserva_no' then '/reservas'
              else '/reserva/' || t.booking_id end,
         t.vence_at
    from tomados t
    join public.dispositivos d on d.user_id = t.user_id
   where t.read_at is null
     and t.created_at > now() - interval '1 day'
     and (t.vence_at is null or t.vence_at > now())
$$;
revoke all on function public.tomar_avisos_por_enviar() from public, anon, authenticated;
grant execute on function public.tomar_avisos_por_enviar() to service_role;

-- --------------------------------------- 9) Conexión con el servicio de envío
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

-- Avisa al servicio que hay algo nuevo. Si falla, el aviso igual queda en la app.
create or replace function public.llamar_envio()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from nuevos) then
    perform net.http_post(
      url := 'https://qyuaicmnhfazpnvmvkoz.supabase.co/functions/v1/enviar-avisos',
      body := '{}'::jsonb
    );
  end if;
  return null;
exception when others then
  raise warning 'No se pudo llamar al envío: %', sqlerrm;
  return null;
end;
$$;
revoke all on function public.llamar_envio() from public, anon, authenticated;

drop trigger if exists llamar_envio on public.avisos;
create trigger llamar_envio after insert on public.avisos
  referencing new table as nuevos
  for each statement execute function public.llamar_envio();

-- Con el mismo nombre, volver a programarlo reemplaza al anterior.
select cron.schedule('avisos-lt-sport', '*/15 * * * *', 'select public.generar_avisos_programados()');

notify pgrst, 'reload schema';
