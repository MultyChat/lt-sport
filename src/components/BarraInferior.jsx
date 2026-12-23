import { IconoBalon, IconoBrujula, IconoCalendario, IconoCasa, IconoPersona } from "./iconos";

const ITEMS = [
  { id: "inicio", texto: "Inicio", Icono: IconoCasa, accion: "onInicio" },
  { id: "explorar", texto: "Explorar", Icono: IconoBrujula, accion: "onExplorar" },
  { id: "partidos", texto: "Mis partidos", Icono: IconoBalon, accion: "onPartidos" },
  { id: "reservas", texto: "Mis reservas", Icono: IconoCalendario, accion: "onReservas" },
  { id: "perfil", texto: "Perfil", Icono: IconoPersona, accion: "onPerfil" },
];

// Barra de navegación de abajo.
// "navegacion" trae una función por botón (se arma una sola vez en App.jsx) y
// "activo" marca en dorado la sección en la que está el usuario (o ninguna).
export default function BarraInferior({ activo, navegacion }) {
  return (
    <nav
      aria-label="Navegación principal"
      className="font-display text-white fixed bottom-0 inset-x-0 z-20 bg-[#100f0c]/95 backdrop-blur border-t border-white/5"
    >
      <div className="max-w-md mx-auto grid grid-cols-5 px-1 pt-3 pb-6">
        {ITEMS.map(({ id, texto, Icono, accion }) => {
          const esActivo = activo === id;
          return (
            <button
              key={id}
              onClick={navegacion[accion]}
              aria-current={esActivo ? "page" : undefined}
              className={`flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-[#e8b65a] rounded-lg ${
                esActivo ? "text-[#e8b65a]" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Icono className="w-6 h-6" />
              <span className="text-[11px] leading-5 whitespace-nowrap">{texto}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
