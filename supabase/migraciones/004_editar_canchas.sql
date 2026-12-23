-- 004: el dueño de un recinto puede editar y pausar sus canchas
-- Pegar completo en el SQL Editor de Supabase. Se puede ejecutar más de una vez.

-- 1) Ver todas las propias, también las que están en pausa.
drop policy if exists "Ver mis canchas" on public.courts;
create policy "Ver mis canchas"
  on public.courts
  for select
  to authenticated
  using (
    exists (
      select 1 from public.venues v
       where v.id = venue_id and v.owner_id = (select auth.uid())
    )
  );

-- 2) Editar solo las propias, sin poder pasarlas a un recinto ajeno.
drop policy if exists "Editar mis canchas" on public.courts;
create policy "Editar mis canchas"
  on public.courts
  for update
  to authenticated
  using (
    exists (
      select 1 from public.venues v
       where v.id = venue_id and v.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.venues v
       where v.id = venue_id and v.owner_id = (select auth.uid())
    )
  );
