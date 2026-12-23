import {
  IconoBalon,
  IconoBandeja,
  IconoBrujula,
  IconoCalendario,
  IconoCasa,
  IconoGrupo,
  IconoPersona,
} from "./iconos";

const INICIO = { id: "inicio", texto: "Inicio", Icono: IconoCasa, accion: "onInicio" };
const PERFIL = { id: "perfil", texto: "Perfil", Icono: IconoPersona, accion: "onPerfil" };

const JUGADOR = [
  INICIO,
  { id: "explorar", texto: "Explorar", Icono: IconoBrujula, accion: "onExplorar" },
  { id: "partidos", texto: "Mis partidos", Icono: IconoBalon, accion: "onPartidos" },
  { id: "reservas", texto: "Mis reservas", Icono: IconoCalendario, accion: "onReservas" },
  PERFIL,
];

const ADMIN = [
  INICIO,
  { id: "solicitudes", texto: "Solicitudes", Icono: IconoBandeja, accion: "onSolicitudes" },
  { id: "agenda", texto: "Agenda", Icono: IconoCalendario, accion: "onAgenda" },
  { id: "canchas", texto: "Mis canchas", Icono: IconoGrupo, accion: "onCanchas" },
  PERFIL,
];

// Barra de navegación de abajo.
// "navegacion" trae una función por botón (se arma una sola vez en App.jsx), si es un
// administrador y cuántas solicitudes tiene. "activo" marca en dorado la sección actual.
export default function BarraInferior({ activo, navegacion }) {
  return (
    <nav
      aria-label="Navegación principal"
      className="font-display text-white fixed bottom-0 inset-x-0 z-20 bg-[#100f0c]/95 backdrop-blur border-t border-white/5"
    >
      <div className="max-w-md mx-auto grid grid-cols-5 px-1 pt-3 pb-6">
        {(navegacion.esAdmin ? ADMIN : JUGADOR).map(({ id, texto, Icono, accion }) => {
          const esActivo = activo === id;
          const avisos = id === "solicitudes" ? navegacion.solicitudes : 0;
          return (
            <button
              key={id}
              onClick={navegacion[accion]}
              aria-current={esActivo ? "page" : undefined}
              className={`flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-[#e8b65a] rounded-lg ${
                esActivo ? "text-[#e8b65a]" : "text-zinc-400 hover:text-white"
              }`}
            >
              <span className="relative">
                <Icono className="w-6 h-6" />
                {avisos > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-[#e8b65a] px-1 text-center text-[10px] font-semibold leading-4 text-black">
                    {avisos}
                  </span>
                )}
              </span>
              <span className="text-[11px] leading-5 whitespace-nowrap">{texto}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
