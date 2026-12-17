import { useState, useEffect } from "react";
import { supabase } from "./lib/supabaseClient";
import { chileRegions } from "./data/chileCities";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [cityProfile, setCityProfile] = useState("");
  const [role, setRole] = useState("player");
  const [region, setRegion] = useState("");

  const [venueName, setVenueName] = useState("");
  const [venueAddress, setVenueAddress] = useState("");
  const [venuePhone, setVenuePhone] = useState("");
  const [venueDescription, setVenueDescription] = useState("");

  const [courtName, setCourtName] = useState("");
  const [courtSport, setCourtSport] = useState("");
  const [courtSurface, setCourtSurface] = useState("");
  const [courtCapacity, setCourtCapacity] = useState("");
  const [courtPrice, setCourtPrice] = useState("");
  const [courts, setCourts] = useState([]);
  const [bookings, setBookings] = useState([]);

  const [calendarStartDate, setCalendarStartDate] = useState("");
  const [calendarBookings, setCalendarBookings] = useState([]);
  const [courtSchedule, setCourtSchedule] = useState([]);
  const [scheduleDate, setScheduleDate] = useState("");
  const [myBookings, setMyBookings] = useState([]);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [bookingParticipants, setBookingParticipants] = useState([]);
  const [bookingPlayers, setBookingPlayers] = useState([]);
  
  const [availableCourts, setAvailableCourts] = useState([]);
  const [availableVenues, setAvailableVenues] = useState([]);
  const [selectedVenue, setSelectedVenue] = useState(null);
  const [venueCourts, setVenueCourts] = useState([]);

  const [selectedCourt, setSelectedCourt] = useState(null);
  const [bookingDate, setBookingDate] = useState("");
  const [bookingStartTime, setBookingStartTime] = useState("");
  const [bookingEndTime, setBookingEndTime] = useState("");
  const [bookingCalendarStartDate, setBookingCalendarStartDate] = useState("");
  const [bookingCalendarBookings, setBookingCalendarBookings] = useState([]);

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [screen, setScreen] = useState("home");
  const [authMode, setAuthMode] = useState("login");

  const [sport, setSport] = useState("");
  const [city, setCity] = useState("");
  const [locationText, setLocationText] = useState("");
  const [matchDate, setMatchDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [maxPlayers, setMaxPlayers] = useState("");
  const [description, setDescription] = useState("");
  const [matches, setMatches] = useState([]);
  const [publicMatches, setPublicMatches] = useState([]);
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [participants, setParticipants] = useState([]);

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUser(data.user);

      if (data.user) {
        await fetchProfile(data.user.id);
        const params = new URLSearchParams(window.location.search);

        const bookingId = params.get("joinBooking");

        if (bookingId) {
          await joinBooking(
            bookingId,
            data.user.id
          );
        
        window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    };

    getUser();
  }, []);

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

  const updateProfile = async () => {
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName,
      phone: phone,
      city: cityProfile,
      role: role,
    })
    .eq("id", user.id);

  if (error) {
    alert("Error actualizando perfil: " + error.message);
    return;
  }

  await fetchProfile(user.id);
  alert("Perfil actualizado 🔥");
  await fetchCourts();
};

  const openProfile = () => {
    setFullName(profile?.full_name || "");
    setPhone(profile?.phone || "");
    setCityProfile(profile?.city || "");
    const foundRegion = chileRegions.find((item) =>
      item.cities.includes(profile?.city)
    );

    setRegion(foundRegion?.region || "");
    setRole(profile?.role || "player");
    setScreen("profile");
  };

  const handleRegister = async () => {
    if (!fullName || !phone || !cityProfile) {
      alert("Completa nombre, teléfono y ciudad");
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      alert("Error: " + error.message);
      return;
    }

    const newUser = data.user;

    const { error: profileError } = await supabase.from("profiles").insert([
      {
        id: newUser.id,
        full_name: fullName,
        phone: phone,
        city: cityProfile,
        role: role,
      },
    ]);

    if (profileError) {
      alert("Error guardando perfil: " + profileError.message);
      return;
    }

    setUser(newUser);
    await fetchProfile(newUser.id);
    alert("Usuario y perfil creados 🔥");
  };

  const handleLogin = async () => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert("Error login: " + error.message);
      return;
    }

    setUser(data.user);
    await fetchProfile(data.user.id);
    alert("Sesión iniciada 🔥");
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setScreen("home");
  };
  

  const handleCreateMatch = async () => {
    if (!sport || !city || !matchDate || !startTime || !endTime || !maxPlayers) {
      alert("Completa los campos obligatorios");
      return;
    }

    const inviteCode = crypto.randomUUID().slice(0, 8);

    const { error } = await supabase.from("matches").insert([
      {
        creator_id: user.id,
        sport: sport,
        city: city,
        location_text: locationText,
        match_date: matchDate,
        start_time: startTime,
        end_time: endTime,
        max_players: Number(maxPlayers),
        description: description,
        invite_code: inviteCode,
        status: "active",
      },
    ]);


    if (error) {
      alert("Error creando partido: " + error.message);
      return;
    }

    alert("Partido creado correctamente 🔥");
    setScreen("home");

    setSport("");
    setCity("");
    setLocationText("");
    setMatchDate("");
    setStartTime("");
    setEndTime("");
    setMaxPlayers("");
    setDescription("");
  };


  const saveVenue = async () => {

  if (!venueName || !cityProfile) {
    alert("Completa nombre y comuna");
    return;
  }

  const { error } = await supabase
    .from("venues")
    .insert([
      {
        owner_id: user.id,
        name: venueName,
        city: cityProfile,
        address: venueAddress,
        phone: venuePhone,
        description: venueDescription,
        status: "active",
      },
    ]);

  if (error) {
    alert("Error guardando recinto: " + error.message);
    return;
  }

  alert("Recinto guardado 🔥");

  setScreen("home");

  setVenueName("");
  setVenueAddress("");
  setVenuePhone("");
  setVenueDescription("");
  };

  const saveCourt = async () => {

  const { data: venueData } = await supabase
    .from("venues")
    .select("*")
    .eq("owner_id", user.id)
    .single();

  if (!venueData) {
    alert("Primero debes crear un recinto");
    return;
  }

  const { error } = await supabase
    .from("courts")
    .insert([
      {
        venue_id: venueData.id,
        name: courtName,
        sport: courtSport,
        surface_type: courtSurface,
        capacity: Number(courtCapacity),
        price_per_hour: Number(courtPrice),
        is_active: true,
      },
    ]);

  if (error) {
    alert("Error guardando cancha: " + error.message);
    return;
  }

  alert("Cancha creada 🔥");

  setCourtName("");
  setCourtSport("");
  setCourtSurface("");
  setCourtCapacity("");
  setCourtPrice("");

  setScreen("home");
};

