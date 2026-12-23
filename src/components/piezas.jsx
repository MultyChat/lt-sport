// Piezas de interfaz que comparten "Mis partidos" y "Mis reservas".
import { useState } from "react";
import { IconoChevron } from "./iconos";
import { ESTILO_DEPORTE, tipoDeporte } from "../lib/deportes";

export function EncabezadoPantalla({ titulo, onVolver }) {
  return (
    <header className="grid grid-cols-[40px_1fr_40px] items-center">
      <button
        onClick={onVolver}
        aria-label="Volver al inicio"
        className="-ml-2 p-2 rounded-full text-zinc-200 hover:text-white focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
      >
        <IconoChevron dir="left" className="w-6 h-6" />
      </button>
      <h1 className="text-center text-xl font-medium">{titulo}</h1>
    </header>
  );
}

// opciones: [{ id, titulo, cantidad }]
export function Pestanas({ etiqueta, opciones, activa, onCambiar }) {
  return (
    <div
      role="group"
      aria-label={etiqueta}
      className="mt-5 grid grid-flow-col auto-cols-fr gap-1 rounded-full bg-[#1a1815] p-1"
    >
      {opciones.map((o) => (
        <button
          key={o.id}
          onClick={() => onCambiar(o.id)}
          aria-pressed={o.id === activa}
          className={`rounded-full py-2.5 text-[13px] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#e8b65a] ${
            o.id === activa ? "bg-[#e8b65a] text-black font-semibold" : "text-zinc-300 hover:text-white"
          }`}
        >
          {o.titulo}
          {o.cantidad > 0 && ` (${o.cantidad})`}
        </button>
      ))}
    </div>
  );
}

export function FotoDeporte({ deporte }) {
  const estilo = ESTILO_DEPORTE[tipoDeporte(deporte)];
  return (
    <div className="w-24 h-16 shrink-0 rounded-xl overflow-hidden">
      {estilo.foto ? (
        <img src={estilo.foto} alt="" className="w-full h-full object-cover scale-110" />
      ) : (
        <div className={`w-full h-full bg-gradient-to-br ${estilo.fondo} flex items-center justify-center text-3xl`}>
          <span aria-hidden="true">{estilo.emoji}</span>
        </div>
      )}
    </div>
  );
}

export function SinResultados({ texto, boton, onClick }) {
  return (
    <div className="mt-16 text-center">
      <p className="text-zinc-300">{texto}</p>
      <button
        onClick={onClick}
        className="mt-5 rounded-2xl bg-gradient-to-b from-[#f6cf86] to-[#d99a3e] px-6 py-3 font-semibold text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b65a]"
      >
        {boton}
      </button>
    </div>
  );
}

// Acción delicada en dos pasos: primero se pide y luego se confirma.
// "onConfirmar" devuelve un mensaje de error, o null si salió bien.
export function AccionConfirmada({ texto, pregunta, textoSi, onConfirmar }) {
  const [paso, setPaso] = useState("inicio"); // "inicio" | "confirmar" | "enviando"
  const [error, setError] = useState("");

  const confirmar = async () => {
    setPaso("enviando");
    const mensaje = await onConfirmar();
    setError(mensaje || "");
    setPaso("inicio");
  };

  if (paso === "inicio") {
    return (
      <div>
        <button
          onClick={() => {
            setError("");
            setPaso("confirmar");
          }}
          className="w-full rounded-xl border border-white/10 bg-[#1a1815] py-3 text-[15px] text-red-300 hover:border-red-400/40 focus-visible:outline-2 focus-visible:outline-red-300"
        >
          {texto}
        </button>
        {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}
      </div>
    );
  }

  return (
    <div className="rounded-xl bg-[#1a1815]">
      <p className="pt-3 mb-3 px-3 text-center text-[15px] text-zinc-200">{pregunta}</p>
      <div className="grid grid-cols-2 gap-2">
        <button
          autoFocus
          onClick={() => setPaso("inicio")}
          disabled={paso === "enviando"}
          className="rounded-xl border border-white/10 py-3 text-[15px] text-zinc-200 focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
        >
          No, volver
        </button>
        <button
          onClick={confirmar}
          disabled={paso === "enviando"}
          className="rounded-xl bg-red-500/20 py-3 text-[15px] font-medium text-red-200 focus-visible:outline-2 focus-visible:outline-red-300"
        >
          {paso === "enviando" ? "Un momento…" : textoSi}
        </button>
      </div>
    </div>
  );
}
