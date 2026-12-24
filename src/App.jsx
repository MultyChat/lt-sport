import { useState, useEffect } from "react";
import { supabase } from "./lib/supabaseClient";
import HomeJugador from "./components/HomeJugador";
import CrearPartido from "./components/CrearPartido";
import DetallePartido from "./components/DetallePartido";
import GestionEquipos from "./components/GestionEquipos";
import MisReservas from "./components/MisReservas";
import MisPartidos from "./components/MisPartidos";
import Explorar from "./components/Explorar";
import MiRecinto from "./components/MiRecinto";
import MiPerfil from "./components/MiPerfil";
import Acceso from "./components/Acceso";
import ClaveNueva from "./components/ClaveNueva";
import BuscarCancha from "./components/BuscarCancha";
import CanchasRecinto from "./components/CanchasRecinto";
import ReservarCancha from "./components/ReservarCancha";
import InicioAdmin from "./components/admin/InicioAdmin";
import Solicitudes from "./components/admin/Solicitudes";
import Agenda from "./components/admin/Agenda";
import MisCanchas from "./components/admin/MisCanchas";
import { fechaLocal } from "./lib/deportes";
import { estadoPartido, hoy, minutos, seCruzan, sumarDias, textoHora, yaEmpezo } from "./lib/horas";
import BarraInferior from "./components/BarraInferior";

// Los mensajes de Supabase vienen en inglés.
const mensajeAcceso = (error) =>
  ({
    invalid_credentials: "Correo o contraseña incorrectos.",
    email_not_confirmed: "Confirma tu correo antes de entrar: te enviamos un enlace.",
    user_already_exists: "Ya existe una cuenta con ese correo. Inicia sesión.",
    same_password: "Esa ya era tu contraseña. Elige una distinta.",
    weak_password: "La contraseña es muy débil. Usa al menos 6 caracteres.",
    over_email_send_rate_limit: "Demasiados intentos. Espera unos minutos.",
  })[error.code] ?? "No pudimos completar la acción: " + error.message;

// Los enlaces de los correos de Supabase vuelven con sus datos después del "#".
// Se leen al cargar, porque Supabase los borra de la dirección enseguida.
const datosCorreo = new URLSearchParams(window.location.hash.slice(1));
const VIENE_A_RECUPERAR = datosCorreo.get("type") === "recovery";
const ENLACE_VENCIDO = datosCorreo.has("error_code");

// Invitación en la dirección: "?partido=" (código) o "?joinBooking=" (id de reserva).
const leerInvitacion = () => {
  const datos = new URLSearchParams(window.location.search);
  return { partido: datos.get("partido"), reserva: datos.get("joinBooking") };
};

// Pantallas del administrador: al entrar a cualquiera se actualizan sus datos.
const PANTALLAS_ADMIN = ["home", "myCourts", "bookingRequests", "calendar"];
// Hasta cuántos días atrás se cargan reservas para la agenda.
const DIAS_AGENDA = 35;

