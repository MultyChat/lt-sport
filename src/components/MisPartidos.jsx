import { IconoCalendario, IconoChevron, IconoGrupo, IconoReloj } from "./iconos";
import { EncabezadoPantalla, FotoDeporte, Pestanas, SinResultados } from "./piezas";
import { fechaCorta, horario, ordenarPorFecha, yaPaso } from "../lib/deportes";

function TarjetaPartido({ partido, usuarioId, enPestana, onAbrir }) {
  const inscritos = partido.match_participants?.length ?? 0;
  const pasado = yaPaso(partido.match_date);
  const completo = inscritos >= partido.max_players;

  let chip = { texto: "Disponible", color: "bg-emerald-500/15 text-emerald-300" };
  if (pasado) chip = { texto: "Finalizado", color: "bg-white/10 text-zinc-300" };
  else if (completo) chip = { texto: "Completo", color: "bg-[#e8b65a]/15 text-[#f6cf86]" };

  return (
    <button
      onClick={() => onAbrir(partido)}
      className={`block w-full rounded-2xl border border-white/10 bg-[#1a1815] p-4 text-left hover:border-[#e8b65a]/40 focus-visible:outline-2 focus-visible:outline-[#e8b65a] ${
        pasado ? "opacity-60" : ""
      }`}
    >
      <div className="flex gap-4">
        <FotoDeporte deporte={partido.sport} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-medium leading-snug break-words">{partido.sport}</h2>
          <p className="mt-0.5 text-sm text-zinc-400 break-words">
            {[partido.location_text, partido.city].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-2 text-[15px] text-zinc-200">
        <p className="flex items-center gap-3">
          <IconoCalendario className="w-5 h-5 shrink-0 text-zinc-400" />
          {fechaCorta(partido.match_date)}
        </p>
        <p className="flex items-center gap-3">
          <IconoReloj className="w-5 h-5 shrink-0 text-zinc-400" />
          {horario(partido.start_time, partido.end_time)}
        </p>
        <p className="flex items-center gap-3">
          <IconoGrupo className="w-5 h-5 shrink-0 text-zinc-400" />
          {inscritos} / {partido.max_players} jugadores
        </p>
      </div>

      <div className="mt-4 flex items-center gap-2">
        <span className={`rounded-full px-3 py-1 text-sm ${chip.color}`}>{chip.texto}</span>
        {enPestana === "juego" && partido.creator_id === usuarioId && (
          <span className="text-sm text-zinc-400">Lo organizas tú</span>
        )}
        <IconoChevron dir="right" className="ml-auto w-5 h-5 text-zinc-400" />
      </div>
    </button>
  );
}

export default function MisPartidos({
  organizo,
  juego,
  usuarioId,
  pestana,
  onPestana,
  onVolver,
  onAbrir,
  onCrear,
  onExplorar,
}) {
  const visibles = ordenarPorFecha(pestana === "organizo" ? organizo : juego, "match_date");

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo="Mis partidos" onVolver={onVolver} />

        <Pestanas
          etiqueta="Elegir partidos"
          activa={pestana}
          onCambiar={onPestana}
          opciones={[
            { id: "organizo", titulo: "Organizo", cantidad: organizo.length },
            { id: "juego", titulo: "Juego", cantidad: juego.length },
          ]}
        />

        {visibles.length > 0 ? (
          <ul className="mt-5 space-y-4">
            {visibles.map((p) => (
              <li key={p.id}>
                <TarjetaPartido partido={p} usuarioId={usuarioId} enPestana={pestana} onAbrir={onAbrir} />
              </li>
            ))}
          </ul>
        ) : pestana === "organizo" ? (
          <SinResultados texto="Todavía no organizas ningún partido." boton="Crear nuevo partido" onClick={onCrear} />
        ) : (
          <SinResultados texto="Todavía no te unes a ningún partido." boton="Explorar partidos" onClick={onExplorar} />
        )}
      </main>
    </div>
  );
}
