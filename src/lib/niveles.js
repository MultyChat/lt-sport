// Nivel que cada persona declara por deporte (profiles.niveles, migración 007).
import { DEPORTES, tipoDeporte } from "./deportes";

export const NIVELES = [
  { id: "principiante", nombre: "Principiante" },
  { id: "intermedio", nombre: "Intermedio" },
  { id: "avanzado", nombre: "Avanzado" },
];
export const DEPORTES_CON_NIVEL = DEPORTES.filter((d) => d.id !== "todos");

// Nombre del nivel para el deporte de un partido, o "" si no lo indicó.
export const nivelEn = (perfil, deporte) =>
  NIVELES.find((n) => n.id === perfil?.niveles?.[tipoDeporte(deporte)])?.nombre ?? "";
