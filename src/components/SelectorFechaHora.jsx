import { useState } from "react";
import TiraDias from "./TiraDias";
import { claseCampo, claseOpcion, clasePrincipal } from "../lib/estilos";
import { diasDesde, hoy, minutos, textoHora, yaEmpezo } from "../lib/horas";

const HORAS = Array.from({ length: 16 }, (_, i) => i + 7); // 7 a 22
const DURACIONES = [
  { min: 60, texto: "1 hora" },
  { min: 90, texto: "1 h 30" },
  { min: 120, texto: "2 horas" },
];

const Titulo = ({ children }) => <p className="mb-2 text-sm text-zinc-400">{children}</p>;

// Día, hora y duración con botones, sin escribir nada. La hora de término se calcula sola.
export default function SelectorFechaHora({ fecha, inicio, duracion, onFecha, onInicio, onDuracion, onListo }) {
  const dias = diasDesde(hoy(), 14);
  const [otraFecha, setOtraFecha] = useState(Boolean(fecha) && !dias.includes(fecha));
  const [y30, setY30] = useState(inicio.endsWith(":30"));

  const armar = (h, media) => `${String(h).padStart(2, "0")}:${media ? "30" : "00"}`;
  const horaElegida = inicio ? Number(inicio.slice(0, 2)) : null;
  const cabe = (min) => !inicio || minutos(inicio) + min < 1440;

  const elegirHora = (h) => {
    const nueva = armar(h, y30);
    onInicio(nueva);
    if (minutos(nueva) + duracion >= 1440) onDuracion(60);
  };

  const cambiarMedia = (media) => {
    setY30(media);
    if (horaElegida == null) return;
    const nueva = armar(horaElegida, media);
    onInicio(nueva);
    if (minutos(nueva) + duracion >= 1440) onDuracion(60);
  };

  return (
    <div className="space-y-5 pb-1">
      <div>
        <Titulo>¿Qué día?</Titulo>
        <TiraDias
          dias={dias}
          dia={fecha}
          onElegir={(d) => {
            setOtraFecha(false);
            onFecha(d);
          }}
        />
        {otraFecha ? (
          <label className="mt-3 block text-sm text-zinc-400">
            Otra fecha
            <input type="date" min={hoy()} value={fecha} onChange={(e) => onFecha(e.target.value)} className={claseCampo} />
          </label>
        ) : (
          <button
            type="button"
            onClick={() => setOtraFecha(true)}
            className="min-h-11 text-sm text-[#e8b65a] rounded focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
          >
            Elegir otra fecha
          </button>
        )}
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm text-zinc-400">¿A qué hora empieza?</p>
          <div role="group" aria-label="Minutos" className="flex gap-1">
            {[false, true].map((media) => (
              <button
                key={String(media)}
                type="button"
                onClick={() => cambiarMedia(media)}
                aria-pressed={y30 === media}
                className={`${claseOpcion(y30 === media)} px-3 py-1 text-sm`}
              >
                {media ? ":30" : ":00"}
              </button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {HORAS.map((h) => {
            const hora = armar(h, y30);
            return (
              <button
                key={h}
                type="button"
                disabled={Boolean(fecha) && yaEmpezo(fecha, hora)}
                onClick={() => elegirHora(h)}
                aria-pressed={inicio === hora}
                className={`${claseOpcion(inicio === hora)} py-2`}
              >
                {hora}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Titulo>¿Cuánto dura?</Titulo>
        <div className="grid grid-cols-3 gap-2">
          {DURACIONES.map((d) => (
            <button
              key={d.min}
              type="button"
              disabled={!cabe(d.min)}
              onClick={() => onDuracion(d.min)}
              aria-pressed={duracion === d.min}
              className={`${claseOpcion(duracion === d.min)} py-2`}
            >
              {d.texto}
            </button>
          ))}
        </div>
      </div>

      {fecha && inicio && yaEmpezo(fecha, inicio) ? (
        <p role="alert" className="text-sm text-red-300">Esa hora ya pasó. Elige una más tarde.</p>
      ) : (
        fecha &&
        inicio && (
          <button type="button" onClick={onListo} className={clasePrincipal}>
            Listo, de {inicio} a {textoHora(minutos(inicio) + duracion)}
          </button>
        )
      )}
    </div>
  );
}
