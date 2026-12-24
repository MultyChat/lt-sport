-- 006: cupos y horarios controlados por la base, editar y cancelar partidos, y avisos
-- APLICADA en Supabase el 2026-12-24. Se puede ejecutar más de una vez.

-- 1) Marca de cancelación. Es una columna aparte para no depender de los valores de "status".
alter table public.matches
  add column if not exists cancelled_at timestamptz;

comment on column public.matches.cancelled_at is
  'Cuándo lo canceló quien organiza. Si tiene valor, el partido no se juega.';

-- 2) Cupos: nadie entra a un partido lleno, cancelado o ya comenzado.
--    El "for update" pone en fila a quienes se inscriben al mismo tiempo en el mismo partido.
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
  if auth.uid() is not null and new.user_id is distinct from auth.uid() then
    raise exception 'Solo puedes inscribirte a ti.';
  end if;

  select * into partido from public.matches where id = new.match_id for update;

  if partido.cancelled_at is not null or partido.status is distinct from 'active' then
    raise exception 'Este partido fue cancelado.';
  end if;

  if partido.match_date + coalesce(partido.start_time, time '23:59')
     <= (now() at time zone 'America/Santiago') then
    raise exception 'Este partido ya comenzó.';
  end if;

  select count(*) into inscritos
    from public.match_participants
   where match_id = new.match_id
     and user_id is distinct from new.user_id; -- repetirse lo rechaza la propia tabla

  if inscritos >= partido.max_players then
    raise exception 'Este partido ya está completo.';
  end if;

  return new;
end;
$$;

revoke all on function public.controlar_cupo() from public, anon, authenticated;

drop trigger if exists controlar_cupo on public.match_participants;
create trigger controlar_cupo
  before insert or update of match_id, user_id on public.match_participants
  for each row execute function public.controlar_cupo();

-- 3) Horarios: dos reservas vigentes no pueden ocupar la misma cancha a la misma hora.
create or replace function public.controlar_horario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  medianoche constant interval := interval '24 hours';
  desde interval := new.start_time::time::interval;
  hasta interval := new.end_time::time::interval;
  dueno uuid;
  activa boolean;
  solo_aprueba boolean := false;
begin
  -- Las rechazadas y canceladas no ocupan la hora.
  if new.status not in ('pending', 'confirmed') then
    return new;
  end if;

  if hasta = interval '0' then hasta := medianoche; end if; -- termina a las 00:00
  if (hasta > desde) is not true then
    raise exception 'El horario de la reserva no es válido.';
  end if;

  -- Pone en fila a quienes piden la misma cancha al mismo tiempo.
  select c.is_active, v.owner_id into activa, dueno
    from public.courts c
    join public.venues v on v.id = c.venue_id
   where c.id = new.court_id
     for update of c;

  if tg_op = 'INSERT' then
    if auth.uid() is not null and auth.uid() is distinct from dueno
       and (new.user_id is distinct from auth.uid() or new.status <> 'pending') then
      raise exception 'La reserva debe aprobarla el recinto.';
    end if;
    if activa is not true then
      raise exception 'Esta cancha no está recibiendo reservas.';
    end if;
    if new.booking_date::date + new.start_time::time <= (now() at time zone 'America/Santiago') then
      raise exception 'Esa hora ya pasó. Elige otra.';
    end if;
  else
    solo_aprueba := old.status = 'pending' and new.status = 'confirmed'
      and old.court_id = new.court_id and old.booking_date = new.booking_date
      and old.start_time = new.start_time and old.end_time = new.end_time;
  end if;

  -- Al aprobar solo estorban las ya aprobadas: puede haber solicitudes repetidas antiguas.
  if exists (
    select 1
      from public.bookings b
     where b.court_id = new.court_id
       and b.booking_date = new.booking_date
       and b.id is distinct from new.id
       and (b.status = 'confirmed' or (b.status = 'pending' and not solo_aprueba))
       and b.start_time::time::interval < hasta
       and (case when b.end_time::time = time '00:00' then medianoche
                 else b.end_time::time::interval end) > desde
  ) then
    raise exception '%', case when solo_aprueba
      then 'Ya aprobaste otra reserva en esa cancha y horario.'
      else 'Alguien acaba de pedir esa hora. Elige otra.' end;
  end if;

  return new;
end;
$$;

revoke all on function public.controlar_horario() from public, anon, authenticated;

drop trigger if exists controlar_horario on public.bookings;
create trigger controlar_horario
  before insert or update of court_id, booking_date, start_time, end_time, status on public.bookings
  for each row execute function public.controlar_horario();

-- 4) Avisos: cada persona ve los suyos y solo puede marcarlos como leídos.
--    Los escriben únicamente las funciones de abajo.
create table if not exists public.avisos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  match_id uuid not null references public.matches (id) on delete cascade,
  tipo text not null check (tipo in ('cambio', 'cancelado')),
  texto text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index if not exists avisos_sin_leer on public.avisos (user_id, created_at desc) where read_at is null;

alter table public.avisos enable row level security;
revoke all on public.avisos from public, anon, authenticated;
grant select on public.avisos to authenticated;
grant update (read_at) on public.avisos to authenticated;

drop policy if exists "Ver mis avisos" on public.avisos;
create policy "Ver mis avisos"
  on public.avisos for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Marcar mis avisos" on public.avisos;
