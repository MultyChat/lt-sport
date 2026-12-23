-- 003: ubicación exacta de partidos y recintos
-- APLICADA en Supabase el 2026-12-23. Se puede ejecutar más de una vez.

-- 1) Coordenadas opcionales: los registros antiguos quedan sin punto en el mapa.
alter table public.matches
  add column if not exists lat double precision,
  add column if not exists lng double precision;

alter table public.venues
  add column if not exists lat double precision,
  add column if not exists lng double precision;

-- 2) O van las dos coordenadas y son válidas, o no va ninguna.
alter table public.matches drop constraint if exists matches_ubicacion_valida;
alter table public.matches add constraint matches_ubicacion_valida check (
  (lat is null and lng is null)
  or (lat is not null and lng is not null and lat between -90 and 90 and lng between -180 and 180)
);

alter table public.venues drop constraint if exists venues_ubicacion_valida;
alter table public.venues add constraint venues_ubicacion_valida check (
  (lat is null and lng is null)
  or (lat is not null and lng is not null and lat between -90 and 90 and lng between -180 and 180)
);

-- 3) El dueño puede marcar o corregir el punto de su recinto ya registrado.
--    Es una función para que solo pueda cambiar la ubicación, no el resto.
create or replace function public.ubicar_recinto(
  p_recinto uuid,
  p_lat double precision,
  p_lng double precision
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.venues
     set lat = p_lat,
         lng = p_lng
   where id = p_recinto
     and owner_id = auth.uid();

  if not found then
    raise exception 'Solo el dueño puede cambiar la ubicación de este recinto.';
  end if;
end;
$$;

revoke all on function public.ubicar_recinto(uuid, double precision, double precision) from public, anon;
grant execute on function public.ubicar_recinto(uuid, double precision, double precision) to authenticated;
