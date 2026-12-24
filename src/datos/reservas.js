// Reservas de canchas en Supabase. Mismas reglas de retorno que datos/partidos.js.
import { supabase } from "../lib/supabaseClient";
import { mensajeDe } from "../lib/errores";
import { minutos, textoHora } from "../lib/horas";

const CON_CANCHA = "*, courts ( name, sport, venues ( name, city, address ) )";

// Las propias y las que tienen a la persona como invitada, sin repetir.
export const misReservas = async (usuarioId) => {
  const [propias, invitadas] = await Promise.all([
    supabase.from("bookings").select(CON_CANCHA).eq("user_id", usuarioId).order("created_at", { ascending: false }),
    supabase.from("booking_players").select(`*, bookings ( ${CON_CANCHA} )`).eq("user_id", usuarioId),
  ]);
  if (propias.error || invitadas.error) throw new Error("No pudimos cargar tus reservas. Revisa tu conexión.");
  const todas = [...propias.data, ...invitadas.data.map((f) => f.bookings).filter(Boolean)];
  return [...new Map(todas.map((r) => [r.id, r])).values()];
};

// { reserva, jugadores }; "reserva" es null si no existe.
export const verReserva = async (id) => {
  const [reserva, jugadores] = await Promise.all([
    supabase.from("bookings").select(CON_CANCHA).eq("id", id).maybeSingle(),
    supabase.from("booking_players").select("*, profiles ( full_name )").eq("booking_id", id),
  ]);
  if (reserva.error?.code === "22P02") return { reserva: null, jugadores: [] };
  if (reserva.error || jugadores.error) throw new Error("No pudimos cargar la reserva. Revisa tu conexión.");
  return { reserva: reserva.data, jugadores: jugadores.data };
};

// Reservas vigentes de una cancha entre dos fechas, o null si falló.
export const agendaCancha = async (canchaId, desde, hasta) => {
  const { data, error } = await supabase
    .from("bookings")
    .select("booking_date, start_time, end_time")
    .eq("court_id", canchaId)
    .gte("booking_date", desde)
    .lte("booking_date", hasta)
    .in("status", ["pending", "confirmed"]);
  return error ? null : data;
};

// Que la hora siga libre lo controla la base (migración 006).
export const reservar = async (usuarioId, cancha, fecha, hora) => {
  const { error } = await supabase.from("bookings").insert([
    {
      booking_date: fecha,
      start_time: `${hora}:00`,
      end_time: `${textoHora(minutos(hora) + 60)}:00`,
      court_id: cancha.id,
      user_id: usuarioId,
      match_id: null,
      status: "pending",
      price_total: cancha.price_per_hour,
      payment_status: "unpaid",
    },
  ]);
  return error ? mensajeDe(error, "No pudimos enviar la solicitud. Inténtalo otra vez.") : null;
};

// Migración 002.
export const cancelarReserva = async (id) => {
  const { error } = await supabase.rpc("cancelar_reserva", { p_reserva: id });
  return error ? mensajeDe(error, "No pudimos cancelar la reserva. Inténtalo más tarde.") : null;
};

// Inscribe a la persona en la reserva a la que la invitaron.
export const aceptarInvitacion = async (reservaId, usuarioId) => {
  const { data: previa, error } = await supabase
    .from("booking_players")
    .select("id")
    .eq("booking_id", reservaId)
    .eq("user_id", usuarioId)
    .maybeSingle();
  if (error) return "No pudimos abrir la invitación. Revisa tu conexión y abre el enlace otra vez.";

  const { error: errorGuardar } = previa
    ? await supabase.from("booking_players").update({ attendance_status: "confirmed" }).eq("id", previa.id)
    : await supabase
        .from("booking_players")
        .insert([{ booking_id: reservaId, user_id: usuarioId, team: "local", attendance_status: "confirmed" }]);
  return errorGuardar && errorGuardar.code !== "23505" ? "No pudimos sumarte a la reserva. Inténtalo más tarde." : null;
};

// Aprueba o rechaza una solicitud. Los choques de horario los controla la base (migración 006).
export const responderSolicitud = async (id, estado) => {
  const { data, error } = await supabase
    .from("bookings")
    .update({ status: estado })
    .eq("id", id)
    .eq("status", "pending") // si el jugador la canceló mientras tanto, no se toca
    .select("id");
  if (error) return mensajeDe(error, "No pudimos responder la solicitud. Inténtalo más tarde.");
  return data.length === 0 ? "Esta solicitud ya no está pendiente." : null;
};
