-- 005: gestión de equipos y resultado del partido
-- APLICADA en Supabase el 2026-12-24. Se puede ejecutar más de una vez.

-- 1) Color y formación de cada equipo, y resultado. Todo opcional.
alter table public.matches
  add column if not exists team_setup jsonb,
  add column if not exists score_local smallint,
  add column if not exists score_visit smallint;

comment on column public.matches.team_setup is
  'Ej: {"local":{"color":"azul","formacion":"3-2"},"visit":{"color":"rojo","formacion":"2-3"}}';

alter table public.matches drop constraint if exists matches_resultado_valido;
alter table public.matches add constraint matches_resultado_valido check (
  (score_local is null and score_visit is null)
  or (score_local is not null and score_visit is not null
      and score_local between 0 and 999 and score_visit between 0 and 999)
);

-- 2) Puesto de cada jugador dentro de su equipo (0 es el primero, junto a su arco).
alter table public.match_participants
  add column if not exists slot smallint;

alter table public.match_participants drop constraint if exists match_participants_slot_valido;
alter table public.match_participants add constraint match_participants_slot_valido
  check (slot is null or slot between 0 and 14);

-- 3) Solo quien organiza guarda los equipos, y se guardan todos juntos o ninguno.
--    p_jugadores: [{"id":"…","team":"local","slot":0}, …]
create or replace function public.guardar_equipos(
  p_partido uuid,
  p_ajustes jsonb,
  p_jugadores jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  colores constant text[] := array['azul', 'rojo', 'blanco', 'negro', 'amarillo', 'verde'];
  color_a text := p_ajustes #>> '{local,color}';
  color_b text := p_ajustes #>> '{visit,color}';
  forma_a text := p_ajustes #>> '{local,formacion}';
  forma_b text := p_ajustes #>> '{visit,formacion}';
begin
  if (color_a = any (colores) and color_b = any (colores) and color_a <> color_b
      and forma_a ~ '^[1-9](-[1-9]){0,3}$' and forma_b ~ '^[1-9](-[1-9]){0,3}$') is not true then
    raise exception 'Revisa los colores y las formaciones de los equipos.';
  end if;

  update public.matches
     set team_setup = jsonb_build_object(
           'local', jsonb_build_object('color', color_a, 'formacion', forma_a),
           'visit', jsonb_build_object('color', color_b, 'formacion', forma_b))
   where id = p_partido
     and creator_id = auth.uid();

  if not found then
    raise exception 'Solo quien organiza puede cambiar los equipos.';
  end if;

  update public.match_participants mp
     set team = j.team,
         slot = j.slot
    from jsonb_to_recordset(p_jugadores) as j(id uuid, team text, slot smallint)
   where mp.id = j.id
     and mp.match_id = p_partido
     and j.team in ('local', 'visit');
end;
$$;

revoke all on function public.guardar_equipos(uuid, jsonb, jsonb) from public, anon;
grant execute on function public.guardar_equipos(uuid, jsonb, jsonb) to authenticated;

-- 4) Solo quien organiza registra o corrige el resultado, y solo cuando ya terminó.
create or replace function public.registrar_resultado(
  p_partido uuid,
  p_local integer,
  p_visita integer
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (p_local between 0 and 999 and p_visita between 0 and 999) is not true then
    raise exception 'El resultado debe estar entre 0 y 999.';
  end if;

  update public.matches
     set score_local = p_local,
         score_visit = p_visita
   where id = p_partido
     and creator_id = auth.uid()
     -- Si termina a medianoche o después, termina al día siguiente.
     and (match_date + coalesce(end_time, time '23:59')
          + case when end_time <= start_time then interval '1 day' else interval '0' end)
         <= (now() at time zone 'America/Santiago');

  if not found then
    raise exception 'Solo quien organiza puede registrar el resultado, cuando el partido termine.';
  end if;
end;
$$;

revoke all on function public.registrar_resultado(uuid, integer, integer) from public, anon;
grant execute on function public.registrar_resultado(uuid, integer, integer) to authenticated;
