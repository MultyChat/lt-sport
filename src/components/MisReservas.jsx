import { useState } from "react";
import { IconoCalendario, IconoCheck, IconoChevron, IconoReloj } from "./iconos";
import { AccionConfirmada, EncabezadoPantalla, FotoDeporte, Pestanas, SinResultados } from "./piezas";
import { fechaCorta, horario, ordenarPorFecha, yaPaso } from "../lib/deportes";
import { formatoCLP } from "../lib/formato";

// "id" es el valor que guarda Supabase en bookings.status.
const ESTADOS = [
  { id: "pending", titulo: "Pendientes", vacio: "No tienes reservas esperando respuesta." },
  { id: "confirmed", titulo: "Aprobadas", vacio: "Todavía no tienes reservas aprobadas." },
  { id: "rejected", titulo: "Rechazadas", vacio: "No tienes reservas rechazadas." },
];

const chipDe = (reserva, pasada) => {
  if (reserva.status === "confirmed") {
    return pasada
      ? { texto: "Finalizada", color: "bg-white/10 text-zinc-300" }
      : { texto: "Aprobada", color: "bg-emerald-500/15 text-emerald-300" };
  }
  if (reserva.status === "pending") {
    return { texto: "Pendiente", color: "bg-[#e8b65a]/15 text-[#f6cf86]" };
  }
  // cancelled_at distingue la que canceló el jugador de la que rechazó el recinto.
  return reserva.cancelled_at
    ? { texto: "Cancelada", color: "bg-white/10 text-zinc-300" }
    : { texto: "Rechazada", color: "bg-red-500/15 text-red-300" };
};

function TarjetaReserva({ reserva, usuarioId, onAbrir, onCancelar }) {
  const cancha = reserva.courts;
  const pasada = yaPaso(reserva.booking_date);
  const chip = chipDe(reserva, pasada);
  const invitado = reserva.user_id !== usuarioId;
  const sePuedeCancelar = !invitado && !pasada && reserva.status !== "rejected";
  // Solo las aprobadas tienen detalle (la cancha con los jugadores).
  const sePuedeAbrir = reserva.status === "confirmed";
  const Contenido = sePuedeAbrir ? "button" : "div";

  return (
    <article
      className={`rounded-2xl border border-white/10 bg-[#1a1815] ${
        sePuedeAbrir ? "hover:border-[#e8b65a]/40" : ""
      } ${pasada ? "opacity-60" : ""}`}
    >
      <Contenido
        onClick={sePuedeAbrir ? () => onAbrir(reserva) : undefined}
        className="block w-full rounded-2xl p-4 text-left focus-visible:outline-2 focus-visible:outline-[#e8b65a]"
      >
        <div className="flex gap-4">
          <FotoDeporte deporte={cancha?.sport} />
          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-medium leading-snug break-words">
              {[cancha?.sport, cancha?.name].filter(Boolean).join(" - ") || "Cancha"}
            </h2>
            <p className="mt-0.5 text-sm text-zinc-400 break-words">
              {[cancha?.venues?.name, cancha?.venues?.city].filter(Boolean).join(" · ")}
            </p>
          </div>
        </div>

        <div className="mt-4 space-y-2 text-[15px] text-zinc-200">
          <p className="flex items-center gap-3">
            <IconoCalendario className="w-5 h-5 shrink-0 text-zinc-400" />
            {fechaCorta(reserva.booking_date)}
          </p>
          <p className="flex items-center gap-3">
            <IconoReloj className="w-5 h-5 shrink-0 text-zinc-400" />
            {horario(reserva.start_time, reserva.end_time)}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm ${chip.color}`}>
            {reserva.status === "confirmed" && <IconoCheck className="w-4 h-4" />}
            {chip.texto}
          </span>
          {invitado && <span className="text-sm text-zinc-400">Te invitaron</span>}
          <span className="ml-auto text-[15px] text-zinc-300">
            {reserva.price_total != null && formatoCLP(reserva.price_total)}
          </span>
          {sePuedeAbrir && <IconoChevron dir="right" className="w-5 h-5 text-zinc-400" />}
        </div>
      </Contenido>

      {sePuedeCancelar && (
        <div className="px-4 pb-4">
          <AccionConfirmada
            texto="Cancelar reserva"
            pregunta="¿Cancelas esta reserva? La hora quedará libre."
            textoSi="Sí, cancelar"
            onConfirmar={() => onCancelar(reserva)}
          />
        </div>
      )}
    </article>
  );
}

export default function MisReservas({ reservas, usuarioId, onVolver, onAbrir, onCancelar, onBuscarCancha }) {
  // Parte en Aprobadas; si no hay, en la primera pestaña que tenga algo.
  const [estado, setEstado] = useState(
    () =>
      ["confirmed", "pending", "rejected"].find((e) => reservas.some((r) => r.status === e)) ??
      "confirmed"
  );
  const visibles = ordenarPorFecha(reservas.filter((r) => r.status === estado), "booking_date");

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo="Mis reservas" onVolver={onVolver} />

        <Pestanas
          etiqueta="Filtrar por estado"
          activa={estado}
          onCambiar={setEstado}
          opciones={ESTADOS.map((e) => ({
            ...e,
            cantidad: reservas.filter((r) => r.status === e.id).length,
          }))}
        />

        {visibles.length > 0 ? (
          <ul className="mt-5 space-y-4">
            {visibles.map((r) => (
              <li key={r.id}>
                <TarjetaReserva reserva={r} usuarioId={usuarioId} onAbrir={onAbrir} onCancelar={onCancelar} />
              </li>
            ))}
          </ul>
        ) : (
          <SinResultados
            texto={
              reservas.length === 0
                ? "Aún no tienes reservas."
                : ESTADOS.find((e) => e.id === estado).vacio
            }
            boton="Buscar cancha"
            onClick={onBuscarCancha}
          />
        )}
      </main>
    </div>
  );
}
