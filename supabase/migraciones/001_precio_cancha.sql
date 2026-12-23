-- 001: precio de la cancha en los partidos
-- APLICADA en Supabase el 2026-12-17.
-- La app la usa en App.jsx (handleCreateMatch): court_price: datos.precio

alter table public.matches
  add column if not exists court_price integer
  check (court_price is null or court_price >= 0);

comment on column public.matches.court_price is
  'Precio total de la cancha en pesos chilenos (CLP), sin decimales.';
