import { avisosSinLeer, marcarLeido } from "../datos/avisos";
import { useCarga } from "../lib/carga";
import { claseSecundario } from "../lib/estilos";
import { mostrarMensaje } from "../lib/mensajes";

// Cambios y cancelaciones de los partidos en que la persona está inscrita.
export default function AvisosPartidos({ usuarioId, onVerPartido }) {
  const { datos: avisos, recargar } = useCarga(`avisos-${usuarioId}`, avisosSinLeer);
  if (!avisos?.length) return null;

  const leer = async (aviso) => {
    const error = await marcarLeido(aviso.id);
    if (error) mostrarMensaje(error, "error");
    else await recargar();
  };

  return (
    <section aria-label="Avisos de tus partidos" className="mt-5 space-y-3">
      {avisos.map((a) => (
        <article
          key={a.id}
          className={`rounded-2xl border bg-[#1a1815] p-4 ${a.tipo === "cancelado" ? "border-red-400/50" : "border-[#e8b65a]/50"}`}
        >
          <p className="text-[15px] text-zinc-100 break-words">{a.texto}</p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                leer(a);
                onVerPartido(a.match_id);
              }}
              className={`${claseSecundario} min-h-11 flex-1`}
            >
              Ver partido
            </button>
            <button onClick={() => leer(a)} className={`${claseSecundario} min-h-11 flex-1`}>
              Entendido
            </button>
          </div>
        </article>
      ))}
    </section>
  );
}