function App() {
  // Administrador: { recinto, canchas, reservas }, o null mientras carga.
  const [panel, setPanel] = useState(null);
  const [myBookings, setMyBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [bookingParticipants, setBookingParticipants] = useState([]);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [venueCourts, setVenueCourts] = useState([]);

  const [selectedCourt, setSelectedCourt] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [screen, setScreen] = useState("home");
  const [sesionLista, setSesionLista] = useState(false); // ya se sabe si hay sesión
  const [recuperando, setRecuperando] = useState(VIENE_A_RECUPERAR); // falta elegir la clave nueva
  const [zonaElegida, setZonaElegida] = useState(null); // { ciudad, punto }

  const [matches, setMatches] = useState([]);
  const [publicMatches, setPublicMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [joinedMatches, setJoinedMatches] = useState([]);
  const [pestanaPartidos, setPestanaPartidos] = useState("organizo");
  const [detalleDesde, setDetalleDesde] = useState("home");
  const [homeMatches, setHomeMatches] = useState([]);
  const [mapVenues, setMapVenues] = useState([]); // recintos para el mapa
  const [myVenue, setMyVenue] = useState(null);
  const [lugarNuevo, setLugarNuevo] = useState(null); // lugar elegido en el mapa al crear un partido
  const [homeLoading, setHomeLoading] = useState(false);

  // Al cambiar de pantalla, partir desde arriba.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [screen]);

  // Home del jugador: carga partidos activos desde hoy (solo lectura).
  // El orden por ciudad lo hace HomeJugador según la ciudad elegida.
  useEffect(() => {
    if (!user || screen !== "home" || !profile || profile.role === "venue_admin") return;

    const cargarPartidosHome = async () => {
      setHomeLoading(true);
      const hoy = new Date();
      const hoyTexto = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;

      const { data, error } = await supabase
        .from("matches")
        .select("*, match_participants ( id )")
        .eq("status", "active")
        .neq("creator_id", user.id) // los propios están en "Mis partidos"
        .gte("match_date", hoyTexto)
        .order("match_date", { ascending: true })
        .order("start_time", { ascending: true })
        .limit(20);

      setHomeLoading(false);
      if (error) return;

      setHomeMatches((data || []).filter((p) => estadoPartido(p) === "proximo"));
    };

    cargarPartidosHome();
    cargarRecintos();
  }, [user, screen, profile]);

  // Administrador: los datos anteriores siguen a la vista mientras se actualizan.
  useEffect(() => {
    if (!user || profile?.role !== "venue_admin" || !PANTALLAS_ADMIN.includes(screen)) return;
    cargarPanel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, screen, profile]);

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);

      if (data.user) {
        await fetchProfile(data.user.id);
        await atenderInvitacion(data.user.id);
      }
      setSesionLista(true);
    };

    getUser();
    // Solo al abrir la app.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Abre el partido de un enlace de invitación (sin inscribir a nadie) o responde
  // la invitación a una reserva. Se llama al abrir la app y al entrar.
  const atenderInvitacion = async (userId) => {
    const { partido, reserva } = leerInvitacion();
    if (!partido && !reserva) return;
    window.history.replaceState({}, document.title, "/");

    if (reserva) {
      await joinBooking(reserva, userId);
      return;
    }

    const { data, error } = await supabase
      .from("matches")
      .select("*, match_participants ( id )")
      .eq("invite_code", partido)
      .eq("status", "active")
      .maybeSingle();

    if (error) alert("No pudimos abrir la invitación. Revisa tu conexión y abre el enlace otra vez.");
    else if (!data) alert("Ese partido ya no está disponible.");
    else await openMatchDetail(data);
  };

  const fetchProfile = async (userId) => {
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) {
    alert("Error cargando perfil: " + error.message);
    return;
  }

  setProfile(data);
  };

  // Devuelve un mensaje de error, o null si salió bien.
  const updateProfile = async (datos) => {
    const { data, error } = await supabase
      .from("profiles")
      .update(datos)
      .eq("id", user.id)
      .select("*");

    // Sin permiso, Supabase no da error: simplemente no cambia ninguna fila.
    if (error || data.length === 0) return "No pudimos guardar los cambios. Inténtalo más tarde.";

    setProfile(data[0]);
    return null;
  };

  const openProfile = () => setScreen("profile");

  // Devuelven un mensaje de error, o null si salió bien.
  const handleRegister = async (acceso, datos) => {
    const { data, error } = await supabase.auth.signUp(acceso);

    if (error) return mensajeAcceso(error);
    // Con el correo ya registrado, Supabase no da error: devuelve un usuario sin identidades.
    if (data.user.identities?.length === 0) return "Ya existe una cuenta con ese correo. Inicia sesión.";

    const { error: profileError } = await supabase
      .from("profiles")
      .insert([{ id: data.user.id, ...datos }]);

    if (profileError) return "Tu cuenta se creó, pero no pudimos guardar tus datos: " + profileError.message;
    if (!data.session) return "Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.";

    await fetchProfile(data.user.id);
    await atenderInvitacion(data.user.id);
    setUser(data.user);
    return null;
  };

  const handleLogin = async (acceso) => {
    const { data, error } = await supabase.auth.signInWithPassword(acceso);
    if (error) return mensajeAcceso(error);

    await fetchProfile(data.user.id);
    await atenderInvitacion(data.user.id);
    setUser(data.user);
    return null;
  };

  // Envía el correo con el enlace para crear una contraseña nueva.
  const handleRecover = async (correo) => {
    const { error } = await supabase.auth.resetPasswordForEmail(correo, {
      redirectTo: window.location.origin,
    });
    return error ? mensajeAcceso(error) : null;
  };

  const saveNewPassword = async (clave) => {
    const { error } = await supabase.auth.updateUser({ password: clave });
    if (error) return mensajeAcceso(error);
    setRecuperando(false);
    return null;
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setPanel(null);
    setZonaElegida(null);
    setScreen("home");
  };
  

  // Guarda un partido nuevo. Devuelve un mensaje de error, o null si salió bien.
  // court_price viene de la migración supabase/migraciones/001_precio_cancha.sql.
  const handleCreateMatch = async (datos) => {
    const inviteCode = crypto.randomUUID().slice(0, 8);

    const fila = {};
    if (datos.punto) [fila.lng, fila.lat] = datos.punto; // migración 003

    const { data: creado, error } = await supabase.from("matches").insert([
      {
        creator_id: user.id,
        sport: datos.sport,
        city: datos.city,
        location_text: datos.location_text,
        match_date: datos.match_date,
        start_time: datos.start_time,
        end_time: datos.end_time,
        max_players: datos.max_players,
        description: datos.description,
        court_price: datos.precio,
        ...fila,
        invite_code: inviteCode,
        status: "active",
      },
    ]).select("id").single();

    if (error) return "No pudimos publicar el partido: " + error.message;

    // El partido ya existe: si esto falla no se devuelve error, para que
    // quien organiza no lo publique dos veces.
    if (datos.juego) {
      const { error: errorInscripcion } = await supabase
        .from("match_participants")
        .insert([
          { match_id: creado.id, user_id: user.id, status: "joined", team: "Sin equipo" },
        ]);
      if (errorInscripcion) {
        alert("El partido se publicó, pero no pudimos inscribirte. Hazlo desde el detalle.");
      }
    }

    setPestanaPartidos("organizo");
    await fetchMatches();
    return null;
  };


  const openMyVenue = async () => {
    const { data, error } = await supabase
      .from("venues")
      .select("*")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1);

    if (error) {
      alert("Error cargando tu recinto: " + error.message);
      return;
    }

    setMyVenue(data[0] ?? null);
    setScreen("myVenue");
  };

  // Devuelven un mensaje de error, o null si salió bien.
  const saveVenue = async ({ punto, ...datos }) => {
    const { error } = await supabase.from("venues").insert([
      {
        ...datos,
        ...(punto ? { lng: punto[0], lat: punto[1] } : {}),
        owner_id: user.id,
        status: "active",
      },
    ]);

    if (error) return "No pudimos guardar el recinto: " + error.message;

    await openMyVenue();
    return null;
  };

  // Usa la función ubicar_recinto (supabase/migraciones/003_ubicaciones.sql).
  const locateVenue = async (recinto, punto) => {
    const { error } = await supabase.rpc("ubicar_recinto", {
      p_recinto: recinto.id,
      p_lat: punto?.[1] ?? null,
      p_lng: punto?.[0] ?? null,
    });
    if (!error) return null;
    return error.code === "P0001" ? error.message : "No pudimos guardar la ubicación. Inténtalo más tarde.";
  };

