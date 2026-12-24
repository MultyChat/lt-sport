// Fechas ("2026-12-23") y horas ("20:00") en hora local, sin pasar por UTC:
// con UTC, en la noche de Chile las fechas se corren un día.
import { fechaLocal } from "./deportes";

const aDia = (fecha) => {
  const [a, m, d] = fecha.split("-").map(Number);
  return new Date(a, m - 1, d);
};

export const hoy = () => fechaLocal(new Date());

export const sumarDias = (fecha, n) => {
  const d = aDia(fecha);
  d.setDate(d.getDate() + n);
  return fechaLocal(d);
};

export const lunesDe = (fecha) => sumarDias(fecha, -((aDia(fecha).getDay() + 6) % 7));

export const diasDesde = (fecha, cantidad) =>
  Array.from({ length: cantidad }, (_, i) => sumarDias(fecha, i));

const parte = (fecha, opciones) => aDia(fecha).toLocaleDateString("es-CL", opciones).replace(".", "");
export const diaSemana = (fecha) => parte(fecha, { weekday: "short" });
export const diaNumero = (fecha) => aDia(fecha).getDate();
export const mesCorto = (fecha) => parte(fecha, { month: "short" });

// "20:30" o "20:30:00" -> 1230
export const minutos = (hora) => {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
};

// 1230 -> "20:30" (1440 vuelve a "00:00")
export const textoHora = (min) =>
  `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

export const yaEmpezo = (fecha, hora) => {
  const ahora = new Date();
  const dia = fechaLocal(ahora);
  return fecha < dia || (fecha === dia && minutos(hora) <= ahora.getHours() * 60 + ahora.getMinutes());
};

// Estado de un partido según su fecha y sus horas: "proximo" | "en curso" | "finalizado",
// o "cancelado" si quien organiza lo canceló (migración 006).
export const estadoPartido = ({ match_date, start_time, end_time, cancelled_at }) => {
  if (cancelled_at) return "cancelado";
  if (!match_date) return "proximo";
  // Sin hora no se sabe si empezó: vale todo el día.
  if (!start_time) return match_date < hoy() ? "finalizado" : "proximo";
  if (!yaEmpezo(match_date, start_time)) return "proximo";
  if (!end_time) return match_date < hoy() ? "finalizado" : "en curso";
  // Si termina a medianoche o después, termina al día siguiente.
  const cruza = minutos(end_time) <= minutos(start_time);
  return yaEmpezo(cruza ? sumarDias(match_date, 1) : match_date, end_time) ? "finalizado" : "en curso";
};

// Bloques de una hora en que se arriendan las canchas: de 8:00 a 24:00.
export const HORAS_CANCHA = Array.from({ length: 16 }, (_, i) => `${String(i + 8).padStart(2, "0")}:00`);

// Una reserva que termina a las 00:00 termina a medianoche de ese mismo día.
const tramo = (r) => [minutos(r.start_time), minutos(r.end_time) || 1440];

// Reserva que ocupa ese bloque de una hora, si hay.
export const reservaEn = (reservas, fecha, hora) => {
  const inicio = minutos(hora);
  return reservas.find((r) => {
    const [desde, hasta] = tramo(r);
    return r.booking_date === fecha && desde < inicio + 60 && hasta > inicio;
  });
};

export const seCruzan = (a, b) => {
  const [a1, a2] = tramo(a);
  const [b1, b2] = tramo(b);
  return a.booking_date === b.booking_date && a1 < b2 && b1 < a2;
};
