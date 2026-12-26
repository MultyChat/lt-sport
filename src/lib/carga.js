// Carga de datos de una pantalla. Al volver a una ya vista se muestra lo último
// que se cargó mientras se actualiza, sin pasar otra vez por "Cargando…".
import { useCallback, useEffect, useState } from "react";
import { mostrarMensaje } from "./mensajes";

const guardado = new Map();
export const olvidarCargas = () => guardado.clear();

// "clave" identifica los datos (null = nada que cargar) y "cargar" los devuelve o lanza
// un Error con un mensaje para mostrar. Si "momento" cambia, se actualizan.
export const useCarga = (clave, cargar, momento = "") => {
  const [estado, setEstado] = useState({ clave, error: "" });

  const recargar = useCallback(async () => {
    if (clave == null) return;
    try {
      guardado.set(clave, await cargar());
      setEstado({ clave, error: "" });
    } catch (e) {
      if (guardado.has(clave)) mostrarMensaje(e.message, "error");
      setEstado({ clave, error: e.message });
    }
    // "cargar" cambia en cada render, pero para una misma clave hace siempre lo mismo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    recargar();
  }, [recargar, momento]);

  // Al recuperar internet se actualiza solo, sin tener que tocar "Reintentar".
  useEffect(() => {
    window.addEventListener("online", recargar);
    return () => window.removeEventListener("online", recargar);
  }, [recargar]);

  const datos = guardado.get(clave);
  const error = estado.clave === clave ? estado.error : "";
  return { datos, error, cargando: datos === undefined && !error, recargar };
};
