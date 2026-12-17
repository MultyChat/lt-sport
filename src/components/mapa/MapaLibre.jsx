import { useEffect, useRef } from "react";
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { ESTILO_DEPORTE, tipoDeporte } from "../../lib/deportes";
import { RADIO_ZONA_M, circuloGeoJSON } from "../../data/mapaCiudades";

// Estilo oscuro gratuito de CARTO, con datos de OpenStreetMap.
const ESTILO_MAPA = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

// Le damos al mapa oscuro un tono cálido, a juego con el dorado de la app.
function teñirMapa(map) {
  const pintar = (capa, prop, valor) => {
    if (map.getLayer(capa)) {
      try {
        map.setPaintProperty(capa, prop, valor);
      } catch {
        /* algunas capas no aceptan la propiedad: se ignora */
      }
    }
  };

  pintar("background", "background-color", "#0d0c0a");
  pintar("water", "fill-color", "#0b1216");
  ["landcover", "park_national_park", "park_nature_reserve"].forEach((c) =>
    pintar(c, "fill-color", "#12201a")
  );
  ["building", "building-top"].forEach((c) => pintar(c, "fill-color", "#17150f"));

  for (const capa of map.getStyle().layers) {
    const id = capa.id;
    if (capa.type === "line" && /(road|bridge|tunnel)_.*_fill/.test(id)) {
      const principal = /(pri|trunk|mot|sec)/.test(id);
      pintar(id, "line-color", principal ? "#4a3d27" : "#2c271e");
    }
    if (capa.type === "line" && /_case/.test(id)) {
      pintar(id, "line-color", "#0d0c0a");
    }
    if (capa.type === "symbol") {
      pintar(id, "text-color", "#8c8270");
      pintar(id, "text-halo-color", "#0d0c0a");
    }
  }
}

// Crea el elemento HTML de un pin dorado con el emoji del deporte.
// MapLibre mueve el contenedor con "transform", por eso el botón va adentro:
// así podemos agrandarlo sin romper su posición.
function crearPin(partido, activo, alClick) {
  const estilo = ESTILO_DEPORTE[tipoDeporte(partido.sport)];
  const contenedor = document.createElement("div");
  const el = document.createElement("button");
  contenedor.appendChild(el);
  el.addEventListener("click", (e) => {
    e.stopPropagation();
    alClick();
  });
  el.type = "button";
  el.className = `pin-partido${activo ? " pin-activo" : ""}`;
  el.setAttribute(
    "aria-label",
    `${estilo.nombre} en ${partido.location_text || partido.city}`
  );
  el.innerHTML = `
    <svg viewBox="0 0 44 54" aria-hidden="true">
      <path d="M22 52C22 52 4 33 4 21a18 18 0 0 1 36 0c0 12-18 31-18 31Z"
            fill="#e8b65a" stroke="#f6cf86" stroke-width="1.5"/>
      <circle cx="22" cy="21" r="13" fill="#15130f"/>
    </svg>
    <span class="pin-emoji">${estilo.emoji}</span>`;
  return contenedor;
}

// Punto azul de "tu ubicación".
function crearYo() {
  const el = document.createElement("div");
  el.className = "pin-yo";
  el.setAttribute("aria-label", "Tu zona");
  return el;
}

export default function MapaLibre({ centro, zoom, partidos, seleccionadoId, onSeleccionar }) {
  const contenedor = useRef(null);
  const mapa = useRef(null);
  const yo = useRef(null);
  const pines = useRef([]);
  const listo = useRef(false);
  // Guardamos la función en una referencia para no recrear los pines por ella.
  const alSeleccionar = useRef(onSeleccionar);
  useEffect(() => {
    alSeleccionar.current = onSeleccionar;
  }, [onSeleccionar]);

  // 1) Crear el mapa una sola vez.
  useEffect(() => {
    const map = new maplibregl.Map({
      container: contenedor.current,
      style: ESTILO_MAPA,
      center: centro,
      zoom,
      attributionControl: { compact: true },
      dragRotate: false,
      pitchWithRotate: false,
    });
    map.touchZoomRotate.disableRotation();
    mapa.current = map;

    yo.current = new maplibregl.Marker({ element: crearYo() })
      .setLngLat(centro)
      .addTo(map);

    map.on("load", () => {
      teñirMapa(map);
      map.addSource("zona", { type: "geojson", data: circuloGeoJSON(centro, RADIO_ZONA_M) });
      map.addLayer({
        id: "zona-relleno",
        type: "fill",
        source: "zona",
        paint: { "fill-color": "#e8b65a", "fill-opacity": 0.12 },
      });
      map.addLayer({
        id: "zona-borde",
        type: "line",
        source: "zona",
        paint: { "line-color": "#e8b65a", "line-opacity": 0.55, "line-width": 1.5 },
      });
      listo.current = true;
    });

    return () => {
      listo.current = false;
      map.remove();
    };
    // Solo al montar: los cambios de ciudad se manejan en el efecto 2.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2) Al cambiar de ciudad: volar al nuevo centro y mover "tu zona".
  const [lng, lat] = centro;
  useEffect(() => {
    const map = mapa.current;
    if (!map) return;
    const punto = [lng, lat];
    map.flyTo({ center: punto, zoom, duration: 1200 });
    yo.current?.setLngLat(punto);
    const actualizarZona = () =>
      map.getSource("zona")?.setData(circuloGeoJSON(punto, RADIO_ZONA_M));
    if (listo.current) actualizarZona();
    else map.once("load", actualizarZona);
  }, [lng, lat, zoom]);

  // 3) Dibujar los pines de los partidos.
  useEffect(() => {
    const map = mapa.current;
    if (!map) return;
    pines.current.forEach((m) => m.remove());
    pines.current = partidos.map((p) => {
      const el = crearPin(p, p.id === seleccionadoId, () =>
        alSeleccionar.current(p.id)
      );
      return new maplibregl.Marker({ element: el, anchor: "bottom" })
        .setLngLat(p.coords)
        .addTo(map);
    });
  }, [partidos, seleccionadoId]);

  // El CSS de MapLibre le pone "position: relative" al contenedor del mapa,
  // así que lo envolvemos en un div que ocupa toda la pantalla.
  return (
    <div className="absolute inset-0">
      <div ref={contenedor} className="w-full h-full" />
    </div>
  );
}
