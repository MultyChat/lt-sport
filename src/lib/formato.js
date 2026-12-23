// Formatos chilenos.

const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

// 15000 -> "$15.000"
export const formatoCLP = (monto) => clp.format(Math.round(Number(monto) || 0));

// 15000 -> "15.000" (sin el signo, para mostrar dentro de un campo)
export const miles = (monto) =>
  monto === "" || monto == null ? "" : Number(monto).toLocaleString("es-CL");

// "Matías Rojas" -> "MR"
export const iniciales = (nombre) =>
  (nombre || "J").trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
