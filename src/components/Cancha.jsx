import { tipoDeporte } from "../lib/deportes";
import { NOMBRE_EQUIPO, colorDe } from "../lib/equipos";
import { iniciales, nombreCorto } from "../lib/formato";

const FONDOS = { basquet: "#70411f", padel: "#1c4a86", voley: "#8a4a22", tenis: "#285f8a" };
const CON_RED = ["padel", "voley", "tenis"];

// Líneas de la cancha vista desde arriba. Se estiran junto con la cancha.
function Lineas({ tipo }) {
  return (
    <svg
      viewBox="0 0 100 150"
      preserveAspectRatio="none"
      fill="none"
      stroke="rgba(255,255,255,0.45)"
      strokeWidth="1.5"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <rect x="3" y="2" width="94" height="146" vectorEffect="non-scaling-stroke" />
      <path d="M3 75H97" strokeDasharray={CON_RED.includes(tipo) ? "4 3" : undefined} vectorEffect="non-scaling-stroke" />
      {tipo === "basquet" ? (
        <>
          <path d="M36 2V30H64V2M36 148V120H64V148M12 2V14C12 48 88 48 88 14V2M12 148V136C12 102 88 102 88 136V148" vectorEffect="non-scaling-stroke" />
          <ellipse cx="50" cy="75" rx="13" ry="11" vectorEffect="non-scaling-stroke" />
        </>
      ) : tipo === "voley" ? (
        <path d="M3 50H97M3 100H97" vectorEffect="non-scaling-stroke" />
      ) : CON_RED.includes(tipo) ? (
        <path d="M3 34H97M3 116H97M50 34V116" vectorEffect="non-scaling-stroke" />
      ) : (
        <>
          <path d="M25 2V22H75V2M25 148V128H75V148M39 2V9H61V2M39 148V141H61V148" vectorEffect="non-scaling-stroke" />
          <ellipse cx="50" cy="75" rx="15" ry="12" vectorEffect="non-scaling-stroke" />
        </>
      )}
    </svg>
  );
}

function Puesto({ jugador, color, camiseta, elegido, etiqueta, onTocar }) {
  const nombre = jugador ? nombreCorto(jugador.profiles?.full_name) : "Libre";
  const Contenido = onTocar ? "button" : "div";

  return (
    <Contenido
      {...(onTocar && { type: "button", onClick: onTocar, "aria-pressed": elegido, "aria-label": `${nombre}, ${etiqueta}` })}
      className="flex min-w-0 max-w-20 flex-1 flex-col items-center rounded-lg py-0.5 focus-visible:outline-2 focus-visible:outline-white"
    >
      {camiseta ? (
        <svg viewBox="0 0 24 24" className="h-10 w-10" aria-hidden="true">
          <path d="M8 3 2.5 6.5 5 11l2-1v11h10V10l2 1 2.5-4.5L16 3c-.8 1.6-2.2 2.4-4 2.4S8.8 4.6 8 3Z" fill={color.fondo} stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
        </svg>
      ) : (
        <span
          aria-hidden="true"
          className={`flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-semibold ${
            jugador ? "border-white" : "border-dashed border-white/60 bg-black/20 text-white"
          } ${elegido ? "ring-4 ring-[#f6cf86]" : ""}`}
          style={jugador ? { background: color.fondo, color: color.texto } : undefined}
        >
          {jugador ? iniciales(jugador.profiles?.full_name) : "+"}
        </span>
      )}
      <span className="mt-0.5 w-full truncate text-center text-xs font-medium text-white [text-shadow:0_1px_2px_#000]">
        {nombre}
      </span>
    </Contenido>
  );
}

function Mitad({ lado, equipo, ajuste, arriba, camisetas, elegido, onTocar }) {
  const color = colorDe(ajuste.color);
  // La formación se cuenta desde el arco: el de arriba parte arriba y el otro, abajo.
  let puesto = 0;
  const filas = ajuste.formacion.split("-").map((n) => Array.from({ length: Number(n) }, () => puesto++));
  if (!arriba) filas.reverse();

  return (
    <div className="relative flex flex-1 flex-col items-center px-2 py-3">
      <p className="rounded-lg px-3 py-0.5 text-sm font-semibold" style={{ background: color.fondo, color: color.texto }}>
        {NOMBRE_EQUIPO[lado]} ({equipo.filter(Boolean).length})
        <span className="sr-only">, color {color.nombre}</span>
      </p>
      <div className="flex w-full flex-1 flex-col justify-around gap-2 pt-2">
        {filas.map((fila) => (
          <div key={fila[0]} className="flex justify-evenly">
            {fila.map((i) => (
              <Puesto
                key={i}
                jugador={equipo[i]}
                color={color}
                camiseta={camisetas}
                elegido={elegido?.equipo === lado && elegido.puesto === i}
                etiqueta={`${NOMBRE_EQUIPO[lado]}, puesto ${i + 1}`}
                onTocar={onTocar && (() => onTocar({ equipo: lado, puesto: i }))}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

// Cancha con los dos equipos, o con uno si se indica "solo" ("local" | "visit").
// onTocar({ equipo, puesto }) es opcional: sin él, la cancha es solo para mirar.
export default function Cancha({ deporte, equipos, ajustes, solo, camisetas, elegido, onTocar }) {
  const tipo = tipoDeporte(deporte);
  return (
    <div
      className="relative flex min-h-[400px] flex-col overflow-hidden rounded-2xl"
      style={{ background: FONDOS[tipo] ?? "#1b6b32" }}
    >
      <Lineas tipo={tipo} />
      {(solo ? [solo] : ["local", "visit"]).map((lado) => (
        <Mitad
          key={lado}
          lado={lado}
          equipo={equipos[lado]}
          ajuste={ajustes[lado]}
          arriba={!solo && lado === "local"}
          camisetas={camisetas}
          elegido={elegido}
          onTocar={onTocar}
        />
      ))}
    </div>
  );
}
