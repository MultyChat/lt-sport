// Postgres de verdad en memoria, con lo mínimo de las tablas de Supabase y las migraciones del proyecto.
// Las tablas base se crearon a mano en Supabase: aquí se reconstruyen según cómo las usa la app.
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const ESQUEMA = `
  create role anon; create role authenticated;
  create schema auth;
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('prueba.usuario', true), '')::uuid $$;
  grant usage on schema auth, public to authenticated, anon;

  create table public.profiles (id uuid primary key, full_name text, city text, role text, phone text);
  create table public.matches (
    id uuid primary key default gen_random_uuid(), creator_id uuid references public.profiles,
    sport text, city text, location_text text, match_date date, start_time time, end_time time,
    max_players integer, description text, invite_code text, status text default 'active');
  create table public.match_participants (
    id uuid primary key default gen_random_uuid(), match_id uuid references public.matches,
    user_id uuid references public.profiles, status text, team text, unique (match_id, user_id));
  create table public.venues (id uuid primary key default gen_random_uuid(), owner_id uuid, name text);
  create table public.courts (
    id uuid primary key default gen_random_uuid(), venue_id uuid references public.venues, name text, is_active boolean default true);
  create table public.bookings (
    id uuid primary key default gen_random_uuid(), court_id uuid references public.courts, user_id uuid,
    booking_date date, start_time time, end_time time, status text, payment_status text);
  grant all on all tables in schema public to authenticated;
`;

export const ANA = "00000000-0000-0000-0000-00000000000a"; // organiza
export const LEO = "00000000-0000-0000-0000-00000000000b";
export const SOL = "00000000-0000-0000-0000-00000000000c";
export const DUENO = "00000000-0000-0000-0000-00000000000d";

export const crearBase = async () => {
  const db = new PGlite();
  await db.exec(ESQUEMA);
  const carpeta = new URL("../supabase/migraciones/", import.meta.url);
  const archivos = readdirSync(carpeta).sort();
  // Dos vueltas: las migraciones prometen poder ejecutarse más de una vez.
  for (const archivo of [...archivos, ...archivos]) await db.exec(readFileSync(new URL(archivo, carpeta), "utf8"));
  for (const id of [ANA, LEO, SOL, DUENO]) await db.query("insert into profiles (id, full_name) values ($1, 'X')", [id]);

  // Ejecuta como una persona con sesión, con los mismos permisos que en la app.
  const como = async (usuario, sql, datos) => {
    await db.exec(`select set_config('prueba.usuario', '${usuario}', false); set role authenticated;`);
    try {
      return (await db.query(sql, datos)).rows;
    } finally {
      await db.exec("reset role; select set_config('prueba.usuario', '', false);");
    }
  };
  const sql = async (texto, datos) => (await db.query(texto, datos)).rows;
  return { como, sql, cerrar: () => db.close() };
};
