// Centro de cada ciudad en formato [longitud, latitud]. Fuente: OpenStreetMap.
import { normalizar } from "../lib/deportes";
import { distanciaMetros } from "../lib/geo";

const CENTROS = {
  Santiago: [-70.6511, -33.4377],
  "Puente Alto": [-70.5755, -33.6095],
  Maipú: [-70.7562, -33.5094],
  "La Florida": [-70.6006, -33.5204],
  "Las Condes": [-70.5671, -33.4085],
  Ñuñoa: [-70.5936, -33.4543],
  Providencia: [-70.6113, -33.4292],
  Pudahuel: [-70.8634, -33.4193],
  Quilicura: [-70.7119, -33.36],
  "San Bernardo": [-70.7046, -33.5923],
  Temuco: [-72.5984, -38.7397],
  "Padre Las Casas": [-72.5956, -38.7674],
  Villarrica: [-72.2274, -39.2781],
  Pucón: [-71.9778, -39.2731],
  Angol: [-72.7086, -37.7988],
  Victoria: [-72.3317, -38.2339],
  Lautaro: [-72.4351, -38.5343],
  "Nueva Imperial": [-72.952, -38.7453],
  Valdivia: [-73.246, -39.8141],
  "La Unión": [-73.3034, -40.1706],
  "Río Bueno": [-72.9568, -40.3337],
  Paillaco: [-72.8727, -40.0707],
  Panguipulli: [-72.3334, -39.642],
  Lanco: [-72.7754, -39.4522],
  Máfil: [-72.9521, -39.666],
  "Los Lagos": [-72.813, -39.8634],
  "Puerto Montt": [-72.9396, -41.4718],
  "Puerto Varas": [-72.9829, -41.3178],
  Osorno: [-73.1358, -40.5737],
  Castro: [-73.7643, -42.4824],
  Ancud: [-73.8287, -41.8682],
  Quellón: [-73.616, -43.117],
  Calbuco: [-73.1275, -41.7712],
  Frutillar: [-73.0605, -41.1258],
  Llanquihue: [-73.0047, -41.2576],
  Chonchi: [-73.7724, -42.624],
  Coyhaique: [-72.0685, -45.5712],
  "Puerto Aysén": [-72.6977, -45.4068],
  "Chile Chico": [-71.7246, -46.5397],
  Cochrane: [-72.5732, -47.2542],
  "Puerto Cisnes": [-72.6826, -44.7278],
};

export const centroDe = (ciudad) => CENTROS[ciudad] ?? CENTROS.Temuco;

// Por ahora el mapa muestra solo estas dos ciudades.
export const CIUDADES_MAPA = ["Temuco", "Quellón"];
export const ZOOM_CIUDAD = 13.2;

// Hasta esta distancia del centro, un lugar pertenece al mapa de esa ciudad.
export const RADIO_CIUDAD_M = 15000;

export const ciudadDelMapa = (ciudad) =>
  CIUDADES_MAPA.find((c) => normalizar(c) === normalizar(ciudad || ""));

// Ciudad de la lista más cercana a un punto, o null si no hay ninguna a menos de 60 km.
export const ciudadCercana = (punto) => {
  const [nombre, metros] = Object.entries(CENTROS)
    .map(([ciudad, centro]) => [ciudad, distanciaMetros(centro, punto)])
    .reduce((a, b) => (b[1] < a[1] ? b : a));
  return metros <= 60000 ? nombre : null;
};
