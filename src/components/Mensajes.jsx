import { IconoCerrar } from "./iconos";
import { cerrarMensaje, useMensajes } from "../lib/mensajes";

// Mensajes breves de toda la app. El contenedor existe siempre para que los
// lectores de pantalla anuncien lo que aparece dentro.
export default function Mensajes() {
  const mensajes = useMensajes();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-4 z-50 mx-auto flex max-w-md flex-col gap-2 px-5 font-display">
      {mensajes.map((m) => (
        <div
          key={m.id}
          role={m.tipo === "error" ? "alert" : undefined}
          className={`pointer-events-auto flex items-center gap-3 rounded-2xl border bg-[#1f1c17] py-2 pl-4 pr-2 text-[15px] text-white shadow-xl shadow-black/60 ${
            m.tipo === "error" ? "border-red-400/60" : "border-[#e8b65a]/60"
          }`}
        >
          <p className="min-w-0 flex-1 break-words">{m.texto}</p>
          <button
            onClick={() => cerrarMensaje(m.id)}
            aria-label="Cerrar mensaje"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
          >
            <IconoCerrar className="h-5 w-5" />
          </button>
        </div>
      ))}
    </div>
  );
}
