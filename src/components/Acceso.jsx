import { useState } from "react";
import { SelectorComuna, SelectorRol } from "./campos";
import { Pestanas } from "./piezas";
import { claseCampo, clasePrincipal } from "../lib/estilos";

const MODOS = [
  { id: "entrar", titulo: "Iniciar sesión" },
  { id: "crear", titulo: "Crear cuenta" },
];

// onEntrar y onCrear devuelven un mensaje de error, o null si salió bien.
export default function Acceso({ onEntrar, onCrear }) {
  const [modo, setModo] = useState("entrar");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [datos, setDatos] = useState({ full_name: "", phone: "", city: "", role: "player" });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const creando = modo === "crear";
  const cambiar = (campo, valor) => setDatos((d) => ({ ...d, [campo]: valor }));

  const enviar = async (e) => {
    e.preventDefault();
    if (creando && !(datos.full_name.trim() && datos.phone.trim() && datos.city)) {
      setError("Completa nombre, teléfono y comuna.");
      return;
    }
    setEnviando(true);
    setError("");
    const acceso = { email: correo.trim(), password: clave };
    const mensaje = creando
      ? await onCrear(acceso, { ...datos, full_name: datos.full_name.trim(), phone: datos.phone.trim() })
      : await onEntrar(acceso);
    setEnviando(false);
    if (mensaje) setError(mensaje);
  };

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display flex items-center">
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(232,182,90,0.14),transparent_60%)]"
        aria-hidden="true"
      />
      <main className="relative w-full max-w-md mx-auto px-5 py-10">
        <h1 className="text-center text-5xl font-bold bg-gradient-to-r from-[#f6cf86] to-[#d99a3e] bg-clip-text text-transparent">
          LT Sport
        </h1>
        <p className="mt-3 text-center text-[15px] text-zinc-400">
          Organiza partidos, conecta jugadores y vive el deporte local.
        </p>

        <div className="mt-8 rounded-3xl border border-white/10 bg-[#17150f]/90 p-5">
          <div className="-mt-5">
            <Pestanas
              etiqueta="Entrar o crear una cuenta"
              opciones={MODOS}
              activa={modo}
              onCambiar={(m) => {
                setModo(m);
                setError("");
              }}
            />
          </div>

          <form onSubmit={enviar} className="mt-5 space-y-4 text-sm text-zinc-400">
            <label className="block">
              Correo electrónico
              <input
                type="email"
                required
                autoComplete="email"
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                className={claseCampo}
              />
            </label>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="acceso-clave">Contraseña</label>
                <button
                  type="button"
                  onClick={() => setVerClave((v) => !v)}
                  className="text-[#e8b65a] rounded focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
                >
                  {verClave ? "Ocultar" : "Mostrar"}
                </button>
              </div>
              <input
                id="acceso-clave"
                type={verClave ? "text" : "password"}
                required
                minLength={creando ? 6 : undefined}
                autoComplete={creando ? "new-password" : "current-password"}
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                className={claseCampo}
              />
              {creando && <p className="mt-1 text-zinc-500">Mínimo 6 caracteres.</p>}
            </div>

            {creando && (
              <>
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
                  <SelectorComuna valor={datos.city} onCambiar={(c) => cambiar("city", c)} />
                </label>
                <SelectorRol valor={datos.role} onCambiar={(r) => cambiar("role", r)} />
              </>
            )}

            {error && <p role="alert" className="text-red-300">{error}</p>}

            <button type="submit" disabled={enviando} className={clasePrincipal}>
              {enviando ? "Un momento…" : creando ? "Crear cuenta" : "Entrar"}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-xs text-zinc-500">LT Sport · Deportes locales en equipo</p>
      </main>
    </div>
  );
}
