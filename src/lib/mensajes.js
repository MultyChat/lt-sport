// Mensajes breves que aparecen sobre la pantalla (los dibuja components/Mensajes.jsx).
import { useSyncExternalStore } from "react";

let lista = [];
let siguiente = 1;
const oyentes = new Set();

const cambiar = (nueva) => {
  lista = nueva;
  oyentes.forEach((avisar) => avisar());
};

export const cerrarMensaje = (id) => cambiar(lista.filter((m) => m.id !== id));

// tipo: "ok" | "error"
export const mostrarMensaje = (texto, tipo = "ok") => {
  const id = siguiente++;
  // El mismo texto no se repite, y quedan a lo más tres a la vista.
  cambiar([...lista.filter((m) => m.texto !== texto), { id, texto, tipo }].slice(-3));
  setTimeout(() => cerrarMensaje(id), tipo === "error" ? 8000 : 4000);
};

const suscribir = (avisar) => {
  oyentes.add(avisar);
  return () => oyentes.delete(avisar);
};

export const useMensajes = () => useSyncExternalStore(suscribir, () => lista);