create policy "Marcar mis avisos"
  on public.avisos for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 5) Editar un partido que no ha empezado. Avisa a los inscritos si cambia
--    el día, la hora, el lugar o el precio.
create or replace function public.editar_partido(
  p_partido uuid,
  p_fecha date,
  p_inicio time,
  p_fin time,
  p_ciudad text,
  p_lugar text,
  p_lat double precision,
  p_lng double precision,
  p_cupos integer,
  p_precio integer,
  p_descripcion text
)
returns integer -- a cuántas personas se avisó
language plpgsql
security definer
set search_path = ''
as $$
declare
  ahora constant timestamp := now() at time zone 'America/Santiago';
  antes public.matches;
  inscritos integer;
  cambios text[] := '{}';
  avisados integer := 0;
begin
  select * into antes from public.matches
   where id = p_partido and creator_id = auth.uid()
     for update;

  if not found then
    raise exception 'Solo quien organiza puede editar este partido.';
  end if;
  if antes.cancelled_at is not null then
    raise exception 'Este partido fue cancelado.';
  end if;
  if antes.match_date + coalesce(antes.start_time, time '23:59') <= ahora then
    raise exception 'Este partido ya comenzó y no se puede editar.';
  end if;
  if (p_fecha + p_inicio > ahora) is not true or p_fin is null then
    raise exception 'Elige una fecha y hora que no hayan pasado.';
  end if;
  if (length(trim(p_ciudad)) > 0 and length(trim(p_lugar)) > 0) is not true then
    raise exception 'Falta indicar el lugar.';
  end if;
  if (p_cupos between 2 and 30) is not true then
    raise exception 'El partido debe tener entre 2 y 30 jugadores.';
  end if;

  select count(*) into inscritos from public.match_participants where match_id = p_partido;
  if p_cupos < inscritos then
    raise exception 'Ya hay % inscritos: no puedes dejar menos cupos.', inscritos;
  end if;

  update public.matches
     set match_date = p_fecha,
         start_time = p_inicio,
         end_time = p_fin,
         city = trim(p_ciudad),
         location_text = trim(p_lugar),
         lat = p_lat,
         lng = p_lng,
         max_players = p_cupos,
         court_price = p_precio,
         description = p_descripcion
   where id = p_partido;

  if (antes.match_date, antes.start_time, antes.end_time) is distinct from (p_fecha, p_inicio, p_fin) then
    cambios := cambios || format('ahora es el %s de %s a %s',
      to_char(p_fecha, 'DD/MM'), to_char(p_inicio, 'HH24:MI'), to_char(p_fin, 'HH24:MI'));
  end if;
  if (antes.city, antes.location_text) is distinct from (trim(p_ciudad), trim(p_lugar)) then
    cambios := cambios || format('se juega en %s, %s', trim(p_lugar), trim(p_ciudad));
  end if;
  if antes.court_price is distinct from p_precio then
    cambios := cambios || case
      when p_precio is null then 'el precio está por definir'
      when p_precio = 0 then 'la cancha es gratis'
      else 'la cancha cuesta $' || replace(to_char(p_precio, 'FM999,999,999'), ',', '.') end;
  end if;

  if cardinality(cambios) > 0 then
    insert into public.avisos (user_id, match_id, tipo, texto)
    select mp.user_id, p_partido, 'cambio',
           format('Cambió tu partido de %s: %s.', antes.sport, array_to_string(cambios, '; '))
      from public.match_participants mp
     where mp.match_id = p_partido and mp.user_id <> antes.creator_id;
    get diagnostics avisados = row_count;
  end if;
  return avisados;
end;
$$;

revoke all on function public.editar_partido(uuid, date, time, time, text, text, double precision, double precision, integer, integer, text) from public, anon;
grant execute on function public.editar_partido(uuid, date, time, time, text, text, double precision, double precision, integer, integer, text) to authenticated;

-- 6) Cancelar un partido que no ha empezado, y avisar a los inscritos.
create or replace function public.cancelar_partido(p_partido uuid)
returns integer -- a cuántas personas se avisó
language plpgsql
security definer
set search_path = ''
as $$
declare
  partido public.matches;
  avisados integer;
begin
  update public.matches
     set cancelled_at = now()
   where id = p_partido
     and creator_id = auth.uid()
     and cancelled_at is null
     and match_date + coalesce(start_time, time '23:59') > (now() at time zone 'America/Santiago')
  returning * into partido;

  if not found then
    raise exception 'Solo quien organiza puede cancelar el partido, antes de que empiece.';
  end if;

  insert into public.avisos (user_id, match_id, tipo, texto)
  select mp.user_id, p_partido, 'cancelado',
         format('Se canceló el partido de %s del %s%s en %s.', partido.sport,
           to_char(partido.match_date, 'DD/MM'),
           coalesce(' a las ' || to_char(partido.start_time, 'HH24:MI'), ''),
           coalesce(partido.location_text, partido.city, 'lugar por definir'))
    from public.match_participants mp
   where mp.match_id = p_partido and mp.user_id <> partido.creator_id;
  get diagnostics avisados = row_count;
  return avisados;
end;
$$;

revoke all on function public.cancelar_partido(uuid) from public, anon;
grant execute on function public.cancelar_partido(uuid) to authenticated;

-- 7) Que la app vea de inmediato la columna, la tabla y las funciones nuevas.
notify pgrst, 'reload schema';
