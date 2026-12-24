// Reparto de jugadores en dos equipos, formaciones y colores.
// Un equipo es una lista de puestos: cada uno tiene un participante o null.
// El puesto 0 es el primero junto al arco propio.

export const NOMBRE_EQUIPO = { local: "Equipo A", visit: "Equipo B" };

// "id" es lo que se guarda en matches.team_setup (ver migración 005).
export const COLORES = [
  { id: "azul", nombre: "Azul", fondo: "#1d4ed8", texto: "#ffffff" },
  { id: "rojo", nombre: "Rojo", fondo: "#c81e1e", texto: "#ffffff" },
  { id: "blanco", nombre: "Blanco", fondo: "#f4f4f5", texto: "#0b0a08" },
  { id: "negro", nombre: "Negro", fondo: "#18181b", texto: "#ffffff" },
  { id: "amarillo", nombre: "Amarillo", fondo: "#facc15", texto: "#0b0a08" },
  { id: "verde", nombre: "Verde", fondo: "#4ade80", texto: "#0b0a08" },
];
export const colorDe = (id) => COLORES.find((c) => c.id === id) ?? COLORES[0];

// Formaciones según cuántos juegan por lado, contadas desde el arco propio.
// Desde 7 por lado, el primer 1 es quien ataja.
const FORMACIONES = {
  1: ["1"],
  2: ["2", "1-1"],
  3: ["2-1", "1-2", "1-1-1"],
  4: ["2-2", "1-2-1", "3-1"],
  5: ["3-2", "2-3", "2-1-2"],
  6: ["3-2-1", "2-2-2", "2-3-1"],
  7: ["1-3-2-1", "1-2-3-1", "1-3-1-2"],
  8: ["1-3-3-1", "1-4-2-1", "1-3-2-2"],
  9: ["1-3-3-2", "1-4-3-1", "1-3-4-1"],
  10: ["1-4-3-2", "1-3-4-2", "1-4-4-1"],
  11: ["1-4-4-2", "1-4-3-3", "1-3-5-2"],
  12: ["1-4-4-3", "1-4-5-2", "1-5-4-2"],
  13: ["1-4-4-4", "1-5-4-3", "1-4-5-3"],
  14: ["1-5-4-4", "1-4-5-4", "1-5-5-3"],
  15: ["1-5-5-4", "1-5-4-5", "1-4-5-5"],
};
export const porLado = (partido) => Math.min(15, Math.max(1, Math.ceil(partido.max_players / 2)));
export const formacionesDe = (cantidad) => FORMACIONES[cantidad];

// Color y formación de cada equipo; lo que falte o no calce con el cupo va por defecto.
export const ajustesDe = (partido) => {
  const opciones = formacionesDe(porLado(partido));
  const { local, visit } = partido.team_setup ?? {};
  const formacion = (equipo, base) => (opciones.includes(equipo?.formacion) ? equipo.formacion : base);
  return {
    local: { color: local?.color ?? "azul", formacion: formacion(local, opciones[0]) },
    // En 5 contra 5 el equipo B va al revés, para que ambos se vean 3-2 de arriba a abajo.
    visit: { color: visit?.color ?? "rojo", formacion: formacion(visit, opciones.includes("2-3") ? "2-3" : opciones[0]) },
  };
};

// Número que parece al azar pero siempre es el mismo para un id: así todos
// ven los mismos equipos aunque nadie los haya armado.
const sorteo = (id) => [...String(id)].reduce((n, c) => Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);

const contar = (equipo) => equipo.filter(Boolean).length;

export const repartir = (participantes, cantidad) => {
  const equipos = { local: Array(cantidad).fill(null), visit: Array(cantidad).fill(null) };
  const sinPuesto = [];

  // Primero quienes ya tienen un puesto guardado.
  for (const p of participantes) {
    if (equipos[p.team] && p.slot != null && p.slot < cantidad && !equipos[p.team][p.slot]) {
      equipos[p.team][p.slot] = p;
    } else sinPuesto.push(p);
  }

  // Después el resto: en su equipo si tiene, o en el que vaya con menos.
  const conEquipo = (p) => Boolean(equipos[p.team]);
  sinPuesto.sort((a, b) => conEquipo(b) - conEquipo(a) || sorteo(a.id) - sorteo(b.id));
  for (const p of sinPuesto) {
    const menor = contar(equipos.visit) < contar(equipos.local) ? "visit" : "local";
    const lado = [p.team, menor, "local", "visit"].find((e) => equipos[e]?.includes(null));
    if (lado) equipos[lado][equipos[lado].indexOf(null)] = p;
  }
  return equipos;
};

// Equipos nuevos, al azar.
export const mezclar = (equipos) => {
  const jugadores = [...equipos.local, ...equipos.visit].filter(Boolean);
  for (let i = jugadores.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [jugadores[i], jugadores[j]] = [jugadores[j], jugadores[i]];
  }
  const nuevos = { local: equipos.local.map(() => null), visit: equipos.visit.map(() => null) };
  jugadores.forEach((p, i) => {
    nuevos[i % 2 ? "visit" : "local"][Math.floor(i / 2)] = p;
  });
  return nuevos;
};

// Pasa jugadores del equipo más grande al otro hasta que queden parejos.
export const emparejar = (equipos) => {
  const nuevos = { local: [...equipos.local], visit: [...equipos.visit] };
  while (Math.abs(contar(nuevos.local) - contar(nuevos.visit)) > 1) {
    const [mayor, menor] =
      contar(nuevos.local) > contar(nuevos.visit) ? [nuevos.local, nuevos.visit] : [nuevos.visit, nuevos.local];
    const desde = mayor.findLastIndex(Boolean);
    menor[menor.indexOf(null)] = mayor[desde];
    mayor[desde] = null;
  }
  return nuevos;
};

// Intercambia dos puestos { equipo, puesto }, aunque uno esté libre.
export const intercambiar = (equipos, a, b) => {
  const nuevos = { local: [...equipos.local], visit: [...equipos.visit] };
  nuevos[a.equipo][a.puesto] = equipos[b.equipo][b.puesto];
  nuevos[b.equipo][b.puesto] = equipos[a.equipo][a.puesto];
  return nuevos;
};
