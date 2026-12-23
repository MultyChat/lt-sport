import { useState } from "react";
import { EncabezadoPantalla } from "./piezas";
import { IconoBalon, IconoCasa } from "./iconos";
import { chileRegions } from "../data/chileCities";
import { iniciales } from "../lib/formato";

const claseCampo =
  "mt-1 w-full rounded-xl border border-white/10 bg-[#15130f] px-3 py-2.5 text-[15px] text-white outline-none focus:border-[#e8b65a]/60 [color-scheme:dark]";

// "id" es el valor que guarda Supabase en profiles.role.
const ROLES = [
  { id: "player", titulo: "Jugador", detalle: "Busco y organizo partidos", Icono: IconoBalon },
  { id: "venue_admin", titulo: "Administrador de cancha", detalle: "Gestiono un recinto y sus reservas", Icono: IconoCasa },
];

const datosDe = (perfil) => ({
  full_name: perfil.full_name || "",
  phone: perfil.phone || "",
  city: perfil.city || "",
  role: perfil.role || "player",
});

// onGuardar devuelve un mensaje de error, o null si salió bien.
export default function MiPerfil({ perfil, correo, onGuardar, onCerrarSesion, onVolver }) {
  const guardados = datosDe(perfil);
  const [datos, setDatos] = useState(guardados);
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState(null); // { error: boolean, texto }

  const cambiar = (campo, valor) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setMensaje(null);
  };

  const hayCambios = Object.keys(guardados).some((c) => datos[c].trim() !== guardados[c]);
  const completo = datos.full_name.trim() && datos.phone.trim() && datos.city;
  const ciudadEnLista = chileRegions.some((r) => r.cities.includes(datos.city));

  const guardar = async (e) => {
    e.preventDefault();
    if (!completo || !hayCambios || enviando) return;
    const limpios = { ...datos, full_name: datos.full_name.trim(), phone: datos.phone.trim() };
    setEnviando(true);
    setMensaje(null);
    const error = await onGuardar(limpios);
    setEnviando(false);
    if (!error) setDatos(limpios);
    setMensaje(error ? { error: true, texto: error } : { error: false, texto: "Cambios guardados." });
  };

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo="Mi perfil" onVolver={onVolver} />

        {/* Quién soy */}
        <section className="mt-6 flex flex-col items-center text-center">
          <span
            aria-hidden="true"
            className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-b from-[#f6cf86] to-[#d99a3e] text-2xl font-semibold text-black"
          >
            {iniciales(guardados.full_name)}
          </span>
          <h2 className="mt-3 max-w-full text-xl font-medium break-words">{guardados.full_name || "Sin nombre"}</h2>
          {correo && <p className="mt-0.5 max-w-full text-sm text-zinc-400 break-all">{correo}</p>}
        </section>

        <form
          onSubmit={guardar}
          className="mt-6 space-y-4 rounded-3xl border border-white/10 bg-[#17150f] p-5 text-sm text-zinc-400"
        >
          <label className="block">
            Nombre completo
            <input
              type="text"
              autoComplete="name"
              value={datos.full_name}
              onChange={(e) => cambiar("full_name", e.target.value)}
              className={claseCampo}
            />
          </label>
          <label className="block">
            Teléfono
            <input
              type="tel"
              autoComplete="tel"
              value={datos.phone}
              onChange={(e) => cambiar("phone", e.target.value)}
              className={claseCampo}
            />
          </label>
          <label className="block">
            Comuna
            <select value={datos.city} onChange={(e) => cambiar("city", e.target.value)} className={claseCampo}>
              <option value="">Elige una comuna</option>
              {datos.city && !ciudadEnLista && <option value={datos.city}>{datos.city}</option>}
              {chileRegions.map((r) => (
                <optgroup key={r.region} label={r.region}>
                  {r.cities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <fieldset>
            <legend>Uso LT Sport como</legend>
            <div className="mt-2 space-y-2">
              {ROLES.map(({ id, titulo, detalle, Icono }) => {
                const elegido = datos.role === id;
                return (
                  <label
                    key={id}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 has-focus-visible:outline-2 has-focus-visible:outline-[#e8b65a] ${
                      elegido ? "border-[#e8b65a] bg-[#e8b65a]/10" : "border-white/10 bg-[#15130f]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="rol"
                      value={id}
                      checked={elegido}
                      onChange={() => cambiar("role", id)}
                      className="sr-only"
                    />
                    <Icono className={`w-6 h-6 shrink-0 ${elegido ? "text-[#e8b65a]" : "text-zinc-400"}`} />
                    <span>
                      <span className="block text-[15px] text-zinc-100">{titulo}</span>
                      <span className="block">{detalle}</span>
                    </span>
                  </label>
                );
              })}
            </div>
            {datos.role !== guardados.role && (
              <p className="mt-2 text-[#f6cf86]">Al guardar cambiarán las opciones de tu inicio.</p>
            )}
          </fieldset>

          {!completo && <p>Completa nombre, teléfono y comuna para guardar.</p>}
          {mensaje && (
            <p role={mensaje.error ? "alert" : "status"} className={mensaje.error ? "text-red-300" : "text-emerald-300"}>
              {mensaje.texto}
            </p>
          )}

          <button
            type="submit"
            disabled={!completo || !hayCambios || enviando}
            className="w-full rounded-2xl bg-gradient-to-b from-[#f6cf86] to-[#d99a3e] py-3.5 text-base font-semibold text-black disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b65a]"
          >
            {enviando ? "Guardando…" : "Guardar cambios"}
          </button>
        </form>

        <button
          onClick={onCerrarSesion}
          className="mt-4 w-full rounded-2xl border border-white/10 bg-[#1a1815] py-3.5 text-[15px] text-red-300 hover:border-red-400/40 focus-visible:outline-2 focus-visible:outline-red-300"
        >
          Cerrar sesión
        </button>
      </main>
    </div>
  );
}
