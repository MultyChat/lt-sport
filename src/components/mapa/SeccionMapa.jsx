import { useMemo, useState } from "react";
import MapaLibre from "./MapaLibre";
import {
  CIUDADES_MAPA,
  NOMBRES_CIUDADES_MAPA,
  ciudadDelMapa,
  distanciaMetros,
  minutosCaminando,
  partidosEjemplo,
  ubicarPartidoReal,
} from "../../data/mapaCiudades";
import {
  DEPORTES,
  ESTILO_DEPORTE,
  cumpleFiltro,
  etiquetaDia,
  normalizar,
  tipoDeporte,
} from "../../lib/deportes";
import { IconoCasa, IconoChevron, IconoMas, IconoPersona } from "../iconos";

const IconoFiltros = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
    <path d="M4 7h10M18 7h2M4 17h4M12 17h8" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="10" cy="17" r="2" />
  </svg>
);

const IconoLupa = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={className} aria-hidden="true">
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </svg>
);

export default function SeccionMapa({
  ciudadInicial,
  partidosReales,
  onVolver,
  onPerfil,
  onCrearPartido,
  onAbrirPartido,
}) {
  const [ciudad, setCiudad] = useState(ciudadDelMapa(ciudadInicial) || "Temuco");
  const [filtro, setFiltro] = useState("todos");
  const [verFiltros, setVerFiltros] = useState(false);
  const [busqueda, setBusqueda] = useState("");
  const [seleccionadoId, setSeleccionadoId] = useState(null);

  const { centro, zoom } = CIUDADES_MAPA[ciudad];

  // Partidos reales (posición aproximada) + ejemplos, solo de la ciudad elegida.
  const puntos = useMemo(() => {
    const reales = partidosReales.map(ubicarPartidoReal).filter(Boolean);
    const texto = normalizar(busqueda.trim());
    return [...reales, ...partidosEjemplo()]
      .filter((p) => p.city === ciudad)
      .filter((p) => cumpleFiltro(filtro, p.sport))
      .filter(
        (p) =>
          !texto ||
          normalizar(`${p.sport} ${p.location_text}`).includes(texto)
      )
      .map((p) => ({ ...p, metros: distanciaMetros(centro, p.coords) }))
      .sort((a, b) => a.metros - b.metros);
  }, [partidosReales, ciudad, filtro, busqueda, centro]);

  // El seleccionado; si no hay, el más cercano.
  const seleccionado = puntos.find((p) => p.id === seleccionadoId) || puntos[0];

  const cambiarCiudad = (c) => {
    setCiudad(c);
    setSeleccionadoId(null);
  };

  return (
    <div className="fixed inset-0 bg-[#0d0c0a] text-white font-display overflow-hidden">
      {/* Mapa de fondo */}
      <MapaLibre
        centro={centro}
        zoom={zoom}
        partidos={puntos}
        seleccionadoId={seleccionado?.id}
        onSeleccionar={setSeleccionadoId}
      />

      {/* Parte de arriba: título, buscador, ciudades y filtros */}
      <div className="absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-[#0d0c0a] via-[#0d0c0a]/85 to-transparent pb-8">
        <div className="max-w-md mx-auto px-5 pt-6">
          <header className="flex items-center justify-between">
            <button
              onClick={onVolver}
              aria-label="Volver al inicio"
              className="-ml-2 p-2 rounded-full text-zinc-200 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
            >
              <IconoChevron dir="left" className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-medium">Mapa</h1>
            <button
              onClick={() => setVerFiltros((v) => !v)}
              aria-label="Filtrar por deporte"
              aria-expanded={verFiltros}
              className={`-mr-2 p-2 rounded-full focus-visible:outline-2 focus-visible:outline-[#e8b65a] ${
                verFiltros || filtro !== "todos" ? "text-[#e8b65a]" : "text-zinc-200 hover:text-white"
              }`}
            >
              <IconoFiltros className="w-6 h-6" />
            </button>
          </header>

          <label className="mt-4 flex items-center gap-2 rounded-2xl border border-white/10 bg-[#1a1815]/90 backdrop-blur px-4 py-3 focus-within:border-[#e8b65a]/60">
            <IconoLupa className="w-5 h-5 text-zinc-400" />
            <span className="sr-only">Buscar en el mapa</span>
            <input
              type="search"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value);
                setSeleccionadoId(null);
              }}
              placeholder="Buscar en el mapa..."
              className="flex-1 bg-transparent text-[15px] text-white placeholder:text-zinc-500 outline-none"
            />
          </label>

          {/* Ciudades del mapa */}
          <div className="mt-3 flex gap-2" role="group" aria-label="Ciudad del mapa">
            {NOMBRES_CIUDADES_MAPA.map((c) => (
              <button
                key={c}
                onClick={() => cambiarCiudad(c)}
                aria-pressed={c === ciudad}
                className={`px-4 py-1.5 rounded-full text-sm backdrop-blur focus-visible:outline-2 focus-visible:outline-[#e8b65a] ${
                  c === ciudad
                    ? "bg-[#e8b65a] text-black font-semibold"
                    : "bg-[#1a1815]/80 border border-white/10 text-zinc-300"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Filtros por deporte (se abren con el botón de arriba) */}
          {verFiltros && (
            <div className="mt-3 flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-[#1a1815]/95 p-3">
              {DEPORTES.map((d) => (
                <button
                  key={d.id}
                  onClick={() => {
                    setFiltro(d.id);
                    setSeleccionadoId(null);
                  }}
                  aria-pressed={filtro === d.id}
                  className={`px-3 py-1.5 rounded-full text-sm focus-visible:outline-2 focus-visible:outline-[#e8b65a] ${
                    filtro === d.id
                      ? "bg-[#e8b65a] text-black font-semibold"
                      : "text-zinc-300 hover:text-white"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Parte de abajo: tarjeta del partido + barra */}
      <div className="absolute inset-x-0 bottom-0 z-10 pointer-events-none">
        <div className="max-w-md mx-auto px-4 pb-3 pointer-events-auto">
          {seleccionado ? (
            <TarjetaMapa
              partido={seleccionado}
              onAbrir={() => onAbrirPartido(seleccionado)}
            />
          ) : (
            <div className="rounded-3xl border border-white/10 bg-[#1a1815]/95 backdrop-blur p-5 text-center">
              <p className="text-zinc-300">No hay partidos con ese filtro en {ciudad}.</p>
            </div>
          )}
        </div>

        <BarraMapa
          onInicio={onVolver}
          onCrear={onCrearPartido}
          onPerfil={onPerfil}
        />
      </div>
    </div>
  );
}

function TarjetaMapa({ partido, onAbrir }) {
  const estilo = ESTILO_DEPORTE[tipoDeporte(partido.sport)];
  const minutos = minutosCaminando(partido.metros);

  return (
    <article className="relative rounded-3xl border border-white/10 bg-[#1a1815]/95 backdrop-blur p-3 shadow-2xl shadow-black/60">
      <span className="absolute left-1/2 -translate-x-1/2 top-1.5 w-10 h-1 rounded-full bg-white/15" aria-hidden="true" />
      <div className="flex items-center gap-3 pt-2">
        <div className="shrink-0 w-20 h-20 rounded-2xl overflow-hidden">
          {estilo.foto ? (
            <img src={estilo.foto} alt="" className="w-full h-full object-cover scale-110" />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${estilo.fondo} flex items-center justify-center text-3xl`}>
              <span aria-hidden="true">{estilo.emoji}</span>
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="text-[17px] font-medium truncate">Partido de {estilo.nombre}</h2>
          <p className="mt-1 text-sm truncate">
            <span className="text-[#e8b65a]">A {minutos} min</span>
            <span className="text-zinc-400"> · {partido.location_text}</span>
          </p>
          <p className="mt-1 text-xs text-zinc-500 truncate">
            {etiquetaDia(partido.match_date)}
            {partido.start_time ? ` · ${partido.start_time.slice(0, 5)}` : ""}
            {` · ${partido.inscritos}/${partido.max_players} jugadores`}
          </p>
          {(partido.ejemplo || partido.aproximado) && (
            <p className="mt-1 text-[11px] text-zinc-500">
              {partido.ejemplo ? "Partido de ejemplo" : "Ubicación aproximada"}
            </p>
          )}
        </div>

        {!partido.ejemplo && (
          <button
            onClick={onAbrir}
            aria-label={`Ver detalle del partido de ${estilo.nombre}`}
            className="shrink-0 w-12 h-12 rounded-2xl bg-gradient-to-b from-[#f6cf86] to-[#d99a3e] text-black flex items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b65a]"
          >
            <IconoChevron dir="right" className="w-6 h-6" />
          </button>
        )}
      </div>
    </article>
  );
}

// Barra inferior propia del mapa: "Explorar" se reemplaza por el botón "+".
function BarraMapa({ onInicio, onCrear, onPerfil }) {
  return (
    <nav
      aria-label="Navegación del mapa"
      className="pointer-events-auto bg-[#100f0c]/95 backdrop-blur border-t border-white/5"
    >
      <div className="max-w-md mx-auto grid grid-cols-3 items-end pt-2 pb-6">
        <button onClick={onInicio} className="flex flex-col items-center gap-1 text-zinc-400 hover:text-white">
          <IconoCasa className="w-6 h-6" />
          <span className="text-sm">Inicio</span>
        </button>

        <div className="flex justify-center">
          <button
            onClick={onCrear}
            aria-label="Crear nuevo partido"
            className="-mt-9 w-16 h-16 rounded-full bg-gradient-to-b from-[#f6cf86] to-[#d99a3e] text-black flex items-center justify-center ring-[6px] ring-[#100f0c] shadow-[0_0_30px_-4px_rgba(232,182,90,0.6)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e8b65a]"
          >
            <IconoMas className="w-8 h-8" />
          </button>
        </div>

        <button onClick={onPerfil} className="flex flex-col items-center gap-1 text-zinc-400 hover:text-white">
          <IconoPersona className="w-6 h-6" />
          <span className="text-sm">Perfil</span>
        </button>
      </div>
    </nav>
  );
}
