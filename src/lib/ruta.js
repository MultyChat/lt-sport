// Navegación con el historial del navegador: cada pantalla tiene su dirección
// y el botón "atrás" del teléfono vuelve a la anterior.
import { useEffect, useSyncExternalStore } from "react";

const oyentes = new Set();
// "indice" es la posición dentro de la app: en 0 no hay pantalla anterior nuestra.
let indice = window.history.state?.indice ?? 0;
let guardia = null; // se llama en vez de retroceder, ver useAntesDeSalir
let devolviendo = false;
const leer = (retrocede = false) => ({
  ruta: window.location.pathname,
  datos: window.history.state?.datos ?? null,
  retrocede,
});
let actual = leer();

const actualizar = (retrocede) => {
  actual = leer(retrocede);
  oyentes.forEach((avisar) => avisar());
};

if (window.history.state?.indice == null) {
  window.history.replaceState({ ...window.history.state, indice }, "");
}

window.addEventListener("popstate", (e) => {
  if (devolviendo) {
    devolviendo = false;
    return;
  }
  const nuevo = e.state?.indice ?? indice;
  if (guardia && nuevo !== indice) {
    // El navegador ya se movió: se vuelve al lugar y se pregunta antes de salir.
    devolviendo = true;
    window.history.go(indice - nuevo);
    guardia();
    return;
  }
  indice = nuevo;
  actualizar(true);
});

// "datos" acompaña a la pantalla (ej: el lugar elegido en el mapa) y sobrevive al recargar.
export const ir = (ruta, { reemplazar = false, datos = null } = {}) => {
  guardia = null;
  if (ruta === window.location.pathname && !reemplazar) {
    window.scrollTo(0, 0);
    return;
  }
  if (!reemplazar) indice += 1;
  window.history[reemplazar ? "replaceState" : "pushState"]({ indice, datos }, "", ruta);
  actualizar(false);
};

// Vuelve a la pantalla anterior. Si se entró directo por un enlace, va a "alternativa".
export const volver = (alternativa = "/") => {
  guardia = null;
  if (indice > 0) window.history.back();
  else ir(alternativa, { reemplazar: true });
};

const suscribir = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};

export const useRuta = () => useSyncExternalStore(suscribir, () => actual);

// Mientras "activo", el botón atrás llama a "preguntar" en vez de salir.
export const useAntesDeSalir = (activo, preguntar) => {
  useEffect(() => {
    if (!activo) return;
    const alCerrar = (e) => e.preventDefault();
    guardia = preguntar;
    window.addEventListener("beforeunload", alCerrar);
    return () => {
      guardia = null;
      window.removeEventListener("beforeunload", alCerrar);
    };
  }, [activo, preguntar]);
};

// comparar("/partido/:id", "/partido/7") -> { id: "7" }, o null si no calza.
export const comparar = (patron, ruta) => {
  const a = patron.split("/");
  const b = ruta.replace(/(.)\/$/, "$1").split("/");
  if (a.length !== b.length) return null;
  const valores = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) valores[a[i].slice(1)] = b[i];
    else if (a[i] !== b[i]) return null;
  }
  return valores;
};
