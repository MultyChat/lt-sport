import { SiluetasLista } from "../Siluetas";
import { useState } from "react";
import TiraDias from "../TiraDias";
import { IconoChevron } from "../iconos";
import { EncabezadoPantalla, SinResultados } from "../piezas";
import { fechaCorta } from "../../lib/deportes";
import { claseOpcion } from "../../lib/estilos";
import { HORAS_CANCHA, diasDesde, hoy, lunesDe, reservaEn, sumarDias, yaEmpezo } from "../../lib/horas";

const claseFlecha =
  "shrink-0 rounded-full border border-white/10 p-2 text-zinc-200 enabled:hover:border-[#e8b65a]/50 disabled:opacity-30 focus-visible:outline-2 focus-visible:outline-[#e8b65a]";

// diasAtras: hasta dónde hay reservas cargadas hacia el pasado.
export default function Agenda({ canchas, reservas, cargando, diasAtras, onVolver, onAgregarCancha }) {
  const [dia, setDia] = useState(hoy);
  const [canchaId, setCanchaId] = useState(null);
  const cancha = canchas.find((c) => c.id === canchaId) ?? canchas[0];

  const lunes = lunesDe(dia);
  const semana = diasDesde(lunes, 7);
  // Si hay varias a la misma hora, se muestra la confirmada.
  const deCancha = reservas
    .filter((r) => r.court_id === cancha?.id)
    .sort((a, b) => (b.status === "confirmed") - (a.status === "confirmed"));
  const marcas = {};
  for (const r of deCancha) marcas[r.booking_date] = (marcas[r.booking_date] ?? 0) + 1;

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo="Agenda" onVolver={onVolver} />

        {!cancha ? (
          cargando ? (
            <SiluetasLista texto="Cargando agenda…" cantidad={2} />
          ) : (
            <SinResultados texto="Agrega una cancha para ver su agenda." boton="Agregar cancha" onClick={onAgregarCancha} />
          )
        ) : (
          <>
            {canchas.length > 1 && (
              <div role="group" aria-label="Elegir cancha" className="mt-5 -mx-5 flex gap-2 overflow-x-auto px-5 sin-scroll">
                {canchas.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCanchaId(c.id)}
                    aria-pressed={c.id === cancha.id}
                    className={`${claseOpcion(c.id === cancha.id)} shrink-0 px-4 py-2`}
                  >
                    {c.name}
                  </button>
                ))}
              </div>
            )}

            <div className="mt-5 flex items-center justify-between">
              <button
                onClick={() => setDia(sumarDias(dia, -7))}
                disabled={sumarDias(lunes, -7) < sumarDias(hoy(), -diasAtras)}
                aria-label="Semana anterior"
                className={claseFlecha}
              >
                <IconoChevron dir="left" className="w-5 h-5" />
              </button>
              <button
                onClick={() => setDia(hoy())}
                disabled={dia === hoy()}
                className="min-h-11 rounded px-3 py-1 text-[15px] text-[#e8b65a] disabled:text-zinc-500 focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
              >
                Ir a hoy
              </button>
              <button onClick={() => setDia(sumarDias(dia, 7))} aria-label="Semana siguiente" className={claseFlecha}>
                <IconoChevron dir="right" className="w-5 h-5" />
              </button>
            </div>
            <TiraDias dias={semana} dia={dia} onElegir={setDia} marcas={marcas} className="mt-3 -mx-5 px-5" />

            <h2 className="mt-6 text-lg font-medium">{fechaCorta(dia)}</h2>
            <ul className="mt-3 divide-y divide-white/10 rounded-2xl border border-white/10 bg-[#1a1815]">
              {HORAS_CANCHA.map((h) => {
                const r = reservaEn(deCancha, dia, h);
                return (
                  <li key={h} className="flex min-h-12 items-center gap-4 px-4 py-2 text-[15px]">
                    <span className={`tabular-nums ${r ? "font-medium text-[#f6cf86]" : "text-zinc-400"}`}>{h}</span>
                    {r ? (
                      <>
                        <span className="min-w-0 flex-1 truncate">{r.profiles?.full_name || "Jugador"}</span>
                        {r.status === "pending" && (
                          <span className="shrink-0 rounded-full bg-[#e8b65a]/15 px-2.5 py-0.5 text-xs text-[#f6cf86]">
                            {yaEmpezo(r.booking_date, r.start_time) ? "Sin responder" : "Por responder"}
                          </span>
                        )}
                        {r.profiles?.phone && (
                          <a
                            href={`tel:${r.profiles.phone}`}
                            aria-label={`Llamar a ${r.profiles.full_name || "jugador"}`}
                            className="-my-2 flex min-h-11 shrink-0 items-center px-1 text-sm text-[#e8b65a] rounded focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
                          >
                            Llamar
                          </a>
                        )}
                      </>
                    ) : (
                      <span className="text-zinc-400">Libre</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </main>
    </div>
  );
}
