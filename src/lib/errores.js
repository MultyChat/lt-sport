// P0001 es el mensaje que escriben nuestras funciones de la base: se muestra tal cual.
// Los demás vienen en inglés y se reemplazan por "alternativa".
export const mensajeDe = (error, alternativa) => (error.code === "P0001" ? error.message : alternativa);
