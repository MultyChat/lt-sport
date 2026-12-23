import { useState } from "react";
import { IconoCalendario, IconoChevron, IconoGrupo, IconoReloj, IconoRuta } from "./iconos";
import { AccionConfirmada } from "./piezas";
import { ESTILO_DEPORTE, etiquetaDia, horario, tipoDeporte, yaPaso } from "../lib/deportes";
import { formatoCLP } from "../lib/formato";
import { enlaceComoLlegar, puntoDe } from "../lib/geo";

const IconoNota = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M5 4h14v12l-4 4H5V4Z" />
    <path d="M8.5 9h7M8.5 13h4" />
  </svg>
);

const IconoPrecio = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M14.5 9.2c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.1 0-2-.4-2.5-1.2M12 6.5V8M12 16v1.5" />
  </svg>
);

const mayuscula = (texto = "") => texto.charAt(0).toUpperCase() + texto.slice(1);

// "2026-12-17" -> "Hoy, 17 de diciembre" o "Viernes, 18 de diciembre"
const fechaLarga = (fecha) => {
  if (!fecha) return "Fecha por definir";
  const [a, m, d] = fecha.split("-").map(Number);
  const dia = new Date(a, m - 1, d);
  const corta = etiquetaDia(fecha);
  const nombre =
    corta === "Hoy" || corta === "Mañana"
      ? corta
      : mayuscula(dia.toLocaleDateString("es-CL", { weekday: "long" }));
  return `${nombre}, ${dia.toLocaleDateString("es-CL", { day: "numeric", month: "long" })}`;
};

// "Matías Rojas" -> "Matías R."
const nombreCorto = (nombre) => {
  const partes = (nombre || "").trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "Jugador";
  return partes.length === 1 ? partes[0] : `${partes[0]} ${partes[1][0].toUpperCase()}.`;
};

const iniciales = (nombre) =>
  (nombre || "J").trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

const EQUIPOS = { local: "Equipo local", visit: "Equipo visita" };

function Fila({ icono: Icono, children }) {
  return (
    <li className="flex items-start gap-3 py-3 text-[15px] text-zinc-200">
      <Icono className="w-5 h-5 mt-0.5 shrink-0 text-zinc-400" />
      <span className="min-w-0 break-words">{children}</span>
    </li>
  );
}

