import { IconoRuta } from "./iconos";
import { EncabezadoPantalla, FotoDeporte } from "./piezas";
import { clasePrincipal, claseSecundario } from "../lib/estilos";
import { formatoCLP } from "../lib/formato";
import { enlaceComoLlegar, puntoDe } from "../lib/geo";

export default function CanchasRecinto({ recinto, canchas, onVolver, onReservar }) {
  const punto = puntoDe(recinto);

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo="Canchas" onVolver={onVolver} />

        <section className="mt-5">
          <h2 className="text-2xl font-semibold break-words">{recinto.name}</h2>
          <p className="mt-1 text-[15px] text-zinc-400 break-words">
            {[recinto.address, recinto.city].filter(Boolean).join(" · ")}
          </p>
          {recinto.description && <p className="mt-3 text-[15px] text-zinc-300 break-words">{recinto.description}</p>}
          {(punto || recinto.phone) && (
            <div className="mt-4 flex gap-2">
              {punto && (
                <a
                  href={enlaceComoLlegar(punto)}
                  target="_blank"
                  rel="noreferrer"
                  className={`${claseSecundario} flex flex-1 items-center justify-center gap-2`}
                >
                  <IconoRuta className="w-5 h-5 text-[#e8b65a]" />
                  Cómo llegar
                </a>
              )}
              {recinto.phone && (
                <a href={`tel:${recinto.phone}`} className={`${claseSecundario} flex-1 text-center`}>
                  Llamar
                </a>
              )}
            </div>
          )}
        </section>

        {canchas.length === 0 ? (
          <p className="mt-10 text-center text-zinc-400">Este recinto aún no tiene canchas disponibles.</p>
        ) : (
          <ul className="mt-6 space-y-4">
            {canchas.map((c) => (
              <li key={c.id} className="rounded-2xl border border-white/10 bg-[#1a1815] p-4">
                <div className="flex gap-4">
                  <FotoDeporte deporte={c.sport} />
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[17px] font-medium break-words">{c.name}</h3>
                    <p className="mt-0.5 text-sm text-zinc-400">
                      {[c.sport, c.surface_type, c.capacity && `${c.capacity} jugadores`].filter(Boolean).join(" · ")}
                    </p>
                    <p className="mt-1 text-[15px] text-[#f6cf86]">{formatoCLP(c.price_per_hour)} la hora</p>
                  </div>
                </div>
                <button onClick={() => onReservar(c)} className={`${clasePrincipal} mt-4`}>
                  Ver horarios
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
