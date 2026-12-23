import { useEffect, useRef } from "react";
import { ESTILO_DEPORTE, tipoDeporte } from "../../lib/deportes";
import { crearMapa, crearMarcador } from "./base";

// Pin de un lugar: dorado si tiene partidos, oscuro si es solo la cancha.
// MapLibre mueve el contenedor con "transform", por eso el botón va adentro:
// así podemos agrandarlo sin romper su posición.
function crearPin(lugar, activo, alClick) {
  const deporte = lugar.partidos[0]?.sport ?? lugar.deportes[0];
  const emoji = deporte ? ESTILO_DEPORTE[tipoDeporte(deporte)].emoji : "🏟️";
  const n = lugar.partidos.length;

  const contenedor = document.createElement("div");
  const el = document.createElement("button");
  contenedor.appendChild(el);
  el.type = "button";
  el.className = `pin-partido${activo ? " pin-activo" : ""}`;
  // textContent / setAttribute: los nombres los escriben usuarios, no van como HTML.
  el.setAttribute("aria-label", n ? `${lugar.nombre}, ${n} ${n === 1 ? "partido" : "partidos"}` : lugar.nombre);
  el.innerHTML = `
    <svg viewBox="0 0 44 54" aria-hidden="true">
      <path d="M22 52C22 52 4 33 4 21a18 18 0 0 1 36 0c0 12-18 31-18 31Z"
            fill="${n ? "#e8b65a" : "#2a2316"}" stroke="${n ? "#f6cf86" : "#e8b65a"}" stroke-width="1.5"/>
      <circle cx="22" cy="21" r="13" fill="#15130f"/>
    </svg>
    <span class="pin-emoji">${emoji}</span>
    ${n ? `<span class="pin-cantidad">${n}</span>` : ""}`;
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    alClick();
  });
  return contenedor;
}

// Punto azul con la ubicación real de la persona.
function crearYo() {
  const el = document.createElement("div");
  el.className = "pin-yo";
  el.setAttribute("aria-label", "Tu ubicación");
  return el;
}

// Zona tapada por los botones de arriba y la barra (o la tarjeta) de abajo:
// el mapa centra en lo que queda libre.
const MARGEN = { top: 190, bottom: 110, left: 0, right: 0 };
const MARGEN_TARJETA = { ...MARGEN, bottom: 330 };

// vista = { centro, zoom }: cada vez que cambia, el mapa vuela hasta ahí.
export default function MapaLibre({ vista, lugares, yo, seleccionadoId, enfocado, onSeleccionar }) {
  const contenedor = useRef(null);
  const mapa = useRef(null);
  const pines = useRef([]);
  // Guardamos la función en una referencia para no recrear los pines por ella.
  const alSeleccionar = useRef(onSeleccionar);
  useEffect(() => {
    alSeleccionar.current = onSeleccionar;
  }, [onSeleccionar]);

  // 1) Crear el mapa una sola vez.
  useEffect(() => {
    const map = crearMapa(contenedor.current, vista.centro, vista.zoom);
    mapa.current = map;
    map.on("click", () => alSeleccionar.current(null)); // tocar fuera cierra la tarjeta
    return () => map.remove();
    // Solo al montar: los cambios de vista se manejan en el efecto 2.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Volar a la ciudad elegida o a la ubicación de la persona.
  useEffect(() => {
    mapa.current?.flyTo({ center: vista.centro, zoom: vista.zoom, padding: MARGEN, duration: 1200 });
  }, [vista]);

  // 3) Punto azul, solo cuando la persona compartió su ubicación.
  useEffect(() => {
    if (!yo || !mapa.current) return;
    const marcador = crearMarcador({ element: crearYo() }, yo).addTo(mapa.current);
    return () => marcador.remove();
  }, [yo]);

  // 4) Pines de los lugares.
  useEffect(() => {
    const map = mapa.current;
    if (!map) return;
    pines.current.forEach((m) => m.remove());
    pines.current = lugares.map((l) =>
      crearMarcador(
        {
          element: crearPin(l, l.id === seleccionadoId, () => alSeleccionar.current(l.id)),
          anchor: "bottom",
        },
        l.punto
      ).addTo(map)
    );
  }, [lugares, seleccionadoId]);

  // 5) Si el lugar elegido o buscado quedó fuera de la parte visible, acercarse a él.
  const [lng, lat] = enfocado?.punto ?? [];
  const conTarjeta = Boolean(seleccionadoId);
  useEffect(() => {
    const map = mapa.current;
    if (!map || lng == null || map.isMoving()) return;
    const margen = conTarjeta ? MARGEN_TARJETA : MARGEN;
    const { x, y } = map.project([lng, lat]);
    const { clientWidth: ancho, clientHeight: alto } = map.getContainer();
    const seVe = x > 24 && x < ancho - 24 && y > margen.top + 54 && y < alto - margen.bottom;
    if (!seVe) map.easeTo({ center: [lng, lat], padding: margen, duration: 700 });
  }, [lng, lat, conTarjeta]);

  // El CSS de MapLibre le pone "position: relative" al contenedor del mapa,
  // así que lo envolvemos en un div que ocupa toda la pantalla.
  return (
    <div className="absolute inset-0">
      <div ref={contenedor} className="w-full h-full" />
    </div>
  );
}
