// Lo que comparten el mapa principal y el selector de punto.
import * as maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import rutaWorker from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";

// El "worker" dibuja el mapa en segundo plano. Por defecto MapLibre lo busca junto a su
// propio archivo, pero al compilar para publicar esa ruta no existe y el mapa queda en negro.
maplibregl.setWorkerUrl(rutaWorker);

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

export function crearMapa(contenedor, centro, zoom) {
  const map = new maplibregl.Map({
    container: contenedor,
    style: ESTILO_MAPA,
    center: centro,
    zoom,
    attributionControl: false, // lo muestra Creditos.jsx
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  map.on("load", () => teñirMapa(map));
  return map;
}

export const crearMarcador = (opciones, punto) =>
  new maplibregl.Marker(opciones).setLngLat(punto);
