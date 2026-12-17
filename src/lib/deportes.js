// Utilidades de deportes y fechas compartidas por el Home y el Mapa.
import fotoFutbol from "../assets/deportes/futbol.jpeg";
import fotoBasquet from "../assets/deportes/basquet.jpeg";

// Filtros de deporte. "match" revisa el texto libre que guarda cada partido
// (ej: "Fútbol 7", "Basketball"), sin importar mayúsculas ni tildes.
export const DEPORTES = [
  { id: "todos", label: "Todos", match: () => true },
  { id: "futbol", label: "Fútbol", match: (s) => s.includes("futbol") },
  { id: "basquet", label: "Básquet", match: (s) => s.includes("basquet") || s.includes("basket") },
  { id: "voley", label: "Vóley", match: (s) => s.includes("voley") || s.includes("volley") },
  { id: "padel", label: "Pádel", match: (s) => s.includes("padel") },
  { id: "tenis", label: "Tenis", match: (s) => s.includes("tenis") },
];

// Imagen y emoji de cada deporte. Si no hay foto, se usa un degradado.
export const ESTILO_DEPORTE = {
  futbol: { nombre: "Fútbol", emoji: "⚽", foto: fotoFutbol },
  basquet: { nombre: "Básquet", emoji: "🏀", foto: fotoBasquet },
  voley: { nombre: "Vóley", emoji: "🏐", fondo: "from-sky-900 via-slate-900 to-zinc-950" },
  padel: { nombre: "Pádel", emoji: "🎾", fondo: "from-blue-900 via-indigo-950 to-zinc-950" },
  tenis: { nombre: "Tenis", emoji: "🎾", fondo: "from-lime-900 via-green-950 to-zinc-950" },
  otro: { nombre: "Deporte", emoji: "🏅", fondo: "from-amber-900 via-stone-900 to-zinc-950" },
};

export const normalizar = (texto = "") =>
  texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

export const tipoDeporte = (sport) => {
  const s = normalizar(sport);
  const encontrado = DEPORTES.find((d) => d.id !== "todos" && d.match(s));
  return encontrado?.id || "otro";
};

export const cumpleFiltro = (filtroId, sport) =>
  DEPORTES.find((d) => d.id === filtroId).match(normalizar(sport));

// Fecha local en formato YYYY-MM-DD (sin pasar por UTC, para que en Chile
// no se corra al día siguiente en la noche).
export const fechaLocal = (d) => {
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${mm}-${dd}`;
};

export const etiquetaDia = (fecha) => {
  if (!fecha) return "";
  const hoy = new Date();
  const manana = new Date();
  manana.setDate(hoy.getDate() + 1);
  if (fecha === fechaLocal(hoy)) return "Hoy";
  if (fecha === fechaLocal(manana)) return "Mañana";
  const [y, m, d] = fecha.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("es-CL", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
};
