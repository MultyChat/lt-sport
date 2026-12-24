import { useState } from "react";
import { IconoCampana } from "./iconos";
import { clasePrincipal, claseSecundario } from "../lib/estilos";
import { mostrarMensaje } from "../lib/mensajes";
import { useNotificaciones } from "../lib/notificaciones";

const EXPLICACION = {
  "sin-soporte": "Este navegador no permite notificaciones. Los avisos los verás en Inicio.",
  instalar: "En iPhone, abre la app en Safari, toca Compartir y «Agregar a inicio». Luego entra desde ese icono y actívalas aquí.",
  bloqueadas: "Las bloqueaste antes. Permítelas en los ajustes del navegador para este sitio.",
  activas: "Este teléfono recibe cambios, recordatorios y respuestas a tus reservas.",
  inactivas: "Te avisamos si cambia tu partido, si aprueban tu reserva y antes de jugar.",
};

// "breve" es la invitación dentro de un partido: solo aparece si se pueden activar.
export default function Notificaciones({ breve = false }) {
  const { estado, activar, desactivar } = useNotificaciones();
  const [enviando, setEnviando] = useState(false);

  if (!estado || (breve && estado !== "inactivas")) return null;

  const cambiar = async () => {
    setEnviando(true);
    const error = await (estado === "activas" ? desactivar() : activar());
    setEnviando(false);
    if (error) mostrarMensaje(error, "error");
    else mostrarMensaje(estado === "activas" ? "Notificaciones desactivadas." : "Notificaciones activadas.");
  };

  return (
    <section aria-label="Notificaciones" className="mt-6 rounded-3xl border border-white/10 bg-[#17150f] p-5">
      <h2 className="flex items-center gap-2 text-lg font-medium">
        <IconoCampana className="h-5 w-5 text-[#e8b65a]" />
        {breve ? "¿Te avisamos antes de jugar?" : "Notificaciones"}
      </h2>
      <p className="mt-1 text-sm text-zinc-400">{EXPLICACION[estado]}</p>
      {(estado === "activas" || estado === "inactivas") && (
        <button
          type="button"
          onClick={cambiar}
          disabled={enviando}
          className={`mt-4 ${estado === "activas" ? `${claseSecundario} min-h-11 w-full` : clasePrincipal}`}
        >
          {enviando ? "Un momento…" : estado === "activas" ? "Desactivar" : "Activar notificaciones"}
        </button>
      )}
    </section>
  );
}