export default function DetallePartido({
  partido,
  participantes,
  usuarioId,
  onVolver,
  onUnirme,
  onSalir,
  onAsignarEquipos,
}) {
  const [uniendo, setUniendo] = useState(false);
  const [copiado, setCopiado] = useState(false);

  const estilo = ESTILO_DEPORTE[tipoDeporte(partido.sport)];
  const cupos = Math.max(0, partido.max_players - participantes.length);
  const yaEstoy = participantes.some((p) => p.user_id === usuarioId);
  const punto = puntoDe(partido);
  const finalizado = yaPaso(partido.match_date);
  const soyOrganizador = partido.creator_id === usuarioId;
  const enlace = `https://ltsport.cl/match/${partido.invite_code}`;

  // Quien organiza va primero en la lista.
  const jugadores = [...participantes].sort(
    (a, b) => (b.user_id === partido.creator_id) - (a.user_id === partido.creator_id)
  );

  const unirme = async () => {
    setUniendo(true);
    await onUnirme();
    setUniendo(false);
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };

  let textoBoton = "Unirme al partido";
  if (finalizado) textoBoton = "Partido finalizado";
  else if (cupos === 0) textoBoton = "Partido completo";
  else if (uniendo) textoBoton = "Uniéndote…";
  else if (soyOrganizador) textoBoton = "Voy a jugar también";
  const puedeUnirse = !finalizado && !yaEstoy && cupos > 0 && !uniendo;

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      {/* El espacio de abajo deja lugar al botón fijo */}
      <main className="max-w-md mx-auto px-5 pt-6 pb-28">
        <header className="grid grid-cols-[40px_1fr_40px] items-center">
          <button
            onClick={onVolver}
            aria-label="Volver"
            className="-ml-2 p-2 rounded-full text-zinc-200 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
          >
            <IconoChevron dir="left" className="w-6 h-6" />
          </button>
          <h1 className="text-center text-xl font-medium">Detalle del partido</h1>
        </header>

        {/* Foto del deporte */}
        <div className="mt-4 h-44 rounded-2xl overflow-hidden">
          {estilo.foto ? (
            <img src={estilo.foto} alt="" className="w-full h-full object-cover scale-110" />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${estilo.fondo} flex items-center justify-center text-7xl`}>
              <span aria-hidden="true">{estilo.emoji}</span>
            </div>
          )}
        </div>

        <h2 className="mt-5 text-2xl font-semibold break-words">{mayuscula(partido.sport)}</h2>
        <p className="mt-1 text-[15px] text-zinc-400 break-words">
          {[partido.location_text, partido.city].filter(Boolean).join(" - ")}
        </p>
        {punto && (
          <a
            href={enlaceComoLlegar(punto)}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#e8b65a]/50 px-4 py-2 text-[15px] text-[#f6cf86] hover:border-[#e8b65a] focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
          >
            <IconoRuta className="w-5 h-5" />
            Cómo llegar
          </a>
        )}
        {(soyOrganizador || yaEstoy) && (
          <p className="mt-2 text-sm text-[#e8b65a]">
            {soyOrganizador && yaEstoy
              ? "Tú organizas este partido y estás inscrito"
              : soyOrganizador
              ? "Tú organizas este partido"
              : "Estás inscrito en este partido"}
          </p>
        )}

        {/* Datos del partido */}
        <ul className="mt-4 border-y border-white/10 divide-y divide-white/10">
          <Fila icono={IconoCalendario}>{fechaLarga(partido.match_date)}</Fila>
          <Fila icono={IconoReloj}>{horario(partido.start_time, partido.end_time)}</Fila>
          <Fila icono={IconoGrupo}>
            {participantes.length} / {partido.max_players} jugadores
            <span className="text-zinc-500">
              {cupos === 0 ? " · completo" : ` · ${cupos === 1 ? "queda 1 cupo" : `quedan ${cupos} cupos`}`}
            </span>
          </Fila>
          {partido.court_price != null && (
            <Fila icono={IconoPrecio}>
              {partido.court_price === 0 ? (
                "Cancha gratis"
              ) : (
                <>
                  {formatoCLP(partido.court_price)} la cancha
                  <span className="text-zinc-500">
                    {" "}· ≈ {formatoCLP(Math.ceil(partido.court_price / partido.max_players))} por jugador
                  </span>
                </>
              )}
            </Fila>
          )}
          {partido.description && <Fila icono={IconoNota}>{partido.description}</Fila>}
        </ul>

        {/* Jugadores */}
        <section className="mt-6" aria-labelledby="dp-jugadores">
          <div className="flex items-center justify-between">
            <h3 id="dp-jugadores" className="text-lg font-medium">
              Jugadores ({participantes.length})
            </h3>
            {participantes.length > 1 && (
              <button
                onClick={onAsignarEquipos}
                className="rounded text-[15px] text-[#e8b65a] hover:text-[#f6cf86] focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
              >
                Armar equipos
              </button>
            )}
          </div>

          {jugadores.length === 0 ? (
            <p className="mt-3 text-[15px] text-zinc-400">
              {soyOrganizador
                ? "Aún no hay jugadores. Comparte el link para invitarlos."
                : "Aún no hay jugadores. ¡Súmate primero!"}
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-white/10">
              {jugadores.map((p) => {
                const nombre = p.profiles?.full_name;
                return (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <span
                      className="w-10 h-10 shrink-0 rounded-full bg-[#2a2316] text-[#f6cf86] text-sm font-medium flex items-center justify-center"
                      aria-hidden="true"
                    >
                      {iniciales(nombre)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-[15px] text-zinc-100">
                        {nombreCorto(nombre)}
                        {p.user_id === usuarioId && <span className="text-zinc-500"> (tú)</span>}
                      </p>
                      {EQUIPOS[p.team] && (
                        <p className="text-sm text-zinc-500">{EQUIPOS[p.team]}</p>
                      )}
                    </div>
                    {p.user_id === partido.creator_id && (
                      <span className="shrink-0 rounded-full bg-[#e8b65a]/15 px-3 py-1 text-xs text-[#f6cf86]">
                        Organizador
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Invitación */}
        <section className="mt-6" aria-labelledby="dp-invitar">
          <h3 id="dp-invitar" className="text-lg font-medium">Link de invitación</h3>
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#1a1815] py-2 pl-4 pr-2">
            <span className="flex-1 min-w-0 truncate text-sm text-zinc-400">{enlace}</span>
            <button
              onClick={copiar}
              aria-live="polite"
              className="shrink-0 rounded-xl bg-[#e8b65a]/15 px-4 py-2 text-sm text-[#f6cf86] hover:bg-[#e8b65a]/25 focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
            >
              {copiado ? "Copiado" : "Copiar"}
            </button>
          </div>
        </section>
      </main>

      {/* Botón fijo, justo encima de la barra de navegación */}
      <div className="fixed inset-x-0 bottom-[84px] z-10 bg-gradient-to-t from-[#0b0a08] via-[#0b0a08]/90 to-transparent pt-6 pb-4">
        <div className="max-w-md mx-auto px-5">
          {yaEstoy && !finalizado ? (
            <AccionConfirmada
              texto="Salir del partido"
              pregunta="¿Sales del partido? Tu cupo quedará libre."
              textoSi="Sí, salir"
              onConfirmar={onSalir}
            />
          ) : (
            <button
              onClick={unirme}
              disabled={!puedeUnirse}
              className={`w-full py-4 rounded-2xl text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b65a] ${
                puedeUnirse && soyOrganizador
                  ? "border border-[#e8b65a]/60 bg-[#1f1a12] text-[#f6cf86]"
                  : puedeUnirse
                  ? "bg-gradient-to-b from-[#f6cf86] to-[#d99a3e] text-black"
                  : "bg-[#2a2620] text-zinc-400"
              }`}
            >
              {textoBoton}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