// Trae de una vez todo lo del administrador: recinto, canchas y reservas vigentes.
const cargarPanel = async () => {
  const { data: recintos, error } = await supabase
    .from("venues")
    .select("*, courts ( * )")
    .eq("owner_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1);

  if (error) {
    alert("Error cargando tu recinto: " + error.message);
    return;
  }

  const recinto = recintos[0] ?? null;
  const canchas = (recinto?.courts ?? []).sort((a, b) => a.name.localeCompare(b.name, "es", { numeric: true }));
  let reservas = [];

  if (canchas.length > 0) {
    const { data, error: errorReservas } = await supabase
      .from("bookings")
      .select("*, courts ( name, sport ), profiles!bookings_user_id_fkey ( full_name, phone, city )")
      .in("court_id", canchas.map((c) => c.id))
      .in("status", ["pending", "confirmed"])
      .gte("booking_date", sumarDias(hoy(), -DIAS_AGENDA))
      .order("booking_date", { ascending: true })
      .order("start_time", { ascending: true });

    if (errorReservas) {
      alert("Error cargando reservas: " + errorReservas.message);
      return;
    }
    reservas = data;
  }

  setPanel({ recinto, canchas, reservas });
};

// Crea una cancha, o edita la del id. Devuelve un mensaje de error, o null si salió bien.
const saveCourt = async (datos, id) => {
  const { data, error } = id
    ? await supabase.from("courts").update(datos).eq("id", id).select("id") // migración 004
    : await supabase
        .from("courts")
        .insert([{ ...datos, venue_id: panel.recinto.id, is_active: true }])
        .select("id");

  // Sin permiso, Supabase no da error: simplemente no cambia ninguna fila.
  if (error || data.length === 0) return "No pudimos guardar la cancha. Inténtalo más tarde.";

  await cargarPanel();
  return null;
};

// Aprueba o rechaza una solicitud. Devuelve un mensaje de error, o null si salió bien.
const updateBookingStatus = async (reserva, estado) => {
  const choca =
    estado === "confirmed" &&
    panel.reservas.some((r) => r.status === "confirmed" && r.court_id === reserva.court_id && seCruzan(r, reserva));
  if (choca) return "Ya aprobaste otra reserva en esa cancha y horario.";

  const { data, error } = await supabase
    .from("bookings")
    .update({ status: estado })
    .eq("id", reserva.id)
    .eq("status", "pending") // si el jugador la canceló mientras tanto, no se toca
    .select("id");

  if (error) return "No pudimos responder la solicitud. Inténtalo más tarde.";

  await cargarPanel();
  return data.length === 0 ? "Esta solicitud ya no está pendiente." : null;
};

const fetchMyBookings = async () => {
  const { data: ownBookings, error: ownError } = await supabase
    .from("bookings")
    .select(`
      *,
      courts (
        name,
        sport,
        venues (
          name,
          city,
          address
        )
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (ownError) {
    alert("Error cargando tus reservas");
    return;
  }

  const { data: joinedBookings, error: joinedError } = await supabase
    .from("booking_players")
    .select(`
      *,
      bookings (
        *,
        courts (
          name,
          sport,
          venues (
            name,
            city,
            address
          )
        )
      )
    `)
    .eq("user_id", user.id);

  if (joinedError) {
    alert("Error cargando reservas invitadas");
    return;
  }

  const invitedBookings = joinedBookings
    .map((item) => item.bookings)
    .filter(Boolean);

  const mergedBookings = [...ownBookings, ...invitedBookings];

  const uniqueBookings = mergedBookings.filter(
    (booking, index, self) =>
      index === self.findIndex((item) => item.id === booking.id)
  );

  setMyBookings(uniqueBookings);
  setSelectedBooking(null);
  setScreen("myBookings");
};

const openBookingField = async (booking) => {
  setSelectedBooking(booking);

  await fetchBookingParticipants(booking.id);

  setScreen("bookingField");
};

const cargarRecintos = async () => {
  const { data, error } = await supabase
    .from("venues")
    .select("*, courts ( sport, is_active, price_per_hour )")
    .eq("status", "active");
  if (data) setMapVenues(data);
  return error;
};

const fetchAvailableVenues = async () => {
  const error = await cargarRecintos();
  if (error) {
    alert("Error cargando recintos: " + error.message);
    return;
  }
  setScreen("searchVenues");
};

// "lugar" llega solo cuando se crea desde una cancha del mapa.
const openCreateMatch = (lugar = null) => {
  setLugarNuevo(lugar);
  setScreen("createMatch");
};

const openVenueCourts = async (venue) => {
  setSelectedVenue(venue);

  const { data, error } = await supabase
    .from("courts")
    .select(`
      *,
      venues (
        name,
        city,
        address
      )
    `)
    .eq("venue_id", venue.id)
    .eq("is_active", true)
    .order("name");

  if (error) {
    alert("Error cargando canchas del recinto");
    return;
  }

  setVenueCourts(data);
  setScreen("venueCourts");
};

const openBookingRequest = (court) => {
  setSelectedCourt(court);
  setScreen("bookingCreate");
};

// Reservas vigentes de una cancha entre dos fechas, o null si falló.
const cargarAgenda = async (courtId, desde, hasta) => {
  const { data, error } = await supabase
    .from("bookings")
    .select("booking_date, start_time, end_time")
    .eq("court_id", courtId)
    .gte("booking_date", desde)
    .lte("booking_date", hasta)
    .in("status", ["pending", "confirmed"]);
  return error ? null : data;
};

// Solicita una hora. Devuelve un mensaje de error, o null si salió bien.
const requestBookingSlot = async (court, fecha, hora) => {
  const reserva = {
    booking_date: fecha,
    start_time: `${hora}:00`,
    end_time: `${textoHora(minutos(hora) + 60)}:00`,
  };

  // Se vuelve a mirar justo antes: otra persona pudo pedir la misma hora.
  const vigentes = await cargarAgenda(court.id, fecha, fecha);
  if (!vigentes) return "No pudimos comprobar si la hora sigue libre. Inténtalo otra vez.";
  if (vigentes.some((r) => seCruzan(r, reserva))) return "Alguien acaba de pedir esa hora. Elige otra.";

  const { error } = await supabase.from("bookings").insert([
    {
      ...reserva,
      court_id: court.id,
      user_id: user.id,
      match_id: null,
      status: "pending",
      price_total: court.price_per_hour,
      payment_status: "unpaid",
    },
  ]);

  if (error) return "No pudimos enviar la solicitud: " + error.message;

  await fetchMyBookings();
  return null;
};

const joinBooking = async (bookingId, userId, attendanceStatus = "confirmed") => {
  const { data: existingPlayer, error: existingError } = await supabase
    .from("booking_players")
    .select("id")
    .eq("booking_id", bookingId)
    .eq("user_id", userId)
    .maybeSingle();

  if (existingError) {
    alert("Error verificando invitación");
    return;
  }

  if (existingPlayer) {
    const { error: updateError } = await supabase
      .from("booking_players")
      .update({
        attendance_status: attendanceStatus,
      })
      .eq("id", existingPlayer.id);

    if (updateError) {
      alert("Error actualizando asistencia");
      return;
    }

    alert("Respuesta actualizada");
    setSelectedBooking(null);
    setScreen("home");
    return;
  }

  const { error } = await supabase
    .from("booking_players")
    .insert([
      {
        booking_id: bookingId,
        user_id: userId,
        team: "local",
        attendance_status: attendanceStatus,
      },
    ]);

  if (error) {
    if (error.code === "23505") {
      alert("Ya estás unido a este partido");
      return;
    }

    alert("Error uniéndose al partido");
    return;
  }

  alert("Respuesta guardada ⚽");
  setSelectedBooking(null);
  setScreen("home");
};

// "Mis partidos": los que organizo y los que juego.
const fetchMatches = async () => {
  const [creados, inscrito] = await Promise.all([
    supabase
      .from("matches")
      .select("*, match_participants ( id )")
      .eq("creator_id", user.id),
    supabase
      .from("match_participants")
      .select("matches ( *, match_participants ( id ) )")
      .eq("user_id", user.id),
  ]);

  if (creados.error || inscrito.error) {
    alert("Error cargando partidos");
    return;
  }

  setMatches(creados.data);
  setJoinedMatches(inscrito.data.map((fila) => fila.matches).filter(Boolean));
  setScreen("myMatches");
};

// Al volver del detalle se recarga la lista, por si cambió algo.
const volverDelDetalle = () => {
  if (detalleDesde === "myMatches") return fetchMatches();
  if (detalleDesde === "publicMatches") return fetchPublicMatches();
  setScreen("home");
};

// Devuelve un mensaje de error, o null si salió bien.
const leaveMatch = async () => {
  const { data, error } = await supabase
    .from("match_participants")
    .delete()
    .eq("match_id", selectedMatch.id)
    .eq("user_id", user.id)
    .select("id");

  // Sin permiso, Supabase no da error: simplemente no borra ninguna fila.
  if (error || data.length === 0) return "No pudimos sacarte del partido. Inténtalo más tarde.";

  await fetchParticipants(selectedMatch.id);
  return null;
};

// Usa la función cancelar_reserva (supabase/migraciones/002_salir_y_cancelar.sql).
const cancelBooking = async (reserva) => {
  const { error } = await supabase.rpc("cancelar_reserva", { p_reserva: reserva.id });
  if (error) {
    // P0001 es el mensaje que escribe la propia función.
    return error.code === "P0001"
      ? error.message
      : "No pudimos cancelar la reserva. Inténtalo más tarde.";
  }
  await fetchMyBookings();
  return null;
};

 const openMatchDetail = async (match) => {
  setSelectedMatch(match);
  await fetchParticipants(match.id);
  setDetalleDesde(screen);
  setScreen("matchDetail");
};

const fetchPublicMatches = async () => {
  const { data, error } = await supabase
    .from("matches")
    .select(`
              *,
              match_participants (
                id
              )
            `)
    .eq("status", "active")
    .gte("match_date", fechaLocal(new Date())) // los que ya pasaron no se exploran
    .order("match_date", { ascending: true });

  if (error) {
    alert("Error cargando partidos");
    return;
  }

  setPublicMatches(data.filter((p) => estadoPartido(p) === "proximo"));
  setScreen("publicMatches");
};

  const joinMatch = async () => {
    // La pantalla pudo quedar abierta desde antes de que empezara.
    if (estadoPartido(selectedMatch) !== "proximo") {
      alert("Este partido ya comenzó.");
      return;
    }
    if (participants.length >= selectedMatch.max_players) {
  alert("Partido completo");
  return;
  }
  const { error } = await supabase
    .from("match_participants")
    .insert([
      {
        match_id: selectedMatch.id,
        user_id: user.id,
        status: "joined",
        team: "Sin equipo",
      },
    ]);



  if (error) {
  if (error.code === "23505") {
    alert("Ya estás unido a este partido");
    return;
  }

  alert("Error al unirse: " + error.message);
  return;
}

  alert("Te uniste al partido 🔥");
  await fetchParticipants(selectedMatch.id);
  };

// Las dos funciones de abajo usan supabase/migraciones/005_equipos_y_resultado.sql.
// Devuelven un mensaje de error, o null si salió bien. P0001 es el mensaje de la propia función.
const saveTeams = async (ajustes, equipos) => {
  const jugadores = Object.entries(equipos).flatMap(([team, puestos]) =>
    puestos.map((p, slot) => p && { id: p.id, team, slot }).filter(Boolean)
  );
  const { error } = await supabase.rpc("guardar_equipos", {
    p_partido: selectedMatch.id,
    p_ajustes: ajustes,
    p_jugadores: jugadores,
  });
  if (error) return error.code === "P0001" ? error.message : "No pudimos guardar los equipos. Inténtalo más tarde.";

  setSelectedMatch((m) => ({ ...m, team_setup: ajustes }));
  await fetchParticipants(selectedMatch.id);
  setScreen("matchDetail");
  return null;
};

const saveResult = async (local, visita) => {
  const { error } = await supabase.rpc("registrar_resultado", {
    p_partido: selectedMatch.id,
    p_local: local,
    p_visita: visita,
  });
  if (error) return error.code === "P0001" ? error.message : "No pudimos guardar el resultado. Inténtalo más tarde.";

  setSelectedMatch((m) => ({ ...m, score_local: local, score_visit: visita }));
  return null;
};

const fetchBookingParticipants = async (bookingId) => {
  const { data, error } = await supabase
    .from("booking_players")
    .select(`
      *,
      profiles (
        full_name
      )
    `)
    .eq("booking_id", bookingId);

  if (error) {
    alert("Error cargando participantes");
    return;
  }

  setBookingParticipants(data || []);
};

const fetchParticipants = async (matchId) => {
  const { data, error } = await supabase
    .from("match_participants")
    .select(`
              *,
              profiles (
                full_name,
                city,
                role
              )
            `)
    .eq("match_id", matchId);

  if (error) {
    alert("Error cargando participantes: " + error.message);
    return;
  }

  setParticipants(data);
};

if (!sesionLista) {
  return <div className="min-h-screen bg-[#0b0a08]" />;
}

if (!user) {
  const { partido, reserva } = leerInvitacion();
  let aviso = "";
  if (ENLACE_VENCIDO) aviso = "El enlace del correo venció o ya se usó. Pide uno nuevo.";
  else if (partido || reserva) aviso = "Te invitaron a jugar. Entra o crea tu cuenta para ver el partido.";
  return <Acceso onEntrar={handleLogin} onCrear={handleRegister} onRecuperar={handleRecover} aviso={aviso} />;
}

if (recuperando) return <ClaveNueva onGuardar={saveNewPassword} />;

 const esAdmin = profile?.role === "venue_admin";
 const zona = zonaElegida
  ? { ...zonaElegida, elegida: true }
  : { ciudad: profile?.city || "Temuco", punto: null, elegida: false };
 // Solicitudes que todavía se pueden responder.
 const solicitudes = (panel?.reservas ?? []).filter(
  (r) => r.status === "pending" && !yaEmpezo(r.booking_date, r.start_time)
 );

 // Botones de la barra de abajo, iguales en toda la app.
 const navegacion = {
  onInicio: () => setScreen("home"),
  onExplorar: fetchPublicMatches,
  onPartidos: fetchMatches,
  onReservas: fetchMyBookings,
  onPerfil: openProfile,
  // Solo administrador
  esAdmin,
  solicitudes: solicitudes.length,
  onSolicitudes: () => setScreen("bookingRequests"),
  onAgenda: () => setScreen("calendar"),
  onCanchas: () => setScreen("myCourts"),
 };

 // Todas las pantallas con sesión iniciada. La barra de abajo se agrega
 // una sola vez, al final de App.
 const renderPantalla = () => {
 if (screen === "createMatch") {
  return (
    <CrearPartido
      lugarInicial={lugarNuevo}
      ciudadInicial={profile?.city}
      onVolver={() => setScreen("home")}
      onPublicar={handleCreateMatch}
      navegacion={navegacion}
    />
  );
}

 if (screen === "myMatches") {
  return (
    <MisPartidos
      organizo={matches}
      juego={joinedMatches}
      usuarioId={user.id}
      pestana={pestanaPartidos}
      onPestana={setPestanaPartidos}
      onVolver={() => setScreen("home")}
      onAbrir={openMatchDetail}
      onCrear={() => openCreateMatch()}
      onExplorar={fetchPublicMatches}
    />
  );
}

if (screen === "publicMatches") {
  return (
    <Explorar
      partidos={publicMatches}
      usuarioId={user.id}
      onVolver={() => setScreen("home")}
      onAbrir={openMatchDetail}
      onCrear={() => openCreateMatch()}
    />
  );
}

if (screen === "matchDetail" && selectedMatch) {
  return (
    <DetallePartido
      key={selectedMatch.id}
      partido={selectedMatch}
      participantes={participants}
      usuarioId={user.id}
      onVolver={volverDelDetalle}
      onUnirme={joinMatch}
      onSalir={leaveMatch}
      onGestionar={() => setScreen("matchTeams")}
      onRegistrar={saveResult}
    />
  );
}

if (screen === "matchTeams" && selectedMatch) {
  return (
    <GestionEquipos
      partido={selectedMatch}
      participantes={participants}
      onGuardar={saveTeams}
      onVolver={() => setScreen("matchDetail")}
    />
  );
}

 if (screen === "profile" && profile) {
  return (
    <MiPerfil
      perfil={profile}
      correo={user.email}
      onGuardar={updateProfile}
      onCerrarSesion={handleLogout}
      onVolver={() => setScreen("home")}
    />
  );
}

if (screen === "myVenue") {
  return (
    <MiRecinto
      key={myVenue?.id ?? "nuevo"}
      recinto={myVenue}
      ciudadInicial={profile?.city}
      onGuardar={saveVenue}
      onUbicar={locateVenue}
      onVolver={() => setScreen("home")}
    />
  );
}

if (screen === "myCourts") {
  return (
    <MisCanchas
      recinto={panel?.recinto}
      canchas={panel?.canchas ?? []}
      cargando={!panel}
      onGuardar={saveCourt}
      onVolver={() => setScreen("home")}
      onMiRecinto={openMyVenue}
    />
  );
}

if (screen === "bookingRequests") {
  return (
    <Solicitudes
      solicitudes={solicitudes}
      cargando={!panel}
      onResponder={updateBookingStatus}
      onVolver={() => setScreen("home")}
      onAgenda={navegacion.onAgenda}
    />
  );
}

if (screen === "calendar") {
  return (
    <Agenda
      canchas={panel?.canchas ?? []}
      reservas={panel?.reservas ?? []}
      cargando={!panel}
      diasAtras={DIAS_AGENDA}
      onVolver={() => setScreen("home")}
      onAgregarCancha={navegacion.onCanchas}
    />
  );
}

if (screen === "bookingCreate" && selectedCourt) {
  return (
    <ReservarCancha
      cancha={selectedCourt}
      cargarAgenda={cargarAgenda}
      onReservar={requestBookingSlot}
      onVolver={() => setScreen("venueCourts")}
    />
  );
}

if (screen === "myBookings") {
  return (
    <MisReservas
      reservas={myBookings}
      usuarioId={user.id}
      onVolver={() => setScreen("home")}
      onAbrir={openBookingField}
      onCancelar={cancelBooking}
      onBuscarCancha={fetchAvailableVenues}
    />
  );
}

if (screen === "bookingField" && selectedBooking) {
const playersPerTeam = selectedBooking.players_per_team || 7;
const totalPlayers = playersPerTeam * 2;

const localPositions = [
  { top: "88%", left: "50%" },
  { top: "72%", left: "30%" },
  { top: "72%", left: "70%" },
  { top: "58%", left: "18%" },
  { top: "58%", left: "42%" },
  { top: "58%", left: "58%" },
  { top: "58%", left: "82%" },
];

const visitPositions = [
  { top: "12%", left: "50%" },
  { top: "28%", left: "30%" },
  { top: "28%", left: "70%" },
  { top: "42%", left: "18%" },
  { top: "42%", left: "42%" },
  { top: "42%", left: "58%" },
  { top: "42%", left: "82%" },
];

const confirmedParticipants = bookingParticipants.filter(
  (player) => player.attendance_status === "confirmed" || !player.attendance_status
);

const localPlayers = confirmedParticipants.filter(
  (player) => player.team === "local"
);

const visitPlayers = confirmedParticipants.filter(
  (player) => player.team === "visit"
);

const localFieldPlayers = localPositions.map((position, index) => {
  const player = localPlayers[index];

  return {
    name: player?.profiles?.full_name || "Disponible",
    isEmpty: !player,
    ...position,
  };
});

const visitFieldPlayers = visitPositions.map((position, index) => {
  const player = visitPlayers[index];

  return {
    name: player?.profiles?.full_name || "Disponible",
    isEmpty: !player,
    ...position,
  };
});

const joinedPlayers = localPlayers.length + visitPlayers.length;
const missingPlayers = totalPlayers - joinedPlayers;

const renderPlayer = (player, index) => (
  <div
    key={index}
    className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
    style={{ top: player.top, left: player.left }}
  >
    <div
      className={`w-12 h-12 rounded-full border-4 mx-auto flex items-center justify-center font-bold ${
        player.isEmpty
          ? "bg-zinc-700 border-zinc-500 text-zinc-300"
          : "bg-yellow-500 border-yellow-200 text-black"
      }`}
    >
      {player.isEmpty ? "+" : "👤"}
    </div>

    <p className="text-xs mt-1 text-white font-semibold">
      {player.name}
    </p>
  </div>
);

  const inviteLink =
  `${window.location.origin}?joinBooking=${selectedBooking.id}`;

  const copyInviteLink = async () => {
    await navigator.clipboard.writeText(inviteLink);

    alert("Link copiado 📋");
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-white px-4 py-6">
      <div className="max-w-5xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-yellow-500">
              Partido reservado
            </h1>
            <p className="text-zinc-400 mt-1">
              {selectedBooking.courts?.name} · {selectedBooking.booking_date}
            </p>
          </div>

          <button
            onClick={() => setScreen("myBookings")}
            className="bg-zinc-800 border border-zinc-700 px-5 py-3 rounded-2xl"
          >
            Volver
          </button>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5 mb-6">
          <div className="grid md:grid-cols-3 gap-4 text-center">
            <div>
              <p className="text-zinc-400 text-sm">
                Cancha
              </p>

              <p className="font-bold text-yellow-500">
                {selectedBooking.courts?.name}
              </p>
            </div>

            <div>
              <p className="text-zinc-400 text-sm">
                Fecha
              </p>

              <p className="font-bold">
                {selectedBooking.booking_date}
              </p>
            </div>

            <div>
              <p className="text-zinc-400 text-sm">
                Hora
              </p>

              <p className="font-bold">
                {selectedBooking.start_time.slice(0,5)}
                {" - "}
                {selectedBooking.end_time.slice(0,5)}
              </p>
            </div>
          </div>
        </div>
        <div className="mt-5 flex justify-center">
          <button
            onClick={copyInviteLink}
            className="bg-yellow-500 text-black font-bold px-6 py-3 rounded-2xl"
          >
            🔗 Copiar invitación
          </button>
        </div>

        <div className="grid md:grid-cols-3 gap-4 text-center mb-6">
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-green-500 font-black text-xl">
              Local
            </p>
            <p className="text-2xl font-bold">
              {localPlayers.length} / {playersPerTeam}
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-yellow-500 font-black text-xl">
              Faltan
            </p>
            <p className="text-2xl font-bold">
              {missingPlayers}
            </p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
            <p className="text-red-500 font-black text-xl">
              Visita
            </p>
            <p className="text-2xl font-bold">
              {visitPlayers.length} / {playersPerTeam}
            </p>
          </div>
        </div>  

        <div className="flex items-center justify-center gap-8 mb-6">
          <h2 className="text-3xl font-black text-green-500">
            Local
          </h2>

          <div className="w-20 h-20 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-3xl font-black">
            VS
          </div>

          <h2 className="text-3xl font-black text-red-500">
            Visita
          </h2>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-5">

          <div className="relative h-[700px] rounded-3xl overflow-hidden bg-green-600 border-4 border-green-300">

            <div className="absolute inset-6 border-2 border-green-200 rounded-2xl"></div>

            <div className="absolute top-1/2 left-0 right-0 border-t-2 border-green-200"></div>

            <div className="absolute top-1/2 left-1/2 w-32 h-32 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-green-200"></div>

            <div className="absolute top-6 left-1/2 w-40 h-24 -translate-x-1/2 border-2 border-green-200"></div>

            <div className="absolute bottom-6 left-1/2 w-40 h-24 -translate-x-1/2 border-2 border-green-200"></div>

            {localFieldPlayers.map(renderPlayer)}
            {visitFieldPlayers.map(renderPlayer)}

          </div>

        </div>
      </div>
    </div>
  );
}

if (screen === "searchVenues") {
  return (
    <BuscarCancha
      recintos={mapVenues}
      zona={zona}
      onVolver={() => setScreen("home")}
      onVerCanchas={openVenueCourts}
      onCrearPartido={openCreateMatch}
    />
  );
}

if (screen === "venueCourts" && selectedVenue) {
  return (
    <CanchasRecinto
      recinto={selectedVenue}
      canchas={venueCourts}
      onVolver={() => setScreen("searchVenues")}
      onReservar={openBookingRequest}
    />
  );
}

  if (!esAdmin) {
    return (
      <HomeJugador
        partidos={homeMatches}
        zona={zona}
        onZona={setZonaElegida}
        recintos={mapVenues}
        onVerRecinto={openVenueCourts}
        cargando={homeLoading}
        onCrearPartido={openCreateMatch}
        navegacion={navegacion}
        onAbrirPartido={openMatchDetail}
        onBuscarCancha={fetchAvailableVenues}
        onCerrarSesion={handleLogout}
      />
    );
  }

  return (
    <InicioAdmin
      perfil={profile}
      panel={panel}
      solicitudes={solicitudes}
      onResponder={updateBookingStatus}
      onMiRecinto={openMyVenue}
      navegacion={navegacion}
      onCerrarSesion={handleLogout}
    />
  );
 };

 // El inicio del jugador y "Crear partido" ya traen su propia barra. "Gestión de
 // equipos" no lleva, para no salir de ahí sin guardar.
 const traeSuBarra = (screen === "home" && !esAdmin) || screen === "createMatch" || screen === "matchTeams";
 if (traeSuBarra) return renderPantalla();

 const secciones = {
  home: "inicio",
  publicMatches: "explorar",
  myMatches: "partidos",
  myBookings: "reservas",
  bookingField: "reservas",
  profile: "perfil",
  bookingRequests: "solicitudes",
  calendar: "agenda",
  myCourts: "canchas",
 };
 const activo = secciones[screen === "matchDetail" ? detalleDesde : screen] ?? null;

 return (
  <>
    {/* Espacio para que la barra no tape el final de la pantalla */}
    <div className="bg-[#0b0a08] pb-24">{renderPantalla()}</div>
    <BarraInferior activo={activo} navegacion={navegacion} />
  </>
 );
}

export default App;
