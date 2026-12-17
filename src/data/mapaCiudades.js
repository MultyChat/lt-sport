// Ciudades disponibles en el mapa y partidos de ejemplo.
// Coordenadas en formato [longitud, latitud], como las pide MapLibre.
import { fechaLocal, normalizar } from "../lib/deportes";

export const CIUDADES_MAPA = {
  Temuco: { centro: [-72.5984, -38.7397], zoom: 13.8 },
  Quellón: { centro: [-73.616, -43.117], zoom: 13.9 },
};

export const NOMBRES_CIUDADES_MAPA = Object.keys(CIUDADES_MAPA);

// Radio de "tu zona" en metros (el círculo dorado alrededor del punto azul).
export const RADIO_ZONA_M = 600;

const hoy = () => fechaLocal(new Date());
const manana = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return fechaLocal(d);
};

// Partidos de ejemplo para que el mapa no se vea vacío mientras los partidos
// reales no tengan coordenadas. "ejemplo: true" los marca en la tarjeta.
export const partidosEjemplo = () => [
  { id: "ej-tem-1", ejemplo: true, sport: "Fútbol", city: "Temuco", location_text: "Parque Central", match_date: hoy(), start_time: "19:00", max_players: 10, inscritos: 6, coords: [-72.6042, -38.7352] },
  { id: "ej-tem-2", ejemplo: true, sport: "Básquet", city: "Temuco", location_text: "Cancha Oeste", match_date: manana(), start_time: "18:30", max_players: 10, inscritos: 4, coords: [-72.6085, -38.7438] },
  { id: "ej-tem-3", ejemplo: true, sport: "Vóley", city: "Temuco", location_text: "Gimnasio del barrio", match_date: manana(), start_time: "20:00", max_players: 12, inscritos: 9, coords: [-72.5891, -38.7372] },
  { id: "ej-tem-4", ejemplo: true, sport: "Básquet", city: "Temuco", location_text: "Multicancha Norte", match_date: hoy(), start_time: "21:00", max_players: 10, inscritos: 8, coords: [-72.5938, -38.7316] },
  { id: "ej-que-1", ejemplo: true, sport: "Fútbol", city: "Quellón", location_text: "Cancha de la costanera", match_date: hoy(), start_time: "18:00", max_players: 14, inscritos: 10, coords: [-73.6112, -43.1188] },
  { id: "ej-que-2", ejemplo: true, sport: "Básquet", city: "Quellón", location_text: "Multicancha centro", match_date: manana(), start_time: "19:30", max_players: 10, inscritos: 5, coords: [-73.6205, -43.1152] },
  { id: "ej-que-3", ejemplo: true, sport: "Fútbol", city: "Quellón", location_text: "Cancha del cerro", match_date: manana(), start_time: "17:00", max_players: 10, inscritos: 3, coords: [-73.6235, -43.1197] },
];

// Los partidos reales todavía no guardan latitud/longitud, así que los
// ubicamos cerca del centro de su ciudad con un desplazamiento fijo calculado
// desde su id (siempre cae en el mismo lugar). Es una posición aproximada.
const desplazamiento = (id) => {
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const angulo = (h % 360) * (Math.PI / 180);
  const distancia = 0.002 + ((h >> 9) % 40) / 10000; // ~200 a 650 m
  return [Math.cos(angulo) * distancia * 1.3, Math.sin(angulo) * distancia];
};

export const ciudadDelMapa = (ciudad) =>
  NOMBRES_CIUDADES_MAPA.find((c) => normalizar(c) === normalizar(ciudad || ""));

export const ubicarPartidoReal = (partido) => {
  const ciudad = ciudadDelMapa(partido.city);
  if (!ciudad) return null;
  const [lng, lat] = CIUDADES_MAPA[ciudad].centro;
  const [dx, dy] = desplazamiento(partido.id);
  return {
    ...partido,
    city: ciudad,
    inscritos: partido.match_participants?.length ?? 0,
    coords: [lng + dx, lat + dy],
    aproximado: true,
  };
};

// Distancia en metros entre dos puntos [lng, lat] (fórmula de Haversine).
export const distanciaMetros = ([lng1, lat1], [lng2, lat2]) => {
  const R = 6371000;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

// Minutos caminando a 5 km/h.
export const minutosCaminando = (metros) => Math.max(1, Math.round(metros / 83));

// Polígono circular (GeoJSON) para dibujar "tu zona".
export const circuloGeoJSON = ([lng, lat], radioM, pasos = 64) => {
  const puntos = [];
  const dLat = radioM / 111320;
  const dLng = radioM / (111320 * Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= pasos; i++) {
    const t = (i / pasos) * 2 * Math.PI;
    puntos.push([lng + dLng * Math.cos(t), lat + dLat * Math.sin(t)]);
  }
  return {
    type: "Feature",
    geometry: { type: "Polygon", coordinates: [puntos] },
    properties: {},
  };
};
