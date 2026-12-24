import { avisosSinLeer, marcarLeido } from "../datos/avisos";
import { useCarga } from "../lib/carga";
import { claseSecundario } from "../lib/estilos";
import { mostrarMensaje } from "../lib/mensajes";

// Todo lo que la persona todavía no lee sobre sus partidos y reservas.
export default function AvisosPartidos({ usuarioId, onVerPartido, onVerReserva }) {
  const { datos: avisos, recargar } = useCarga(`avisos-${usuarioId}`, avisosSinLeer);
  if (!avisos?.length) return null;

  const leer = async (aviso) => {
    const error = await marcarLeido(aviso.id);
    if (error) mostrarMensaje(error, "error");
    else await recargar();
  };

  return (
    <section aria-label="Tus avisos" className="mt-5 space-y-3">
      {avisos.map((a) => (
        <article
          key={a.id}
          className={`rounded-2xl border bg-[#1a1815] p-4 ${["cancelado", "reserva_no"].includes(a.tipo) ? "border-red-400/50" : "border-[#e8b65a]/50"}`}
        >
          <p className="text-[15px] text-zinc-100 break-words">{a.texto}</p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => {
                leer(a);
                if (a.match_id) onVerPartido(a.match_id);
                else onVerReserva(a.tipo === "reserva_no" ? null : a.booking_id);
              }}
              className={`${claseSecundario} min-h-11 flex-1`}
            >
              {a.match_id ? "Ver partido" : "Ver reserva"}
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
