import { useEffect, useRef, useState } from "react";
import { IconoCheck, IconoChevron, IconoPin } from "./iconos";

// Botón con la ciudad actual que despliega una lista corta de ciudades.
// A futuro la lista serán las ciudades que más usa el jugador;
// por ahora llega fija desde HomeJugador.
export default function SelectorCiudad({ ciudades, ciudad, onCambiar }) {
  const [abierto, setAbierto] = useState(false);
  const contenedor = useRef(null);

  // Cerrar al hacer clic fuera o al apretar Escape.
  useEffect(() => {
    if (!abierto) return;
    const alClickFuera = (e) => {
      if (!contenedor.current?.contains(e.target)) setAbierto(false);
    };
    const alTecla = (e) => e.key === "Escape" && setAbierto(false);
    document.addEventListener("mousedown", alClickFuera);
    document.addEventListener("keydown", alTecla);
    return () => {
      document.removeEventListener("mousedown", alClickFuera);
      document.removeEventListener("keydown", alTecla);
    };
  }, [abierto]);

  const elegir = (c) => {
    onCambiar(c);
    setAbierto(false);
  };

  return (
    <div ref={contenedor} className="relative">
      <button
        onClick={() => setAbierto((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-label={`Ciudad: ${ciudad}. Cambiar ciudad`}
        className="flex items-center gap-2 rounded-full py-1 pr-2 text-zinc-200 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
      >
        <IconoPin className="w-5 h-5 text-[#e8b65a]" />
        <span className="text-[15px]">{ciudad}</span>
        <IconoChevron
          dir={abierto ? "up" : "down"}
          className="w-4 h-4 text-zinc-400"
        />
      </button>

      {abierto && (
        <ul
          role="listbox"
          aria-label="Elige tu ciudad"
          className="absolute left-0 top-full mt-2 z-30 w-52 rounded-2xl border border-white/10 bg-[#1a1815] p-1.5 shadow-2xl shadow-black/60"
        >
          <li className="px-3 pt-1.5 pb-2 text-xs text-zinc-500">
            Tus ciudades
          </li>
          {ciudades.map((c) => {
            const activa = c === ciudad;
            return (
              <li key={c} role="option" aria-selected={activa}>
                <button
                  onClick={() => elegir(c)}
                  className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-[15px] focus-visible:outline-2 focus-visible:outline-[#e8b65a] ${
                    activa
                      ? "bg-[#e8b65a]/10 text-[#f6cf86]"
                      : "text-zinc-200 hover:bg-white/5"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <IconoPin className="w-4 h-4 text-[#e8b65a]" />
                    {c}
                  </span>
                  {activa && <IconoCheck className="w-4 h-4" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
