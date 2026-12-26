import { expect, it } from "vitest";
import { enRenglones } from "../src/lib/imagenPartido";
import { esDeMiNivel } from "../src/lib/niveles";

const yo = { niveles: { futbol: "intermedio" } };
const partido = (...niveles) => ({
  sport: "Fútbol 7",
  match_participants: niveles.map((futbol) => ({ profiles: { niveles: futbol ? { futbol } : {} } })),
});

it("un partido es de mi nivel si al menos la mitad de quienes lo indicaron juega como yo", () => {
  expect(esDeMiNivel(yo, partido("intermedio", "avanzado", null))).toBe(true);
  expect(esDeMiNivel(yo, partido("intermedio", "avanzado", "avanzado"))).toBe(false);
  expect(esDeMiNivel(yo, partido(null, null))).toBe(false);
  expect(esDeMiNivel(yo, { ...partido("intermedio"), sport: "Tenis" })).toBe(false);
  expect(esDeMiNivel(null, partido("intermedio"))).toBe(false);
});

it("los textos largos de la imagen se cortan sin salirse", () => {
  const cabe = (t) => t.length <= 10;
  expect(enRenglones("Cancha El Alto", cabe, 2)).toEqual(["Cancha El", "Alto"]);
  expect(enRenglones("Cancha El Alto de Temuco", cabe, 2)).toEqual(["Cancha El", "Alto de…"]);
  expect(enRenglones("Supercalifragilistico", cabe, 1)).toEqual(["Supercali…"]);
  expect(enRenglones("", cabe, 1)).toEqual([""]);
});
