-- 002: salirse de un partido y cancelar una reserva propia
-- APLICADA en Supabase el 2026-12-23. Se puede ejecutar más de una vez.

-- 1) Cada jugador puede borrar su propia inscripción en un partido (y ninguna otra).
drop policy if exists "Salir de un partido propio" on public.match_participants;
create policy "Salir de un partido propio"
  on public.match_participants
  for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- 2) Marca de cancelación hecha por el jugador.
alter table public.bookings
  add column if not exists cancelled_at timestamptz;

comment on column public.bookings.cancelled_at is
  'Cuándo canceló el jugador. Si tiene valor, la reserva no fue rechazada por el recinto.';

-- 3) Cancelar pasa por esta función y no por un permiso de edición sobre bookings:
--    con ese permiso, un jugador podría aprobar su propia reserva o cambiar el precio.
--    Se usa el estado 'rejected', que ya existe y libera la hora en el calendario.
create or replace function public.cancelar_reserva(p_reserva uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.bookings
     set status = 'rejected',
         cancelled_at = now()
   where id = p_reserva
     and user_id = auth.uid()
     and status in ('pending', 'confirmed')
     and payment_status is distinct from 'paid'
     and (booking_date::date + start_time::time) > (now() at time zone 'America/Santiago');

  if not found then
    raise exception 'Esta reserva ya no se puede cancelar desde la app.';
  end if;
end;
$$;

revoke all on function public.cancelar_reserva(uuid) from public, anon;
grant execute on function public.cancelar_reserva(uuid) to authenticated;
