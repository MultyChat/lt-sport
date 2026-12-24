import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { crearMapa } from "./base";
import Creditos from "./Creditos";
import { IconoChevron, IconoMira } from "../iconos";
import { leerCoordenadas, pedirUbicacion } from "../../lib/geo";

// Pantalla completa para elegir un punto: el pin queda fijo al centro y se mueve el mapa.
export default function SelectorPunto({ centro, punto, onElegir, onCerrar }) {
  const contenedor = useRef(null);
  const mapa = useRef(null);
  const [actual, setActual] = useState(punto ?? centro);
  const [texto, setTexto] = useState("");
  const [aviso, setAviso] = useState("");
  const [buscando, setBuscando] = useState(false);

  useEffect(() => {
    const map = crearMapa(contenedor.current, punto ?? centro, punto ? 16.5 : 14);
    mapa.current = map;
    map.on("move", () => {
      const { lng, lat } = map.getCenter();
      setActual([lng, lat]);
    });
    return () => map.remove();
    // Solo al abrir: después manda el mapa.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escape cierra, y la página de atrás no se desplaza mientras está abierto.
  useEffect(() => {
    const tecla = (e) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = "";
    };
  }, [onCerrar]);

  const irA = (destino) => mapa.current.jumpTo({ center: destino, zoom: 16.5 });

  const irAMiUbicacion = async () => {
    setBuscando(true);
    setAviso("");
    try {
      const yo = await pedirUbicacion();
      if (mapa.current) irA(yo);
    } catch (e) {
      setAviso(e.message);
    }
    setBuscando(false);
  };

  const escribir = (valor) => {
    setTexto(valor);
    const destino = leerCoordenadas(valor);
    if (destino) irA(destino);
    setAviso(valor.trim() && !destino ? "Escribe latitud y longitud, por ejemplo: -38.7427, -72.6196" : "");
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Elegir punto en el mapa"
      className="fixed inset-0 z-50 bg-[#0d0c0a] text-white font-display"
    >
      <div className="absolute inset-0">
        <div ref={contenedor} className="w-full h-full" />
      </div>

      {/* Pin fijo: su punta marca el centro del mapa */}
      <svg
        viewBox="0 0 44 54"
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 w-12 -translate-x-1/2 -translate-y-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.7)]"
      >
        <path d="M22 53C22 53 4 33 4 21a18 18 0 0 1 36 0c0 12-18 32-18 32Z" fill="#e8b65a" stroke="#f6cf86" strokeWidth="1.5" />
        <circle cx="22" cy="21" r="7" fill="#15130f" />
      </svg>

      <div className="absolute inset-x-0 top-0 bg-gradient-to-b from-[#0d0c0a] via-[#0d0c0a]/85 to-transparent pb-8">
        <div className="max-w-md mx-auto px-5 pt-6">
          <header className="grid grid-cols-[40px_1fr_40px] items-center">
            <button
              type="button"
              autoFocus
              onClick={onCerrar}
              aria-label="Volver sin cambiar el punto"
              className="-ml-2 p-2 rounded-full text-zinc-200 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
            >
              <IconoChevron dir="left" className="w-6 h-6" />
            </button>
            <h2 className="text-center text-xl font-medium">Elegir punto</h2>
          </header>
          <p className="mt-2 text-center text-sm text-zinc-300">Mueve el mapa hasta dejar el pin sobre la cancha.</p>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 bg-[#100f0c]/95 backdrop-blur border-t border-white/5">
        <div className="max-w-md mx-auto px-5 pt-4 pb-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-zinc-400 tabular-nums">
              {actual[1].toFixed(5)}, {actual[0].toFixed(5)}
            </p>
            <button
              type="button"
              onClick={irAMiUbicacion}
              disabled={buscando}
              className="flex items-center gap-2 text-[15px] text-[#e8b65a] rounded focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
            >
              <IconoMira className="w-5 h-5" />
              {buscando ? "Buscando…" : "Mi ubicación"}
            </button>
          </div>
          <input
            type="text"
            value={texto}
            onChange={(e) => escribir(e.target.value)}
            aria-label="Coordenadas"
            placeholder="O pega las coordenadas de Google Maps"
            className="w-full rounded-xl border border-white/10 bg-[#1a1815] px-3 py-2.5 text-[15px] text-white placeholder:text-zinc-400 outline-none focus:border-[#e8b65a]/60"
          />
          {aviso && <p role="alert" className="text-sm text-[#f6cf86]">{aviso}</p>}
          <button
            type="button"
            onClick={() => onElegir(actual)}
            className="w-full rounded-2xl bg-gradient-to-b from-[#f6cf86] to-[#d99a3e] py-3.5 font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b65a]"
          >
            Usar este punto
          </button>
          <Creditos className="text-center" />
        </div>
      </div>
    </div>,
    document.body
  );
}
