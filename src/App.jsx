import { useState, useEffect } from "react";
import { supabase } from "./lib/supabaseClient";

function App() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [cityProfile, setCityProfile] = useState("");

  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [screen, setScreen] = useState("home");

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
    })
    .eq("id", user.id);

  if (error) {
    alert("Error actualizando perfil: " + error.message);
    return;
  }

  await fetchProfile(user.id);
  alert("Perfil actualizado 🔥");
  setScreen("home");
};

  const openProfile = () => {
    setFullName(profile?.full_name || "");
    setPhone(profile?.phone || "");
    setCityProfile(profile?.city || "");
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
        role: "player",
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

          <input
            type="text"
            placeholder="Ciudad"
            value={cityProfile}
            onChange={(e) => setCityProfile(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-6"
          />

          <button
            onClick={handleRegister}
            className="w-full bg-yellow-500 text-black font-bold py-3 rounded-2xl mb-4"
          >
            Crear cuenta
          </button>

          <button
            onClick={handleLogin}
            className="w-full bg-zinc-800 border border-zinc-700 py-3 rounded-2xl"
          >
            Iniciar sesión
          </button>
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

          <input
            type="text"
            placeholder="Ciudad"
            value={cityProfile}
            onChange={(e) => setCityProfile(e.target.value)}
            className="w-full p-3 rounded-xl bg-zinc-800 border border-zinc-700 mb-6"
          />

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

      <div className="grid grid-cols-2 gap-4">
        <button
          className="bg-yellow-500 text-black font-semibold rounded-2xl p-4"
          onClick={() => setScreen("createMatch")}
        >
          Crear partido
        </button>

        <button
          className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
          onClick={fetchPublicMatches}
        >
          Explorar partidos
        </button>

        <button
          className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4"
          onClick={fetchMatches}
        >
          Mis partidos
        </button>

        <button className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4">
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