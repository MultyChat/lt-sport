import { Suspense, lazy, useMemo, useState } from "react";
import SelectorCiudad from "./SelectorCiudad";
import Notificaciones from "./Notificaciones";
import BarraInferior from "./BarraInferior";
import { IconoCampana, IconoChevron, IconoMas, IconoPin } from "./iconos";
import {
  DEPORTES,
  ESTILO_DEPORTE,
  cumpleFiltro,
  etiquetaDia,
  tipoDeporte,
} from "../lib/deportes";

// El mapa (MapLibre) pesa bastante: se descarga solo al abrir esa sección.
const SeccionMapa = lazy(() => import("./mapa/SeccionMapa"));

// Ciudades del selector. A futuro: las más usadas por el jugador.
const CIUDADES = ["Temuco", "Quellón", "Valdivia"];

/* ----------------------- Piezas compartidas ----------------------- */

function Encabezado({ ciudad, onCambiarCiudad, onNotificaciones }) {
  return (
    <header className="flex items-center justify-between">
      <SelectorCiudad
        ciudades={CIUDADES}
        ciudad={ciudad}
        onCambiar={onCambiarCiudad}
      />
      <button
        onClick={onNotificaciones}
        aria-label="Notificaciones (2 nuevas)"
        className="relative p-2 -mr-2 rounded-full text-zinc-200 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
      >
        <IconoCampana className="w-6 h-6" />
        <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#e8b65a] ring-2 ring-[#0b0a08]" />
      </button>
    </header>
  );
}

