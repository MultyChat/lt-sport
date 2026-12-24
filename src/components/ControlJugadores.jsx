import { useState } from "react";
import { EncabezadoPantalla } from "./piezas";
import { claseOpcion } from "../lib/estilos";
import { formatoCLP, nombreCorto } from "../lib/formato";

// Quién pagó y quién vino. Solo para quien organiza.
// onPago(inscrito, pago) y onAsistencia(inscrito, vino) guardan al tocar; vino null = sin marcar.
export default function ControlJugadores({ partido, participantes, control, yaEmpezo, onPago, onAsistencia, onVolver }) {
  const [guardando, setGuardando] = useState(null); // id del inscrito
  const cobra = partido.court_price > 0;
  const parte = cobra ? Math.ceil(partido.court_price / partido.max_players) : 0;
  const pagaron = participantes.filter((p) => control[p.id]?.pagado_at).length;

  const guardar = async (id, accion) => {
    setGuardando(id);
    await accion();
    setGuardando(null);
  };

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo="Pagos y asistencia" etiquetaVolver="Volver al partido" onVolver={onVolver} />

        {cobra ? (
          <section className="mt-5 rounded-2xl border border-white/10 bg-[#1a1815] p-4">
            <p className="text-lg font-medium" aria-live="polite">
              Pagaron {pagaron} de {participantes.length}
            </p>
            <p className="mt-1 text-[15px] text-zinc-400">
              {formatoCLP(pagaron * parte)} reunidos · {formatoCLP(parte)} por jugador
            </p>
            {participantes.length < partido.max_players && (
              <p className="mt-2 text-sm text-[#f6cf86]">
                La parte se calculó para {partido.max_players} jugadores: con {participantes.length} no alcanza para los{" "}
                {formatoCLP(partido.court_price)} de la cancha.
              </p>
            )}
          </section>
        ) : (
          <p className="mt-5 text-[15px] text-zinc-400">Este partido no tiene precio, así que no hay pagos que controlar.</p>
        )}
        <p className="mt-3 text-sm text-zinc-400">
          {yaEmpezo ? "Cada pago lo ven solo tú y esa persona." : "La asistencia se marca cuando empiece el partido."}
        </p>

        {participantes.length === 0 && <p className="mt-10 text-center text-zinc-400">No hay jugadores inscritos.</p>}
        <ul className="mt-3 divide-y divide-white/10">
          {participantes.map((p) => {
            const nombre = nombreCorto(p.profiles?.full_name);
            const { pagado_at: pago, asistio } = control[p.id] ?? {};
            const ocupado = guardando === p.id;
            return (
              <li key={p.id} className="py-3">
                <p className="truncate text-[15px]">{nombre}</p>
                <div role="group" aria-label={nombre} className="mt-2 flex flex-wrap gap-2">
                  {cobra && (
                    <button
                      type="button"
                      disabled={ocupado}
                      aria-pressed={Boolean(pago)}
                      onClick={() => guardar(p.id, () => onPago(p, !pago))}
                      className={`${claseOpcion(Boolean(pago))} min-h-11 flex-1 px-3`}
                    >
                      Pagó
                    </button>
                  )}
                  {yaEmpezo &&
                    [
                      [true, "Vino"],
                      [false, "Faltó"],
                    ].map(([valor, texto]) => (
                      <button
                        key={texto}
                        type="button"
                        disabled={ocupado}
                        aria-pressed={asistio === valor}
                        // Tocar otra vez lo marcado lo deja sin marcar.
                        onClick={() => guardar(p.id, () => onAsistencia(p, asistio === valor ? null : valor))}
                        className={`${claseOpcion(asistio === valor)} min-h-11 flex-1 px-3`}
                      >
                        {texto}
                      </button>
                    ))}
                </div>
              </li>
            );
          })}
        </ul>
      </main>
    </div>
  );
}
