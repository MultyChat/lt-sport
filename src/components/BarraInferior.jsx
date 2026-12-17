import { IconoBrujula, IconoCasa, IconoPersona } from "./iconos";

// Barra de navegación de abajo (Inicio, Explorar, Perfil).
// "activo" marca en dorado la sección en la que está el usuario (o ninguna).
export default function BarraInferior({ activo, onInicio, onExplorar, onPerfil }) {
  const items = [
    { id: "inicio", texto: "Inicio", Icono: IconoCasa, accion: onInicio },
    { id: "explorar", texto: "Explorar", Icono: IconoBrujula, accion: onExplorar },
    { id: "perfil", texto: "Perfil", Icono: IconoPersona, accion: onPerfil },
  ];

  return (
    <nav
      aria-label="Navegación principal"
      className="fixed bottom-0 inset-x-0 z-20 bg-[#100f0c]/95 backdrop-blur border-t border-white/5"
    >
      <div className="max-w-md mx-auto grid grid-cols-3 pt-3 pb-6">
        {items.map(({ id, texto, Icono, accion }) => {
          const esActivo = activo === id;
          return (
            <button
              key={id}
              onClick={accion}
              aria-current={esActivo ? "page" : undefined}
              className={`flex flex-col items-center gap-1 focus-visible:outline-2 focus-visible:outline-[#e8b65a] rounded-lg ${
                esActivo ? "text-[#e8b65a]" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Icono className="w-6 h-6" />
              <span className="text-sm">{texto}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
