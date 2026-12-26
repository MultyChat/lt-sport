// Partidos en Supabase. Las lecturas devuelven los datos o lanzan un Error con un
// mensaje para mostrar; las acciones devuelven un mensaje de error, o null si salió bien.
import { supabase } from "../lib/supabaseClient";
import { mensajeDe } from "../lib/errores";
import { estadoPartido, hoy } from "../lib/horas";

const CON_INSCRITOS = "*, match_participants ( id )";
const CON_NIVELES = "*, match_participants ( id, profiles ( niveles ) )";
const RADIO_GRADOS = 0.27; // unos 30 km

// Los que todavía no empiezan. Con "zona" ({ ciudad, punto }), solo los de esa ciudad
// y, si se conoce la ubicación, también los que quedan cerca.
export const partidosProximos = async (zona = null) => {
  let consulta = supabase
    .from("matches")
    .select(CON_NIVELES)
    .eq("status", "active")
    .is("cancelled_at", null) // migración 006
    .gte("match_date", hoy());

  if (zona?.punto) {
    const [lng, lat] = zona.punto;
    const ancho = RADIO_GRADOS / Math.cos((lat * Math.PI) / 180);
    consulta = consulta.or(
      `city.eq."${zona.ciudad}",and(lat.gte.${lat - RADIO_GRADOS},lat.lte.${lat + RADIO_GRADOS},lng.gte.${lng - ancho},lng.lte.${lng + ancho})`
    );
  } else if (zona) consulta = consulta.eq("city", zona.ciudad);

  const { data, error } = await consulta
    .order("match_date", { ascending: true })
    .order("start_time", { ascending: true })
    .limit(200);

  if (error) throw new Error("No pudimos cargar los partidos. Revisa tu conexión.");
  return data.filter((p) => estadoPartido(p) === "proximo");
};

export const misPartidos = async (usuarioId) => {
  const [creados, inscrito] = await Promise.all([
    supabase.from("matches").select(CON_INSCRITOS).eq("creator_id", usuarioId),
    supabase.from("match_participants").select(`matches ( ${CON_INSCRITOS} )`).eq("user_id", usuarioId),
  ]);
  if (creados.error || inscrito.error) throw new Error("No pudimos cargar tus partidos. Revisa tu conexión.");
  return { organizo: creados.data, juego: inscrito.data.map((f) => f.matches).filter(Boolean) };
};

// "partido" es null si no existe. Además de los participantes trae:
//   espera: ids de quienes esperan un cupo, por orden de llegada
//   control: { [id del inscrito]: { pagado_at, asistio } }, solo lo que la persona puede ver
//   asistencia: { [id de la persona]: { partidos, asistidos } }
export const verPartido = async (id) => {
  const [partido, participantes, espera, control] = await Promise.all([
    supabase.from("matches").select("*").eq("id", id).maybeSingle(),
    supabase.from("match_participants").select("*, profiles ( full_name, city, role, niveles )").eq("match_id", id),
    supabase.from("lista_espera").select("user_id").eq("match_id", id).order("id"),
    supabase.from("control_inscritos").select("inscrito_id, pagado_at, asistio").eq("match_id", id),
  ]);
  // 22P02: la dirección no trae un id válido.
  if (partido.error?.code === "22P02") return { partido: null };
  if (partido.error || participantes.error || espera.error || control.error) {
    throw new Error("No pudimos cargar el partido. Revisa tu conexión.");
  }

  // Es un dato extra: si falla, el partido se muestra igual.
  const { data: asistencia } = await supabase.rpc("asistencia_de", {
    p_personas: participantes.data.map((p) => p.user_id),
  });
  return {
    partido: partido.data,
    participantes: participantes.data,
    espera: espera.data.map((f) => f.user_id),
    control: Object.fromEntries(control.data.map((c) => [c.inscrito_id, c])),
    asistencia: Object.fromEntries((asistencia ?? []).map((a) => [a.user_id, a])),
  };
};

// { partidos, asistidos } de la propia persona, o null si nadie la ha marcado todavía.
export const miAsistencia = async (usuarioId) => {
  const { data } = await supabase.rpc("asistencia_de", { p_personas: [usuarioId] });
  return data?.[0] ?? null;
};

// Id del partido de una invitación, o null si ya no está disponible.
export const partidoDeInvitacion = async (codigo) => {
  const { data, error } = await supabase
    .from("matches")
    .select("id")
    .eq("invite_code", codigo)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw new Error("No pudimos abrir la invitación. Revisa tu conexión y abre el enlace otra vez.");
  return data?.id ?? null;
};

const inscribir = (partidoId, usuarioId) =>
  supabase
    .from("match_participants")
    .insert([{ match_id: partidoId, user_id: usuarioId, status: "joined", team: "Sin equipo" }]);

