import { IconoCalendario, IconoChevron, IconoGrupo, IconoReloj } from "./iconos";

// Notificaciones de ejemplo. Más adelante vendrán de Supabase
// (por ejemplo, de una tabla "notificaciones" por usuario).
const EJEMPLOS = [
  {
    id: 1,
    icono: IconoReloj,
    texto: "El partido comienza a las 18:00",
    detalle: "Fútbol · Estadio El Alto",
    cuando: "Hace 5 min",
    nueva: true,
  },
  {
    id: 2,
    icono: IconoGrupo,
    texto: "Aún faltan jugadores para tu equipo",
    detalle: "Invita a tus amigos para completar los cupos",
    cuando: "Hace 1 h",
    nueva: true,
  },
  {
    id: 3,
    icono: IconoCalendario,
    texto: "Tienes un partido para mañana",
    detalle: "Revisa la hora y el lugar",
    cuando: "Ayer",
    nueva: false,
  },
];

export default function Notificaciones({ onVolver }) {
  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-6 pt-8 pb-12">
        <header className="flex items-center gap-3">
          <button
            onClick={onVolver}
            aria-label="Volver al inicio"
            className="-ml-2 p-2 rounded-full text-zinc-300 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
          >
            <IconoChevron dir="left" className="w-6 h-6" />
          </button>
          <h1 className="text-2xl font-semibold">Notificaciones</h1>
        </header>

        <ul className="mt-6 space-y-3">
          {EJEMPLOS.map(({ id, icono: Icono, texto, detalle, cuando, nueva }) => (
            <li
              key={id}
              className={`flex gap-4 rounded-2xl border p-4 ${
                nueva
                  ? "border-[#e8b65a]/30 bg-[#1f1a12]"
                  : "border-white/5 bg-[#151310]"
              }`}
            >
              <span className="shrink-0 w-11 h-11 rounded-full bg-[#e8b65a]/15 text-[#e8b65a] flex items-center justify-center">
                <Icono className="w-5 h-5" />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-[15px] text-zinc-100">{texto}</p>
                <p className="mt-0.5 text-sm text-zinc-400">{detalle}</p>
                <p className="mt-1.5 text-xs text-zinc-500">{cuando}</p>
              </div>
              {nueva && (
                <span
                  className="mt-1.5 w-2.5 h-2.5 shrink-0 rounded-full bg-[#e8b65a]"
                  aria-label="Nueva"
                />
              )}
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
