import { mostrarMensaje } from "../lib/mensajes";

// Cancha con los jugadores de una reserva aprobada, y el link para invitarlos.
export default function PartidoReservado({ reserva, jugadores, onVolver }) {
const playersPerTeam = reserva.players_per_team || 7;
const totalPlayers = playersPerTeam * 2;

const localPositions = [
  { top: "88%", left: "50%" },
  { top: "72%", left: "30%" },
  { top: "72%", left: "70%" },
  { top: "58%", left: "18%" },
  { top: "58%", left: "42%" },
  { top: "58%", left: "58%" },
  { top: "58%", left: "82%" },
];

const visitPositions = [
  { top: "12%", left: "50%" },
  { top: "28%", left: "30%" },
  { top: "28%", left: "70%" },
  { top: "42%", left: "18%" },
  { top: "42%", left: "42%" },
  { top: "42%", left: "58%" },
  { top: "42%", left: "82%" },
];

const confirmedParticipants = jugadores.filter(
  (player) => player.attendance_status === "confirmed" || !player.attendance_status
);

const localPlayers = confirmedParticipants.filter(
  (player) => player.team === "local"
);

const visitPlayers = confirmedParticipants.filter(
  (player) => player.team === "visit"
);

const localFieldPlayers = localPositions.map((position, index) => {
  const player = localPlayers[index];

  return {
    name: player?.profiles?.full_name || "Disponible",
    isEmpty: !player,
    ...position,
  };
});

const visitFieldPlayers = visitPositions.map((position, index) => {
  const player = visitPlayers[index];

  return {
    name: player?.profiles?.full_name || "Disponible",
    isEmpty: !player,
    ...position,
  };
});

const joinedPlayers = localPlayers.length + visitPlayers.length;
const missingPlayers = totalPlayers - joinedPlayers;

const renderPlayer = (player, index) => (
  <div
    key={index}
    className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
    style={{ top: player.top, left: player.left }}
  >
    <div
      className={`w-12 h-12 rounded-full border-4 mx-auto flex items-center justify-center font-bold ${
        player.isEmpty
          ? "bg-zinc-700 border-zinc-500 text-zinc-300"
          : "bg-yellow-500 border-yellow-200 text-black"
      }`}
    >
      {player.isEmpty ? "+" : "👤"}
    </div>

    <p className="text-xs mt-1 text-white font-semibold">
      {player.name}
    </p>
  </div>
);

  const inviteLink =
  `${window.location.origin}?joinBooking=${reserva.id}`;

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      mostrarMensaje("Link copiado.");
    } catch {
      mostrarMensaje("No pudimos copiar el link.", "error");
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white px-4 py-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-yellow-500">
              Partido reservado
            </h1>
            <p className="text-zinc-400 mt-1">
              {reserva.courts?.name} · {reserva.booking_date}
            </p>
          </div>

          <button
            onClick={onVolver}
            className="bg-zinc-800 border border-zinc-700 px-5 py-3 rounded-2xl"
          >
            Volver
          </button>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 mb-6">
          <div className="grid md:grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-zinc-400 text-sm">
                Cancha
              </p>

              <p className="font-bold text-yellow-500">
                {reserva.courts?.name}
              </p>
            </div>

            <div>
              <p className="text-zinc-400 text-sm">
                Fecha
              </p>

              <p className="font-bold">
                {reserva.booking_date}
              </p>
            </div>

            <div>
              <p className="text-zinc-400 text-sm">
                Hora
              </p>

              <p className="font-bold">
                {reserva.start_time.slice(0,5)}
                {" - "}
                {reserva.end_time.slice(0,5)}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-center">
          <button
            onClick={copyInviteLink}
            className="bg-yellow-500 text-black font-bold px-6 py-3 rounded-2xl"
          >
            🔗 Copiar invitación
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-4 text-center mb-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-green-500 font-black text-xl">
              Local
            </p>
            <p className="text-2xl font-bold">
              {localPlayers.length} / {playersPerTeam}
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-yellow-500 font-black text-xl">
              Faltan
            </p>
            <p className="text-2xl font-bold">
              {missingPlayers}
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-red-500 font-black text-xl">
              Visita
            </p>
            <p className="text-2xl font-bold">
              {visitPlayers.length} / {playersPerTeam}
            </p>
          </div>
        </div>  

        <div className="flex items-center justify-center gap-8 mb-6">
          <h2 className="text-3xl font-black text-green-500">
            Local
          </h2>

          <div className="w-20 h-20 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-3xl font-black">
            VS
          </div>

          <h2 className="text-3xl font-black text-red-500">
            Visita
          </h2>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5">

          <div className="relative h-[700px] rounded-3xl overflow-hidden bg-green-600 border-4 border-green-300">

            <div className="absolute inset-6 border-2 border-green-200 rounded-2xl"></div>

            <div className="absolute top-1/2 left-0 right-0 border-t-2 border-green-200"></div>

            <div className="absolute top-1/2 left-1/2 w-32 h-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-green-200"></div>

            <div className="absolute top-6 left-1/2 w-40 h-24 -translate-x-1/2 border-2 border-green-200"></div>

            <div className="absolute bottom-6 left-1/2 w-40 h-24 -translate-x-1/2 border-2 border-green-200"></div>

            {localFieldPlayers.map(renderPlayer)}
            {visitFieldPlayers.map(renderPlayer)}

          </div>

        </div>
      </div>
    </div>
  );
}