const fetchCourts = async () => {
  const { data: venueData } = await supabase
    .from("venues")
    .select("*")
    .eq("owner_id", user.id)
    .single();

  if (!venueData) {
    alert("Primero debes crear un recinto");
    return;
  }

  const { data, error } = await supabase
    .from("courts")
    .select("*")
    .eq("venue_id", venueData.id)
    .order("created_at", { ascending: false });

  if (error) {
    alert("Error cargando canchas: " + error.message);
    return;
  }

  setCourts(data);
  setScreen("myCourts");
};

const fetchPendingBookings = async () => {
  const { data, error } = await supabase
    .from("bookings")
    .select(`
        *,
        courts (
          name,
          sport,
          venues (
            name
          )
        ),
        profiles!bookings_user_id_fkey (
          full_name,
          phone,
          city
        )
      `)
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    alert("Error cargando reservas: " + error.message);
    return;
  }

  setBookings(data);
  setScreen("bookingRequests");
};

const formatDate = (date) => {
  return date.toISOString().split("T")[0];
};

const getMonday = (date) => {
  const d = new Date(date);

  const day = d.getDay();

  const diff =
    day === 0
      ? -6
      : 1 - day;

  d.setDate(d.getDate() + diff);

  return d;
};

const addDays = (date, days) => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

const calendarHours = Array.from({ length: 17 }, (_, i) => i + 8);

const fetchCalendarBookings = async (startDateValue) => {
  const start = new Date(startDateValue);
  const end = addDays(start, 4);

  const { data, error } = await supabase
    .from("bookings")
    .select(`
      *,
      courts (
        name,
        sport,
        venues (
          name,
          owner_id
        )
      ),
      profiles!bookings_user_id_fkey (
        full_name,
        phone,
        city
      )
    `)
    .eq("status", "confirmed")
    .gte("booking_date", formatDate(start))
    .lte("booking_date", formatDate(end))
    .order("start_time", { ascending: true });

  if (error) {
    alert("Error cargando calendario: " + error.message);
    return;
  }

  const onlyMyBookings = data.filter(
    (booking) => booking.courts?.venues?.owner_id === user.id
  );

  setCalendarBookings(onlyMyBookings);
};