function TarjetaPartido({ partido, onAbrir }) {
  const estilo = ESTILO_DEPORTE[tipoDeporte(partido.sport)];
  const jugadores = partido.match_participants?.length ?? 0;

  return (
    <button
      onClick={() => onAbrir(partido)}
      className="snap-start shrink-0 w-[150px] text-left rounded-2xl overflow-hidden bg-[#1a1815] border border-white/5 focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
    >
      <div className="relative h-[100px]">
        {estilo.foto ? (
          <img
            src={estilo.foto}
            alt=""
            className="w-full h-full object-cover scale-110"
            loading="lazy"
          />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${estilo.fondo} flex items-center justify-center`}>
            <span className="text-5xl drop-shadow-lg" aria-hidden="true">{estilo.emoji}</span>
          </div>
        )}
        {/* Sombra inferior para que la foto se funda con la tarjeta */}
        <div className="absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-[#1a1815] to-transparent" />
        <span
          className="absolute -bottom-3 left-3 w-7 h-7 rounded-full bg-[#1a1815] ring-1 ring-white/15 flex items-center justify-center text-sm"
          aria-hidden="true"
        >
          {estilo.emoji}
        </span>
      </div>

      <div className="px-3 pt-5 pb-3">
        <p className="text-[13px] text-zinc-100 truncate">
          {partido.sport} · {etiquetaDia(partido.match_date)}
          {partido.start_time ? ` · ${partido.start_time.slice(0, 5)}` : ""}
        </p>
        <p className="mt-1.5 flex items-center gap-1 text-[13px] text-zinc-400 truncate">
          <IconoPin className="w-3.5 h-3.5 shrink-0 text-[#e8b65a]" />
          <span className="truncate">{partido.location_text || partido.city}</span>
        </p>
        <p className="mt-1 text-[12px] text-zinc-500">
          {jugadores}/{partido.max_players} jugadores
        </p>
      </div>
    </button>
  );
}

/* ---------------------------- Componente ---------------------------- */
export default function HomeJugador({
  profile,
  partidos,
  cargando,
  onCrearPartido,
  onExplorar,
  onPerfil,
  onAbrirPartido,
  onBuscarCancha,
  onMisPartidos,
  onMisReservas,
  onCerrarSesion,
}) {
  // Qué se muestra dentro del Home: "inicio", "notificaciones" o "mapa".
  const [vista, setVista] = useState("inicio");
  const [filtro, setFiltro] = useState("todos");
  const [ciudad, setCiudad] = useState(
    CIUDADES.includes(profile?.city) ? profile.city : CIUDADES[0]
  );

  // Partidos del deporte elegido, con los de la ciudad elegida primero.
  const visibles = useMemo(() => {
    return partidos
      .filter((p) => cumpleFiltro(filtro, p.sport))
      .sort((a, b) => (b.city === ciudad) - (a.city === ciudad));
  }, [partidos, filtro, ciudad]);

  if (vista === "notificaciones") {
    return <Notificaciones onVolver={() => setVista("inicio")} />;
  }

  if (vista === "mapa") {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 bg-[#0d0c0a] text-zinc-500 font-display flex items-center justify-center">
            Cargando mapa…
          </div>
        }
      >
        <SeccionMapa
          ciudadInicial={ciudad}
          partidosReales={partidos}
          onVolver={() => setVista("inicio")}
          onPerfil={onPerfil}
          onCrearPartido={onCrearPartido}
          onAbrirPartido={onAbrirPartido}
        />
      </Suspense>
    );
  }

  const encabezado = (
    <Encabezado
      ciudad={ciudad}
      onCambiarCiudad={setCiudad}
      onNotificaciones={() => setVista("notificaciones")}
    />
  );
  const barra = (
    <BarraInferior
      activo="inicio"
      onInicio={() => setVista("inicio")}
      onExplorar={onExplorar}
      onPerfil={onPerfil}
    />
  );

  /* ----------------------------- Inicio ----------------------------- */
  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      {/* Brillo cálido de fondo */}
      <div
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,rgba(232,182,90,0.10),transparent_60%)]"
        aria-hidden="true"
      />

      <main className="relative max-w-md mx-auto px-6 pt-8 pb-32">
        {encabezado}

        <h1 className="mt-8 text-[32px] leading-tight font-medium">
          <span className="text-zinc-100">¡Encuentra tu</span>
          <br />
          <span className="font-bold bg-gradient-to-r from-[#f6cf86] to-[#d99a3e] bg-clip-text text-transparent">
            próximo equipo!
          </span>
        </h1>

        {/* Filtros por deporte */}
        <nav
          aria-label="Filtrar por deporte"
          className="mt-6 -mx-6 px-6 flex gap-2 overflow-x-auto sin-scroll"
        >
          {DEPORTES.map((d) => {
            const activo = filtro === d.id;
            return (
              <button
                key={d.id}
                onClick={() => setFiltro(d.id)}
                aria-pressed={activo}
                className={`shrink-0 px-4 py-2 rounded-full text-[15px] transition focus-visible:outline-2 focus-visible:outline-[#e8b65a] ${
                  activo
                    ? "bg-[#e8b65a] text-black font-semibold"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                {d.label}
              </button>
            );
          })}
        </nav>

        {/* Partidos cercanos */}
        <section className="mt-8" aria-labelledby="titulo-cercanos">
          <div className="flex items-center justify-between">
            <h2 id="titulo-cercanos" className="flex items-center gap-2 text-lg font-medium">
              <IconoPin className="w-5 h-5 text-[#e8b65a]" />
              Partidos cerca de ti
            </h2>
            <button
              onClick={() => setVista("mapa")}
              className="flex items-center gap-1 text-[15px] text-[#e8b65a] hover:text-[#f6cf86] focus-visible:outline-2 focus-visible:outline-[#e8b65a] rounded"
            >
              Ver mapa
              <IconoChevron dir="right" className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4 -mx-6 px-6 flex gap-3 overflow-x-auto snap-x sin-scroll pb-2">
            {cargando && (
              <p className="text-zinc-500 text-sm py-10">Buscando partidos…</p>
            )}

            {!cargando && visibles.length === 0 && (
              <div className="w-full rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 text-center">
                <p className="text-zinc-300">No hay partidos por ahora.</p>
                <p className="text-zinc-500 text-sm mt-1">¡Crea el primero!</p>
              </div>
            )}

            {!cargando &&
              visibles.map((p) => (
                <TarjetaPartido key={p.id} partido={p} onAbrir={onAbrirPartido} />
              ))}
          </div>
        </section>

        {/* Acción principal */}
        <button
          onClick={onCrearPartido}
          className="mt-8 w-full flex items-center justify-center gap-3 py-4 rounded-2xl border border-[#e8b65a]/50 bg-gradient-to-b from-[#2a2316] to-[#17140f] text-[#f6cf86] text-lg shadow-[0_0_30px_-10px_rgba(232,182,90,0.5)] hover:border-[#e8b65a] focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
        >
          <IconoMas className="w-6 h-6" />
          Crear nuevo equipo
        </button>

        {/* Accesos rápidos (funciones que ya existían) */}
        <div className="mt-4 grid grid-cols-3 gap-2 text-[13px]">
          {[
            ["Buscar cancha", onBuscarCancha],
            ["Mis partidos", onMisPartidos],
            ["Mis reservas", onMisReservas],
          ].map(([texto, accion]) => (
            <button
              key={texto}
              onClick={accion}
              className="py-3 rounded-xl bg-[#1a1815] border border-white/5 text-zinc-300 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
            >
              {texto}
            </button>
          ))}
        </div>

        <button
          onClick={onCerrarSesion}
          className="mt-6 w-full text-sm text-zinc-500 hover:text-zinc-300"
        >
          Cerrar sesión
        </button>
      </main>

      {barra}
    </div>
  );
}
