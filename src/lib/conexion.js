import { useSyncExternalStore } from "react";

const suscribir = (avisar) => {
  window.addEventListener("online", avisar);
  window.addEventListener("offline", avisar);
  return () => {
    window.removeEventListener("online", avisar);
    window.removeEventListener("offline", avisar);
  };
};

export const useConexion = () => useSyncExternalStore(suscribir, () => navigator.onLine);
