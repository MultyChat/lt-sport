import { useState } from "react";
import { EncabezadoPantalla } from "./piezas";
import { SelectorComuna, SelectorRol } from "./campos";
import { claseCampo, clasePrincipal } from "../lib/estilos";
import { iniciales } from "../lib/formato";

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
            <SelectorComuna valor={datos.city} onCambiar={(v) => cambiar("city", v)} />
          </label>

          <div>
            <SelectorRol valor={datos.role} onCambiar={(v) => cambiar("role", v)} />
            {datos.role !== guardados.role && (
              <p className="mt-2 text-[#f6cf86]">Al guardar cambiarán las opciones de tu inicio.</p>
            )}
          </div>

          {!completo && <p>Completa nombre, teléfono y comuna para guardar.</p>}
          {mensaje && (
            <p role={mensaje.error ? "alert" : "status"} className={mensaje.error ? "text-red-300" : "text-emerald-300"}>
              {mensaje.texto}
            </p>
          )}

          <button
            type="submit"
            disabled={!completo || !hayCambios || enviando}
            className={clasePrincipal}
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
