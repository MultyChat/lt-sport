// Nivel que cada persona declara por deporte (profiles.niveles, migración 007).
import { DEPORTES, tipoDeporte } from "./deportes";

export const NIVELES = [
  { id: "principiante", nombre: "Principiante" },
  { id: "intermedio", nombre: "Intermedio" },
  { id: "avanzado", nombre: "Avanzado" },
];
export const DEPORTES_CON_NIVEL = DEPORTES.filter((d) => d.id !== "todos");

const suNivel = (perfil, deporte) => perfil?.niveles?.[tipoDeporte(deporte)];

// ¿El partido calza con el nivel de la persona? Sí, si al menos la mitad de los inscritos que
// indicaron su nivel en ese deporte tienen el mismo. Sin nadie que lo indique no se sabe.
export const esDeMiNivel = (perfil, partido) => {
  const mio = suNivel(perfil, partido.sport);
  if (!mio) return false;
  const otros = (partido.match_participants ?? []).map((p) => suNivel(p.profiles, partido.sport)).filter(Boolean);
  return otros.length > 0 && otros.filter((n) => n === mio).length * 2 >= otros.length;
};

// Nombre del nivel para el deporte de un partido, o "" si no lo indicó.
export const nivelEn = (perfil, deporte) =>
  NIVELES.find((n) => n.id === suNivel(perfil, deporte))?.nombre ?? "";