const fetchCourtSchedule = async (courtId, dateValue) => {

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("court_id", courtId)
    .eq("booking_date", dateValue)
    .in("status", ["pending", "confirmed"]);

  if (error) {
    alert("Error cargando agenda");
    return;
  }

  const hours = [];

  for (let hour = 8; hour <= 23; hour++) {

    const formattedHour =
      hour.toString().padStart(2, "0") + ":00:00";

    const occupied = data.some(
      (booking) => booking.start_time === formattedHour
    );

    hours.push({
      hour: formattedHour,
      occupied,
    });
  }

  setCourtSchedule(hours);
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

const updateBookingStatus = async (bookingId, newStatus) => {
  const { error } = await supabase
    .from("bookings")
    .update({ status: newStatus })
    .eq("id", bookingId);

  if (error) {
    alert("Error actualizando reserva: " + error.message);
    return;
  }

  alert(
    newStatus === "confirmed"
      ? "Reserva aprobada 🔥"
      : "Reserva rechazada"
  );

  await fetchPendingBookings();
};

const fetchAvailableCourts = async () => {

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
    .eq("is_active", true)
    .order("created_at", { ascending: false });

  if (error) {
    alert("Error cargando canchas: " + error.message);
    return;
  }

  setAvailableCourts(data);
  setScreen("searchCourts");
};

const fetchAvailableVenues = async () => {
  const { data, error } = await supabase
    .from("venues")
    .select("*")
    .eq("status", "active")
    .order("created_at", { ascending: false });

  if (error) {
    alert("Error cargando recintos: " + error.message);
    return;
  }

  setAvailableVenues(data);
  setScreen("searchVenues");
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
    .order("created_at", { ascending: false });

  if (error) {
    alert("Error cargando canchas del recinto");
    return;
  }

  setVenueCourts(data);
  setScreen("venueCourts");
};

const openBookingRequest = async (court) => {
  const monday = getMonday(new Date());
  const mondayString = formatDate(monday);

  setSelectedCourt(court);
  setBookingCalendarStartDate(mondayString);
  setBookingCalendarBookings([]);

  await fetchBookingCalendar(court.id, mondayString);

  setScreen("bookingCreate");
};

const fetchBookingCalendar = async (courtId, startDateValue) => {
  const start = new Date(startDateValue);
  const end = addDays(start, 6);

  const { data, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("court_id", courtId)
    .gte("booking_date", formatDate(start))
    .lte("booking_date", formatDate(end))
    .in("status", ["pending", "confirmed"]);

  if (error) {
    alert("Error cargando agenda");
    return;
  }

  setBookingCalendarBookings(data);
};

const saveBookingRequest = async () => {
  if (!selectedCourt || !bookingDate || !bookingStartTime || !bookingEndTime) {
    alert("Completa fecha y horario");
    return;
  }

  const timeToMinutes = (time) => {
    const [hours, minutes] = time.split(":").map(Number);
    return hours * 60 + minutes;
  };

  const newStart = timeToMinutes(bookingStartTime);
  const newEnd = timeToMinutes(bookingEndTime);

  if (newEnd <= newStart) {
    alert("La hora de término debe ser mayor que la hora de inicio");
    return;
  }

  const { data: existingBookings, error: bookingCheckError } = await supabase
    .from("bookings")
    .select("*")
    .eq("court_id", selectedCourt.id)
    .eq("booking_date", bookingDate)
    .in("status", ["pending", "confirmed"]);

  if (bookingCheckError) {
    alert("Error verificando disponibilidad");
    return;
  }

  const hasConflict = existingBookings.some((booking) => {
    const existingStart = timeToMinutes(booking.start_time);
    const existingEnd = timeToMinutes(booking.end_time);

    return newStart < existingEnd && newEnd > existingStart;
  });

  if (hasConflict) {
    alert("Horario no disponible 🚫");
    return;
  }

  const { error } = await supabase.from("bookings").insert([
    {
      court_id: selectedCourt.id,
      user_id: user.id,
      match_id: null,
      booking_date: bookingDate,
      start_time: bookingStartTime,
      end_time: bookingEndTime,
      status: "pending",
      price_total: selectedCourt.price_per_hour,
      payment_status: "unpaid",
    },
  ]);

  if (error) {
    alert("Error solicitando reserva: " + error.message);
    return;
  }

  alert("Reserva solicitada 🔥");
  setScreen("home");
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

const requestBookingSlot = async (dateValue, startHour) => {
  const startTime = `${String(startHour).padStart(2, "0")}:00:00`;
  const endHour = startHour + 1;
  const endTime =
    endHour === 24
      ? "00:00:00"
      : `${String(endHour).padStart(2, "0")}:00:00`;

  const { error } = await supabase.from("bookings").insert([
    {
      court_id: selectedCourt.id,
      user_id: user.id,
      match_id: null,
      booking_date: dateValue,
      start_time: startTime,
      end_time: endTime,
      status: "pending",
      price_total: selectedCourt.price_per_hour,
      payment_status: "unpaid",
    },
  ]);

  if (error) {
    alert("Error solicitando reserva: " + error.message);
    return;
  }

  alert("Reserva solicitada 🔥");

  await fetchBookingCalendar(selectedCourt.id, bookingCalendarStartDate);
  setScreen("home");
};

const fetchMatches = async () => {
const { data, error } = await supabase
    .from("matches")
    .select("*")
    .eq("creator_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    alert("Error cargando partidos");
    return;
  }

  setMatches(data);
  setScreen("myMatches");
  };

 const openMatchDetail = async (match) => {
  setSelectedMatch(match);
  await fetchParticipants(match.id);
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
    .order("created_at", { ascending: false });

  if (error) {
    alert("Error cargando partidos");
    return;
  }

  setPublicMatches(data);
  setScreen("publicMatches");
};

  const joinMatch = async () => {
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

const assignTeams = async () => {
  if (participants.length === 0) {
    alert("No hay participantes para asignar");
    return;
  }

  for (let i = 0; i < participants.length; i++) {
    const team = i % 2 === 0 ? "local" : "visit";

    const { error } = await supabase
      .from("match_participants")
      .update({ team: team })
      .eq("id", participants[i].id);

    if (error) {
      alert("Error asignando equipos: " + error.message);
      return;
    }
  }

  await fetchParticipants(selectedMatch.id);
  alert("Equipos asignados 🔥");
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

 if (!user) {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-10 flex items-center">
      <div className="max-w-md mx-auto w-full">
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-yellow-500">
            LT Sport
          </h1>

          <p className="text-zinc-400 mt-3">
            Organiza partidos, conecta jugadores y vive el deporte local.
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-3xl p-6">
          <div className="grid grid-cols-2 gap-3 mb-6">
            <button
              onClick={() => setAuthMode("login")}
              className={`py-3 rounded-2xl font-bold transition ${
                authMode === "login"
                  ? "bg-yellow-500 text-black"
                  : "bg-zinc-800 text-white"
              }`}
            >
              Iniciar sesión
            </button>

            <button
              onClick={() => setAuthMode("register")}
              className={`py-3 rounded-2xl font-bold transition ${
                authMode === "register"
                  ? "bg-yellow-500 text-black"
                  : "bg-zinc-800 text-white"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          <input
            type="email"
            placeholder="Correo electrónico"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <input
            type="password"
            placeholder="Contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          {authMode === "register" && (
            <>
              <div className="border-t border-zinc-800 my-5"></div>

              <p className="text-sm text-zinc-400 mb-3">
                Datos para crear cuenta
              </p>

              <input
                type="text"
                placeholder="Nombre completo"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
              />

              <input
                type="text"
                placeholder="Teléfono"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
              />

              <select
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value);
                  setCityProfile("");
                }}
                className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
              >
                <option value="">Selecciona región</option>

                {chileRegions.map((item) => (
                  <option key={item.region} value={item.region}>
                    {item.region}
                  </option>
                ))}
              </select>

              <select
                value={cityProfile}
                onChange={(e) => setCityProfile(e.target.value)}
                className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
              >
                <option value="">Selecciona comuna</option>

                {chileRegions
                  .find((item) => item.region === region)
                  ?.cities.map((city) => (
                    <option key={city} value={city}>
                      {city}
                    </option>
                  ))}
              </select>

              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-6"
              >
                <option value="player">Jugador</option>
                <option value="venue_admin">Administrador de cancha</option>
              </select>

              <button
                onClick={handleRegister}
                className="w-full bg-yellow-500 text-black font-bold py-3 rounded-2xl"
              >
                Crear cuenta
              </button>
            </>
          )}

          {authMode === "login" && (
            <button
              onClick={handleLogin}
              className="w-full bg-yellow-500 text-black font-bold py-3 rounded-2xl"
            >
              Iniciar sesión
            </button>
          )}
        </div>

        <p className="text-center text-xs text-zinc-600 mt-6">
          LT Sport · Deportes locales en equipo
        </p>
      </div>
    </div>
  );
}

 if (screen === "createMatch") {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">
      <div className="max-w-md mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Crear partido
          </h1>

          <p className="text-zinc-400 mt-2">
            Organiza un encuentro deportivo con tu comunidad.
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">

        <div className="grid grid-cols-2 gap-3 mb-6">

            <button
              onClick={() => setAuthMode("login")}
              className={`py-3 rounded-2xl font-bold transition ${
                authMode === "login"
                  ? "bg-yellow-500 text-black"
                  : "bg-zinc-800 text-white"
              }`}
            >
              Iniciar sesión
            </button>

            <button
              onClick={() => setAuthMode("register")}
              className={`py-3 rounded-2xl font-bold transition ${
                authMode === "register"
                  ? "bg-yellow-500 text-black"
                  : "bg-zinc-800 text-white"
              }`}
            >
              Crear cuenta
            </button>

          </div>

          <input
            placeholder="Deporte (Ej: Fútbol 7)"
            value={sport}
            onChange={(e) => setSport(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <input
            placeholder="Ciudad"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <input
            placeholder="Lugar / Cancha"
            value={locationText}
            onChange={(e) => setLocationText(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <input
            type="date"
            value={matchDate}
            onChange={(e) => setMatchDate(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <div className="grid grid-cols-2 gap-4 mb-4">

            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700"
            />

            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700"
            />

          </div>

          <input
            type="number"
            placeholder="Máximo jugadores"
            value={maxPlayers}
            onChange={(e) => setMaxPlayers(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <textarea
            placeholder="Descripción"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-6"
          />

          <button
            onClick={handleCreateMatch}
            className="w-full bg-yellow-500 text-black font-bold py-3 rounded-2xl"
          >
            Guardar partido
          </button>

          <button
            onClick={() => setScreen("home")}
            className="w-full mt-4 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
          >
            Volver
          </button>

        </div>
      </div>
    </div>
  );
}

 if (screen === "myMatches") {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">

      <div className="max-w-md mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Mis partidos
          </h1>

          <p className="text-zinc-400 mt-2">
            Gestiona los partidos que has creado.
          </p>
        </div>

        {matches.length === 0 ? (

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-center">

            <p className="text-zinc-400">
              No tienes partidos creados
            </p>

          </div>

        ) : (

          <div className="space-y-4">

            {matches.map((match) => {

              const currentPlayers =
                match.match_participants?.length || 0;

              const isMatchFull =
                currentPlayers >= match.max_players;

              return (

                <div
                  key={match.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5"
                >

                  <div className="flex justify-between items-start gap-4">

                    <div>

                      <h3 className="text-xl font-bold text-yellow-500">
                        {match.sport}
                      </h3>

                      <p className="text-zinc-400 mt-1">
                        {match.city}
                      </p>

                    </div>

                    <span
                      className={`text-xs px-3 py-1 rounded-full ${
                        isMatchFull
                          ? "bg-red-600 text-white"
                          : "bg-yellow-500 text-black"
                      }`}
                    >
                      {isMatchFull ? "Completo" : "Disponible"}
                    </span>

                  </div>

                  <div className="mt-4 space-y-2 text-sm text-zinc-300">

                    <p>📍 {match.location_text}</p>

                    <p>📅 {match.match_date}</p>

                    <p>⏰ {match.start_time}</p>

                    <p>
                      👥 {currentPlayers} / {match.max_players}
                    </p>

                  </div>

                  <button
                    onClick={() => openMatchDetail(match)}
                    className="w-full mt-5 bg-yellow-500 text-black font-bold py-3 rounded-2xl"
                  >
                    Ver detalle
                  </button>

                </div>

              );
            })}

          </div>

        )}

        <button
          onClick={() => setScreen("home")}
          className="w-full mt-6 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
        >
          Volver
        </button>

      </div>

    </div>
  );
}

if (screen === "publicMatches") {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">
      <div className="max-w-md mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Explorar partidos
          </h1>
          <p className="text-zinc-400 mt-2">
            Encuentra partidos disponibles en tu comunidad.
          </p>
        </div>

        {publicMatches.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-center">
            <p className="text-zinc-400">No hay partidos disponibles</p>
          </div>
        ) : (
          <div className="space-y-4">
            {publicMatches.map((match) => {
              const currentPlayers = match.match_participants.length;
              const isMatchFull = currentPlayers >= match.max_players;

              return (
                <div
                  key={match.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5"
                >
                  <div className="flex justify-between items-start gap-4">
                    <div>
                      <h3 className="text-xl font-bold text-yellow-500">
                        {match.sport}
                      </h3>
                      <p className="text-zinc-300 mt-1">{match.city}</p>
                    </div>

                    <span
                      className={`text-xs px-3 py-1 rounded-full ${
                        isMatchFull
                          ? "bg-red-600 text-white"
                          : "bg-yellow-500 text-black"
                      }`}
                    >
                      {isMatchFull ? "Completo" : "Disponible"}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2 text-sm text-zinc-300">
                    <p>📍 {match.location_text}</p>
                    <p>📅 {match.match_date}</p>
                    <p>⏰ {match.start_time}</p>
                    <p>
                      👥 {currentPlayers} / {match.max_players} jugadores
                    </p>
                  </div>

                  <button
                    onClick={() => openMatchDetail(match)}
                    className="w-full mt-5 bg-yellow-500 text-black font-bold py-3 rounded-2xl"
                  >
                    Ver detalle
                  </button>
                </div>
              );
            })}
          </div>
        )}

        <button
          onClick={() => setScreen("home")}
          className="w-full mt-6 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
        >
          Volver
        </button>
      </div>
    </div>
  );
}

if (screen === "matchDetail" && selectedMatch) {

  const inviteLink = `https://ltsport.cl/match/${selectedMatch.invite_code}`;

  const availableSpots =
    selectedMatch.max_players - participants.length;

  const isFull = availableSpots <= 0;

  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">

      <div className="max-w-md mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Detalle del partido
          </h1>

          <p className="text-zinc-400 mt-2">
            Organiza y gestiona jugadores.
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-5">

          <div className="flex justify-between items-start">

            <div>
              <h2 className="text-2xl font-bold text-yellow-500">
                {selectedMatch.sport}
              </h2>

              <p className="text-zinc-400 mt-1">
                {selectedMatch.city}
              </p>
            </div>

            <span
              className={`text-xs px-3 py-1 rounded-full ${
                isFull
                  ? "bg-red-600 text-white"
                  : "bg-yellow-500 text-black"
              }`}
            >
              {isFull ? "Completo" : "Disponible"}
            </span>

          </div>

          <div className="mt-5 space-y-3 text-zinc-300">

            <p>📍 {selectedMatch.location_text}</p>

            <p>📅 {selectedMatch.match_date}</p>

            <p>
              ⏰ {selectedMatch.start_time} - {selectedMatch.end_time}
            </p>

            <p>
              👥 {participants.length} / {selectedMatch.max_players}
            </p>

            <p>
              🎟 Cupos disponibles: {availableSpots}
            </p>

            <p>
              📝 {selectedMatch.description}
            </p>

          </div>

        </div>

        <div className="grid grid-cols-2 gap-4 mb-6">

          {isFull ? (
            <button
              disabled
              className="bg-red-600 text-white py-3 rounded-2xl"
            >
              Partido completo
            </button>
          ) : (
            <button
              onClick={joinMatch}
              className="bg-yellow-500 text-black font-bold py-3 rounded-2xl"
            >
              Unirme
            </button>
          )}

          <button
            onClick={assignTeams}
            className="bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
          >
            Equipos
          </button>

        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-5">

          <h3 className="text-xl font-bold mb-4">
            Participantes
          </h3>

          {participants.length === 0 ? (
            <p className="text-zinc-400">
              Aún no hay participantes
            </p>
          ) : (
            <div className="space-y-3">

              {participants.map((participant) => (

                <div
                  key={participant.id}
                  className="bg-zinc-800 rounded-xl p-4"
                >

                  <p className="font-semibold text-yellow-500">
                    {participant.profiles?.full_name || "Usuario"}
                  </p>

                  <p className="text-sm text-zinc-400">
                    {participant.profiles?.city || "Sin ciudad"}
                  </p>

                  <div className="flex justify-between items-center mt-3">

                    <span className="text-sm">
                      {participant.team === "local"
                        ? "🏠 Local"
                        : participant.team === "visit"
                        ? "✈️ Visita"
                        : "⏳ Sin equipo"}
                    </span>

                    <span className="text-xs bg-zinc-700 px-2 py-1 rounded-full">
                      {participant.status}
                    </span>

                  </div>

                </div>

              ))}

            </div>
          )}

        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-5">

          <h3 className="text-lg font-bold mb-3">
            Link de invitación
          </h3>

          <div className="bg-zinc-800 p-3 rounded-xl text-sm break-all">
            {inviteLink}
          </div>

          <button
            onClick={() => {
              navigator.clipboard.writeText(inviteLink);
              alert("Link copiado 🔥");
            }}
            className="w-full mt-4 bg-yellow-500 text-black font-bold py-3 rounded-2xl"
          >
            Copiar link
          </button>

        </div>

        <button
          onClick={() => setScreen("publicMatches")}
          className="w-full bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
        >
          Volver
        </button>

      </div>
    </div>
  );
}

 if (screen === "profile") {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">
      <div className="max-w-md mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Mi perfil
          </h1>

          <p className="text-zinc-400 mt-2">
            Actualiza tus datos personales dentro de LT Sport.
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
          <input
            type="text"
            placeholder="Nombre completo"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <input
            type="text"
            placeholder="Teléfono"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <select
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setCityProfile("");
            }}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          >
            <option value="">Selecciona región</option>

            {chileRegions.map((item) => (
              <option key={item.region} value={item.region}>
                {item.region}
              </option>
            ))}
          </select>

          <select
            value={cityProfile}
            onChange={(e) => setCityProfile(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-6"
          >
            <option value="">Selecciona comuna</option>

            {chileRegions
              .find((item) => item.region === region)
              ?.cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
          </select>

          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-6"
          >

            <option value="player">
              Jugador
            </option>

            <option value="venue_admin">
              Administrador de cancha
            </option>

          </select>

          <button
            onClick={updateProfile}
            className="w-full bg-yellow-500 text-black font-bold py-3 rounded-2xl"
          >
            Guardar cambios
          </button>

          <button
            onClick={() => setScreen("home")}
            className="w-full mt-4 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
          >
            Volver
          </button>
        </div>
      </div>
    </div>
  );
}

if (screen === "myVenue") {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">

      <div className="max-w-md mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Mi recinto
          </h1>

          <p className="text-zinc-400 mt-2">
            Configura la información principal de tu recinto deportivo.
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">

          <input
            type="text"
            placeholder="Nombre recinto"
            value={venueName}
            onChange={(e) => setVenueName(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <select
            value={region}
            onChange={(e) => {
              setRegion(e.target.value);
              setCityProfile("");
            }}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          >
            <option value="">Selecciona región</option>

            {chileRegions.map((item) => (
              <option key={item.region} value={item.region}>
                {item.region}
              </option>
            ))}
          </select>

          <select
            value={cityProfile}
            onChange={(e) => setCityProfile(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          >
            <option value="">Selecciona comuna</option>

            {chileRegions
              .find((item) => item.region === region)
              ?.cities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
          </select>

          <input
            type="text"
            placeholder="Dirección"
            value={venueAddress}
            onChange={(e) => setVenueAddress(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <input
            type="text"
            placeholder="Teléfono contacto"
            value={venuePhone}
            onChange={(e) => setVenuePhone(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <textarea
            placeholder="Descripción"
            value={venueDescription}
            onChange={(e) => setVenueDescription(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-6"
          />

          <button
            onClick={saveVenue}
            className="w-full bg-yellow-500 text-black font-bold py-3 rounded-2xl"
          >
            Guardar recinto
          </button>

          <button
            onClick={() => setScreen("home")}
            className="w-full mt-4 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
          >
            Volver
          </button>

        </div>

      </div>

    </div>
  );
}

if (screen === "myCourts") {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">

      <div className="max-w-md mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Mis canchas
          </h1>

          <p className="text-zinc-400 mt-2">
            Agrega y administra tus canchas deportivas.
          </p>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">

          <input
            type="text"
            placeholder="Nombre cancha"
            value={courtName}
            onChange={(e) => setCourtName(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <select
            value={courtSport}
            onChange={(e) => setCourtSport(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          >
            <option value="">Selecciona deporte</option>
            <option value="Fútbol">Fútbol</option>
            <option value="Fútbol 7">Fútbol 7</option>
            <option value="Pádel">Pádel</option>
            <option value="Tenis">Tenis</option>
            <option value="Basketball">Basketball</option>
          </select>

          <select
            value={courtSurface}
            onChange={(e) => setCourtSurface(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          >
            <option value="">Tipo superficie</option>
            <option value="Sintético">Sintético</option>
            <option value="Cemento">Cemento</option>
            <option value="Pasto natural">Pasto natural</option>
            <option value="Madera">Madera</option>
          </select>

          <input
            type="number"
            placeholder="Capacidad jugadores"
            value={courtCapacity}
            onChange={(e) => setCourtCapacity(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
          />

          <input
            type="number"
            placeholder="Precio por hora"
            value={courtPrice}
            onChange={(e) => setCourtPrice(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-6"
          />

          <button
            onClick={saveCourt}
            className="w-full bg-yellow-500 text-black font-bold py-3 rounded-2xl"
          >
            Guardar cancha
          </button>

          <div className="mt-6 space-y-4">
            <h2 className="text-xl font-bold text-yellow-500">
              Canchas registradas
            </h2>

            {courts.length === 0 ? (
              <p className="text-zinc-400">
                Aún no tienes canchas creadas
              </p>
            ) : (
              courts.map((court) => (
                <div
                  key={court.id}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5"
                >

                  <h3 className="text-lg font-bold text-yellow-500">
                    {court.name}
                  </h3>

                  <p className="text-zinc-300 mt-2">
                    Deporte: {court.sport}
                  </p>

                  <p className="text-zinc-300">
                    Superficie: {court.surface_type}
                  </p>

                  <p className="text-zinc-300">
                    Capacidad: {court.capacity} jugadores
                  </p>

                  <p className="text-zinc-300">
                    Precio: ${court.price_per_hour} / hora
                  </p>

                </div>
              ))
            )}
          </div>

          <button
            onClick={() => setScreen("home")}
            className="w-full mt-4 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
          >
            Volver
          </button>

          <button
            onClick={() => setScreen("home")}
            className="w-full mt-4 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
          >
            Volver
          </button>

        </div>

      </div>

    </div>
    
  );
}

if (screen === "bookingRequests") {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">
      <div className="max-w-md mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Reservas pendientes
          </h1>

          <p className="text-zinc-400 mt-2">
            Revisa las solicitudes de reserva de tus canchas.
          </p>
        </div>

        {bookings.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-center">
            <p className="text-zinc-400">
              No tienes reservas pendientes
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5"
              >
                <h3 className="text-xl font-bold text-yellow-500">
                  {booking.courts?.name || "Cancha"}
                </h3>

                <p className="text-zinc-400 mt-1">
                  {booking.courts?.sport}
                </p>

                <div className="mt-4 space-y-2 text-sm text-zinc-300">
                  <p>🏟 Recinto: {booking.courts?.venues?.name || "Sin recinto"}</p>
                  <p>📅 Fecha: {booking.booking_date}</p>
                  <p>
                    ⏰ Hora: {booking.start_time} - {booking.end_time}
                  </p>
                  <p>
                    💰 Precio: ${booking.price_total}
                  </p>
                  <p>
                    👤 Jugador: {booking.profiles?.full_name || "Sin nombre"}
                  </p>
                  <p>
                    📞 Teléfono: {booking.profiles?.phone || "Sin teléfono"}
                  </p>
                  <p>
                    📍 Ciudad: {booking.profiles?.city || "Sin ciudad"}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-5">
                  <button
                    onClick={() => updateBookingStatus(booking.id, "confirmed")}
                    className="bg-yellow-500 text-black font-bold py-3 rounded-2xl"
                  >
                    Aprobar
                  </button>

                  <button
                    onClick={() => updateBookingStatus(booking.id, "rejected")}
                    className="bg-red-600 text-white font-bold py-3 rounded-2xl"
                  >
                    Rechazar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => setScreen("home")}
          className="w-full mt-6 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
        >
          Volver
        </button>
      </div>
    </div>
  );
}

if (screen === "searchCourts") {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">

      <div className="max-w-md mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Buscar cancha
          </h1>

          <p className="text-zinc-400 mt-2">
            Explora canchas deportivas disponibles.
          </p>
        </div>

        {availableCourts.length === 0 ? (

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-center">
            <p className="text-zinc-400">
              No hay canchas disponibles
            </p>
          </div>

        ) : (

          <div className="space-y-4">

            {availableCourts.map((court) => (

              <div
                key={court.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5"
              >

                <h2 className="text-xl font-bold text-yellow-500">
                  {court.name}
                </h2>

                <p className="text-zinc-400 mt-1">
                  {court.sport}
                </p>

                <div className="mt-4 space-y-2 text-sm text-zinc-300">

                  <p>
                    🏟 Recinto: {court.venues?.name}
                  </p>

                  <p>
                    📍 Ciudad: {court.venues?.city}
                  </p>

                  <p>
                    📌 Dirección: {court.venues?.address}
                  </p>

                  <p>
                    👥 Capacidad: {court.capacity}
                  </p>

                  <p>
                    ⚽ Superficie: {court.surface_type}
                  </p>

                  <p>
                    💰 ${court.price_per_hour} / hora
                  </p>

                </div>

                <button
                  onClick={() => openBookingRequest(court)}
                  className="w-full mt-5 bg-yellow-500 text-black font-bold py-3 rounded-2xl"
                >
                  Solicitar reserva
                </button>

                <div className="mt-5">

                  <input
                    type="date"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-4"
                  />

                  <button
                    onClick={() => fetchCourtSchedule(court.id, scheduleDate)}
                    className="w-full bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
                  >
                    Ver agenda
                  </button>

                  {courtSchedule.length > 0 && (

                  <div className="mt-5 space-y-2">

                    {courtSchedule.map((slot) => (

                      <div
                        key={slot.hour}
                        className={`p-3 rounded-xl text-center font-semibold ${
                          slot.occupied
                            ? "bg-red-600 text-white"
                            : "bg-green-600 text-white"
                        }`}
                      >

                        {slot.hour.slice(0, 5)} — {" "}
                        {slot.occupied
                          ? "Reservada"
                          : "Disponible"}

                      </div>

                    ))}

                  </div>

                )}

                </div>

              </div>

            ))}

          </div>

        )}

        <button
          onClick={() => setScreen("home")}
          className="w-full mt-6 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
        >
          Volver
        </button>

      </div>

    </div>
  );
}

if (screen === "bookingCreate" && selectedCourt) {
  const startDate = getMonday(new Date(bookingCalendarStartDate));

  const weekDays = Array.from({ length: 7 }, (_, i) =>
    addDays(startDate, i)
  );

  const bookingHours = Array.from({ length: 16 }, (_, i) => i + 8);

  return (
    <div className="min-h-screen bg-zinc-950 text-white px-4 py-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold text-yellow-500">
              Solicitar reserva
            </h1>

            <p className="text-zinc-400 mt-1">
              Selecciona un horario disponible.
            </p>
          </div>

          <button
            onClick={() => setScreen("searchCourts")}
            className="bg-zinc-800 border border-zinc-700 px-5 py-3 rounded-2xl"
          >
            Volver
          </button>
        </div>

        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6">
          <h2 className="text-xl font-bold text-yellow-500">
            {selectedCourt.name}
          </h2>

          <p className="text-zinc-400 mt-1">
            {selectedCourt.venues?.name}
          </p>

          <div className="mt-4 space-y-2 text-sm text-zinc-300">
            <p>📍 {selectedCourt.venues?.city}</p>
            <p>📌 {selectedCourt.venues?.address}</p>
            <p>⚽ {selectedCourt.sport}</p>
            <p>💰 ${selectedCourt.price_per_hour} / hora</p>
          </div>
        </div>

        <div className="flex gap-3 mb-6">
          <button
            onClick={async () => {
              const previousWeek = addDays(startDate, -7);
              const previousWeekString = formatDate(previousWeek);

              setBookingCalendarStartDate(previousWeekString);
              await fetchBookingCalendar(selectedCourt.id, previousWeekString);
            }}
            className="bg-zinc-800 border border-zinc-700 px-5 py-3 rounded-2xl"
          >
            ← Semana anterior
          </button>

          <button
            onClick={async () => {
              const todayMonday = getMonday(new Date());
              const todayString = formatDate(todayMonday);

              setBookingCalendarStartDate(todayString);
              await fetchBookingCalendar(selectedCourt.id, todayString);
            }}
            className="bg-yellow-500 text-black font-bold px-5 py-3 rounded-2xl"
          >
            Hoy
          </button>

          <button
            onClick={async () => {
              const nextWeek = addDays(startDate, 7);
              const nextWeekString = formatDate(nextWeek);

              setBookingCalendarStartDate(nextWeekString);
              await fetchBookingCalendar(selectedCourt.id, nextWeekString);
            }}
            className="bg-zinc-800 border border-zinc-700 px-5 py-3 rounded-2xl"
          >
            Semana siguiente →
          </button>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[1200px]">
            <div className="grid grid-cols-8 gap-2 mb-2">
              <div></div>

              {weekDays.map((day) => (
                <div
                  key={day.toISOString()}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 text-center"
                >
                  <p className="text-yellow-500 font-bold">
                    {day.toLocaleDateString("es-CL", {
                      weekday: "short",
                    })}
                  </p>

                  <p className="text-zinc-300 mt-1">
                    {day.getDate()}
                  </p>
                </div>
              ))}
            </div>

            {bookingHours.map((hour) => (
              <div
                key={hour}
                className="grid grid-cols-8 gap-2 mb-2"
              >
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center font-bold text-zinc-300">
                  {hour}:00
                </div>

                {weekDays.map((day) => {
                  const formattedDate = formatDate(day);

                  const occupied = bookingCalendarBookings.some((booking) => {
                    const bookingStartHour = parseInt(
                      booking.start_time.split(":")[0]
                    );

                    return (
                      booking.booking_date === formattedDate &&
                      bookingStartHour === hour
                    );
                  });

                  return (
                    <button
                      key={formattedDate + hour}
                      disabled={occupied}
                      onClick={() => requestBookingSlot(formattedDate, hour)}
                      className={`rounded-2xl border min-h-[90px] p-2 font-semibold ${
                        occupied
                          ? "bg-red-600 border-red-500 text-white cursor-not-allowed"
                          : "bg-green-600 border-green-500 text-white"
                      }`}
                    >
                      {occupied ? "Reservada" : "Disponible"}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

if (screen === "calendar") {

  const startDate = getMonday(new Date(calendarStartDate));

  const weekDays = Array.from({ length: 7 }, (_, i) =>
    addDays(startDate, i)
  );

  return (
    <div className="min-h-screen bg-zinc-950 text-white px-4 py-6">

      <div className="max-w-7xl mx-auto">

        <div className="flex items-center justify-between mb-6">

          <div>
            <h1 className="text-3xl font-bold text-yellow-500">
              Calendario
            </h1>

            <p className="text-zinc-400 mt-1">
              Agenda semanal de reservas confirmadas
            </p>
          </div>

          <button
            onClick={() => setScreen("home")}
            className="bg-zinc-800 border border-zinc-700 px-5 py-3 rounded-2xl"
          >
            Volver
          </button>

        </div>

        <div className="flex gap-3 mb-6">

          <button
            onClick={() => {
              const previousWeek = addDays(startDate, -7);
              const previousWeekString = formatDate(previousWeek);

              setCalendarStartDate(previousWeekString);
              fetchCalendarBookings(previousWeekString);
            }}
            className="bg-zinc-800 border border-zinc-700 px-5 py-3 rounded-2xl"
          >
            ← Semana anterior
          </button>

          <button
            onClick={() => {
              const todayMonday = getMonday(new Date());
              const todayString = formatDate(todayMonday);

              setCalendarStartDate(todayString);
              fetchCalendarBookings(todayString);
            }}
            className="bg-yellow-500 text-black font-bold px-5 py-3 rounded-2xl"
          >
            Hoy
          </button>

          <button
            onClick={() => {
              const nextWeek = addDays(startDate, 7);
              const nextWeekString = formatDate(nextWeek);

              setCalendarStartDate(nextWeekString);
              fetchCalendarBookings(nextWeekString);
            }}
            className="bg-zinc-800 border border-zinc-700 px-5 py-3 rounded-2xl"
          >
            Semana siguiente →
          </button>

        </div>

        <div className="overflow-x-auto">

          <div className="min-w-[900px]">

            <div className="grid grid-cols-8 gap-2 mb-2">

              <div></div>

              {weekDays.map((day) => (

                <div
                  key={day.toISOString()}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 text-center"
                >

                  <p className="text-yellow-500 font-bold">
                    {day.toLocaleDateString("es-CL", {
                      weekday: "short",
                    })}
                  </p>

                  <p className="text-zinc-300 mt-1">
                    {day.getDate()}
                  </p>

                </div>

              ))}

            </div>

            {calendarHours.map((hour) => (

              <div
                key={hour}
                className="grid grid-cols-8 gap-2 mb-2"
              >

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center font-bold text-zinc-300">

                  {hour === 24 ? "00" : hour}:00

                </div>

                {weekDays.map((day) => {

                  const formattedDate = formatDate(day);

                  const booking = calendarBookings.find((b) => {

                    const bookingHour =
                      parseInt(b.start_time.split(":")[0]);

                    return (
                      b.booking_date === formattedDate &&
                      bookingHour === hour
                    );
                  });

                  return (

                    <div
                      key={formattedDate + hour}
                      className={`rounded-2xl border min-h-[90px] p-2 ${
                        booking
                          ? "bg-red-600 border-red-500"
                          : "bg-zinc-900 border-zinc-800"
                      }`}
                    >

                      {booking ? (

                        <div>

                          <p className="font-bold text-sm">
                            {booking.courts?.name}
                          </p>

                          <p className="text-xs mt-1">
                            {booking.start_time.slice(0, 5)}
                            {" - "}
                            {booking.end_time.slice(0, 5)}
                          </p>

                          <p className="text-xs mt-1">
                            {booking.profiles?.full_name}
                          </p>

                        </div>

                      ) : (

                        <div className="h-full flex items-center justify-center text-zinc-500 text-sm">
                          Disponible
                        </div>

                      )}

                    </div>

                  );
                })}

              </div>

            ))}

          </div>

        </div>

      </div>

    </div>
  );
}

if (screen === "myBookings") {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">

      <div className="max-w-md mx-auto">

        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Mis reservas
          </h1>

          <p className="text-zinc-400 mt-2">
            Revisa el estado de tus reservas deportivas.
          </p>
        </div>

        {myBookings.length === 0 ? (

          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-center">
            <p className="text-zinc-400">
              Aún no tienes reservas
            </p>
          </div>

        ) : (

          <div className="space-y-4">

            {myBookings.map((booking) => (

              <div
                  key={booking.id}
                  onClick={() => {
                    if (booking.status === "confirmed") {
                      openBookingField(booking);
                    }
                  }}
                  className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 cursor-pointer"
                >

                <h2 className="text-xl font-bold text-yellow-500">
                  {booking.courts?.name || "Cancha"}
                </h2>

                <p className="text-zinc-400 mt-1">
                  {booking.courts?.sport}
                </p>

                <div className="mt-4 space-y-2 text-sm text-zinc-300">

                  <p>
                    🏟 Recinto: {booking.courts?.venues?.name}
                  </p>

                  <p>
                    📍 Ciudad: {booking.courts?.venues?.city}
                  </p>

                  <p>
                    📌 Dirección: {booking.courts?.venues?.address}
                  </p>

                  <p>
                    📅 Fecha: {booking.booking_date}
                  </p>

                  <p>
                    ⏰ Hora: {booking.start_time} - {booking.end_time}
                  </p>

                  <p>
                    💰 Precio: ${booking.price_total}
                  </p>

                </div>

                <div className="mt-5">

                  {booking.status === "pending" && (
                    <div className="bg-yellow-500 text-black text-center font-bold py-3 rounded-2xl">
                      Pendiente
                    </div>
                  )}

                  {booking.status === "confirmed" && (
                    <div className="bg-green-600 text-white text-center font-bold py-3 rounded-2xl">
                      Confirmada
                    </div>
                  )}

                  {booking.status === "rejected" && (
                    <div className="bg-red-600 text-white text-center font-bold py-3 rounded-2xl">
                      Rechazada
                    </div>
                  )}

                </div>

              </div>

            ))}

          </div>

        )}

        <button
          onClick={() => setScreen("home")}
          className="w-full mt-6 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
        >
          Volver
        </button>

      </div>

    </div>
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

const pendingParticipants = bookingParticipants.filter(
  (player) => player.attendance_status === "pending"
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
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">
      <div className="max-w-md mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            Recintos deportivos
          </h1>

          <p className="text-zinc-400 mt-2">
            Elige un recinto para ver sus canchas disponibles.
          </p>
        </div>

        {availableVenues.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-center">
            <p className="text-zinc-400">
              No hay recintos disponibles
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {availableVenues.map((venue) => (
              <div
                key={venue.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5"
              >
                <h2 className="text-xl font-bold text-yellow-500">
                  {venue.name}
                </h2>

                <div className="mt-4 space-y-2 text-sm text-zinc-300">
                  <p>📍 Comuna: {venue.city}</p>
                  <p>📌 Dirección: {venue.address}</p>
                  <p>📞 Teléfono: {venue.phone}</p>
                  <p>📝 {venue.description}</p>
                </div>

                <button
                  onClick={() => openVenueCourts(venue)}
                  className="w-full mt-5 bg-yellow-500 text-black font-bold py-3 rounded-2xl"
                >
                  Ver canchas
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => setScreen("home")}
          className="w-full mt-6 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
        >
          Volver
        </button>
      </div>
    </div>
  );
}

if (screen === "venueCourts" && selectedVenue) {
  return (
    <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">
      <div className="max-w-md mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-yellow-500">
            {selectedVenue.name}
          </h1>

          <p className="text-zinc-400 mt-2">
            {selectedVenue.city} · {selectedVenue.address}
          </p>
        </div>

        {venueCourts.length === 0 ? (
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 text-center">
            <p className="text-zinc-400">
              Este recinto aún no tiene canchas disponibles
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {venueCourts.map((court) => (
              <div
                key={court.id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5"
              >
                <h2 className="text-xl font-bold text-yellow-500">
                  {court.name}
                </h2>

                <p className="text-zinc-400 mt-1">
                  {court.sport}
                </p>

                <div className="mt-4 space-y-2 text-sm text-zinc-300">
                  <p>⚽ Superficie: {court.surface_type}</p>
                  <p>👥 Capacidad: {court.capacity}</p>
                  <p>💰 ${court.price_per_hour} / hora</p>
                </div>

                <button
                  onClick={() => openBookingRequest(court)}
                  className="w-full mt-5 bg-yellow-500 text-black font-bold py-3 rounded-2xl"
                >
                  Agendar cancha
                </button>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => setScreen("searchVenues")}
          className="w-full mt-6 bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
        >
          Volver
        </button>
      </div>
    </div>
  );
}

  return (
  <div className="min-h-screen bg-zinc-950 text-white px-6 py-8">
    <div className="max-w-md mx-auto">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-yellow-500">LT Sport</h1>
        <p className="text-zinc-400 mt-2">Organiza, juega y conecta con tu comunidad deportiva.</p>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 mb-6">
        <h2 className="text-2xl font-semibold">
          Hola, {profile?.full_name || user.email} 👋
        </h2>
        <p className="text-zinc-400 mt-1">{profile?.city}</p>
      </div>

      {profile?.role === "venue_admin" ? (
  <div className="grid grid-cols-2 gap-4">
    <button
      className="bg-yellow-500 text-black font-semibold rounded-2xl p-4"
      onClick={() => setScreen("myVenue")}
    >
      Mi recinto
    </button>

    <button
      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
      onClick={fetchCourts}
    >
      Mis canchas
    </button>

    <button
      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
      onClick={fetchPendingBookings}
    >
      Reservas pendientes
    </button>

    <button
      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
      onClick={() => {
        const monday = getMonday(new Date());
        const mondayString = formatDate(monday);

        setCalendarStartDate(mondayString);
        fetchCalendarBookings(mondayString);
        setScreen("calendar");
      }}
    >
      Calendario
    </button>

    <button
      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
      onClick={openProfile}
    >
      Mi perfil
    </button>

    <button
      className="bg-red-600 text-white font-semibold rounded-2xl p-4"
      onClick={handleLogout}
    >
      Cerrar sesión
    </button>
  </div>
) : (
  <div className="grid grid-cols-2 gap-4">
    <button
      className="bg-yellow-500 text-black font-semibold rounded-2xl p-4"
      onClick={() => setScreen("createMatch")}
    >
      Crear partido
    </button>

    <button
      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
      onClick={fetchAvailableVenues}
    >
      Buscar cancha
    </button>

    <button
      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
      onClick={fetchMatches}
    >
      Mis partidos
    </button>

    <button className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
      onClick={fetchMyBookings}
    >
      Mis reservas
    </button>

    <button
      className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
      onClick={openProfile}
    >
      Mi perfil
    </button>

    <button
      className="bg-red-600 text-white font-semibold rounded-2xl p-4"
      onClick={handleLogout}
    >
      Cerrar sesión
    </button>
  </div>
  )}
    </div>
    <div className="fixed bottom-0 left-0 right-0 bg-zinc-900 border-t border-zinc-800">

  <div className="max-w-md mx-auto grid grid-cols-4">

    <button
      onClick={() => setScreen("home")}
      className="py-4 text-sm"
    >
      🏠
      <br />
      Inicio
    </button>

    <button
      onClick={fetchPublicMatches}
      className="py-4 text-sm"
    >
      🔍
      <br />
      Explorar
    </button>

    <button
      onClick={fetchMatches}
      className="py-4 text-sm"
    >
      ⚽
      <br />
      Partidos
    </button>

    <button
      onClick={openProfile}
      className="py-4 text-sm"
    >
      👤
      <br />
      Perfil
    </button>

  </div>

  </div>
  </div>
);
}

export default App;