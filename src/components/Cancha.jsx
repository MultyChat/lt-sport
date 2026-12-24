import { tipoDeporte } from "../lib/deportes";
import { NOMBRE_EQUIPO, colorDe, formacionesDe } from "../lib/equipos";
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

// "lugar" trae left, top y width: al cambiar, el jugador se desliza hasta el puesto nuevo.
function Puesto({ jugador, color, camiseta, elegido, etiqueta, lugar, onTocar }) {
  const nombre = jugador ? nombreCorto(jugador.profiles?.full_name) : "Libre";
  const Contenido = onTocar ? "button" : "div";

  return (
    <Contenido
      {...(onTocar && { type: "button", onClick: onTocar, "aria-pressed": elegido, "aria-label": `${nombre}, ${etiqueta}` })}
      style={lugar}
      className="absolute flex max-w-20 -translate-x-1/2 -translate-y-1/2 flex-col items-center rounded-lg py-0.5 transition-[left,top] duration-700 ease-in-out motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-white"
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

const ALTO_TITULO = 40;
const ALTO_FILA = 64;

function Mitad({ lado, equipo, ajuste, arriba, solo, camisetas, elegido, onTocar }) {
  const color = colorDe(ajuste.color);
  // El alto sirve para cualquiera de sus formaciones, así la cancha no salta al cambiar.
  const masFilas = Math.max(...formacionesDe(equipo.length).map((f) => f.split("-").length));
  const alto = Math.max(solo ? 360 : 200, ALTO_TITULO + masFilas * ALTO_FILA);

  // La formación se cuenta desde el arco: el de arriba parte arriba y el otro, abajo.
  const filas = ajuste.formacion.split("-").map(Number);
  const lugares = filas.flatMap((cuantos, fila) => {
    const desdeArriba = arriba ? fila : filas.length - 1 - fila;
    const top = ALTO_TITULO + ((desdeArriba + 0.5) / filas.length) * (alto - ALTO_TITULO);
    return Array.from({ length: cuantos }, (_, i) => ({
      left: `${((i + 0.5) / cuantos) * 100}%`,
      top,
      width: `${100 / cuantos}%`,
    }));
  });

  return (
    <div className="relative mx-2" style={{ height: alto }}>
      <p
        className="absolute left-1/2 top-3 -translate-x-1/2 whitespace-nowrap rounded-lg px-3 py-0.5 text-sm font-semibold"
        style={{ background: color.fondo, color: color.texto }}
      >
        {NOMBRE_EQUIPO[lado]} ({equipo.filter(Boolean).length})
        <span className="sr-only">, color {color.nombre}</span>
      </p>
      {lugares.map((lugar, i) => (
        <Puesto
          key={i}
          lugar={lugar}
          jugador={equipo[i]}
          color={color}
          camiseta={camisetas}
          elegido={elegido?.equipo === lado && elegido.puesto === i}
          etiqueta={`${NOMBRE_EQUIPO[lado]}, puesto ${i + 1}`}
          onTocar={onTocar && (() => onTocar({ equipo: lado, puesto: i }))}
        />
      ))}
    </div>
  );
}

// Cancha con los dos equipos, o con uno si se indica "solo" ("local" | "visit").
// onTocar({ equipo, puesto }) es opcional: sin él, la cancha es solo para mirar.
export default function Cancha({ deporte, equipos, ajustes, solo, camisetas, elegido, onTocar }) {
  const tipo = tipoDeporte(deporte);
  return (
    <div
      className="relative overflow-hidden rounded-2xl"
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
          solo={Boolean(solo)}
          camisetas={camisetas}
          elegido={elegido}
          onTocar={onTocar}
        />
      ))}
    </div>
  );
}
