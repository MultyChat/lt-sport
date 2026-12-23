// Une en una sola lista lo que se dibuja en el mapa: canchas conocidas,
// recintos registrados en la app y partidos con punto marcado.
import { CANCHAS } from "./canchas";
import { distanciaMetros, puntoDe } from "../lib/geo";

// A menos de esta distancia, dos puntos se consideran el mismo lugar.
const MISMO_LUGAR_M = 80;

const masCercano = (lugares, punto) => {
  let mejor = null;
  let menor = MISMO_LUGAR_M;
  for (const l of lugares) {
    const metros = distanciaMetros(l.punto, punto);
    if (metros <= menor) {
      mejor = l;
      menor = metros;
    }
  }
  return mejor;
};

const deportesDe = (recinto) => [
  ...new Set((recinto.courts ?? []).filter((c) => c.is_active).map((c) => c.sport).filter(Boolean)),
];

export const armarLugares = (recintos, partidos) => {
  const lugares = CANCHAS.map((c) => ({ ...c, recinto: null, partidos: [] }));

  for (const r of recintos) {
    const punto = puntoDe(r);
    if (!punto) continue;
    const deportes = deportesDe(r);
    const conocida = masCercano(lugares.filter((l) => !l.recinto), punto);
    if (conocida) {
      // La cancha conocida ya está en la app: manda lo que registró su dueño.
      conocida.recinto = r;
      conocida.nombre = r.name;
      conocida.direccion = r.address || conocida.direccion;
      if (deportes.length) conocida.deportes = deportes;
    } else {
      lugares.push({ id: r.id, nombre: r.name, ciudad: r.city, direccion: r.address || "", deportes, punto, recinto: r, partidos: [] });
    }
  }

  for (const p of partidos) {
    const punto = puntoDe(p);
    if (!punto) continue;
    const lugar = masCercano(lugares, punto);
    if (lugar) lugar.partidos.push(p);
    else lugares.push({ id: p.id, nombre: p.location_text || p.city, ciudad: p.city, direccion: "", deportes: [], punto, recinto: null, partidos: [p] });
  }

  return lugares;
};

// Para la lista de "Buscar cancha": lo mismo que el mapa, más los recintos que
// todavía no marcan su punto (en el mapa no se pueden dibujar).
export const listarLugares = (recintos) => [
  ...armarLugares(recintos, []),
  ...recintos
    .filter((r) => !puntoDe(r))
    .map((r) => ({ id: r.id, nombre: r.name, ciudad: r.city, direccion: r.address || "", deportes: deportesDe(r), punto: null, recinto: r, partidos: [] })),
];