// Devuelve { error } si no se publicó. Si se publicó, { sinInscribir, sinAvisar, avisados }:
// lo que falle después no es un "error", para que nadie publique dos veces el mismo partido.
// "repiteA" es el partido anterior a cuyos jugadores hay que invitar, si se pidió.
export const crearPartido = async (usuarioId, datos, repiteA = null) => {
  const { data, error } = await supabase
    .from("matches")
    .insert([
      {
        creator_id: usuarioId,
        sport: datos.sport,
        city: datos.city,
        location_text: datos.location_text,
        match_date: datos.match_date,
        start_time: datos.start_time,
        end_time: datos.end_time,
        max_players: datos.max_players,
        description: datos.description,
        court_price: datos.precio,
        ...(datos.punto ? { lng: datos.punto[0], lat: datos.punto[1] } : {}),
        invite_code: crypto.randomUUID().slice(0, 8),
        status: "active",
      },
    ])
    .select("id")
    .single();
  if (error) return { error: "No pudimos publicar el partido. Inténtalo otra vez." };

  const [inscripcion, repeticion] = await Promise.all([
    datos.juego ? inscribir(data.id, usuarioId) : {},
    repiteA ? supabase.rpc("avisar_repeticion", { p_nuevo: data.id, p_anterior: repiteA }) : {},
  ]);
  return {
    sinInscribir: Boolean(inscripcion.error),
    sinAvisar: Boolean(repeticion.error),
    avisados: repeticion.data ?? 0,
  };
};

// Las dos de abajo devuelven { error } o { avisados }: a cuántas personas se avisó (migración 006).
export const editarPartido = async (id, datos) => {
  const { data, error } = await supabase.rpc("editar_partido", {
    p_partido: id,
    p_fecha: datos.match_date,
    p_inicio: datos.start_time,
    p_fin: datos.end_time,
    p_ciudad: datos.city,
    p_lugar: datos.location_text,
    p_lat: datos.punto?.[1] ?? null,
    p_lng: datos.punto?.[0] ?? null,
    p_cupos: datos.max_players,
    p_precio: datos.precio,
    p_descripcion: datos.description,
  });
  return error ? { error: mensajeDe(error, "No pudimos guardar los cambios. Inténtalo más tarde.") } : { avisados: data };
};

export const cancelarPartido = async (id) => {
  const { data, error } = await supabase.rpc("cancelar_partido", { p_partido: id });
  return error ? { error: mensajeDe(error, "No pudimos cancelar el partido. Inténtalo más tarde.") } : { avisados: data };
};

// Los cupos los controla la base (migración 006).
export const unirse = async (partidoId, usuarioId) => {
  const { error } = await inscribir(partidoId, usuarioId);
  if (!error) return null;
  if (error.code === "23505") return "Ya estás en este partido.";
  return mensajeDe(error, "No pudimos inscribirte. Inténtalo otra vez.");
};

export const salir = async (partidoId, usuarioId) => {
  const { data, error } = await supabase
    .from("match_participants")
    .delete()
    .eq("match_id", partidoId)
    .eq("user_id", usuarioId)
    .select("id");
  // Sin permiso, Supabase no da error: simplemente no borra ninguna fila.
  return error || data.length === 0 ? "No pudimos sacarte del partido. Inténtalo más tarde." : null;
};

// Lista de espera, pagos y asistencia: migración 007.
export const entrarListaEspera = async (partidoId) => {
  const { error } = await supabase.rpc("entrar_lista_espera", { p_partido: partidoId });
  return error ? mensajeDe(error, "No pudimos anotarte en la lista. Inténtalo otra vez.") : null;
};

export const salirListaEspera = async (partidoId, usuarioId) => {
  const { error } = await supabase.from("lista_espera").delete().eq("match_id", partidoId).eq("user_id", usuarioId);
  return error ? "No pudimos sacarte de la lista. Inténtalo otra vez." : null;
};

export const marcarPago = async (inscritoId, pago) => {
  const { error } = await supabase.rpc("marcar_pago", { p_inscrito: inscritoId, p_pago: pago });
  return error ? mensajeDe(error, "No pudimos guardar el pago. Inténtalo otra vez.") : null;
};

export const marcarAsistencia = async (inscritoId, asistio) => {
  const { error } = await supabase.rpc("marcar_asistencia", { p_inscrito: inscritoId, p_asistio: asistio });
  return error ? mensajeDe(error, "No pudimos guardar la asistencia. Inténtalo otra vez.") : null;
};

// Migración 005.
export const guardarEquipos = async (partidoId, ajustes, equipos) => {
  const jugadores = Object.entries(equipos).flatMap(([team, puestos]) =>
    puestos.map((p, slot) => p && { id: p.id, team, slot }).filter(Boolean)
  );
  const { error } = await supabase.rpc("guardar_equipos", {
    p_partido: partidoId,
    p_ajustes: ajustes,
    p_jugadores: jugadores,
  });
  return error ? mensajeDe(error, "No pudimos guardar los equipos. Inténtalo más tarde.") : null;
};

export const registrarResultado = async (partidoId, local, visita) => {
  const { error } = await supabase.rpc("registrar_resultado", {
    p_partido: partidoId,
    p_local: local,
    p_visita: visita,
  });
  return error ? mensajeDe(error, "No pudimos guardar el resultado. Inténtalo más tarde.") : null;
};
