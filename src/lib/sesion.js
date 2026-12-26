// Sesión de la persona: entrar, crear cuenta, contraseña, perfil e invitaciones.
import { useEffect, useEffectEvent, useState } from "react";
import { supabase } from "./supabaseClient";
import { olvidarCargas } from "./carga";
import { mostrarMensaje } from "./mensajes";
import { desactivar as desactivarNotificaciones } from "./notificaciones";
import { ir } from "./ruta";
import { guardarMiPerfil, miPerfil } from "../datos/perfiles";
import { partidoDeInvitacion } from "../datos/partidos";
import { aceptarInvitacion } from "../datos/reservas";

export const CLAVE_MINIMA = 8; // también se configura en Supabase

// Los mensajes de Supabase vienen en inglés.
const mensajeAcceso = (error) =>
  ({
    invalid_credentials: "Correo o contraseña incorrectos.",
    email_not_confirmed: "Confirma tu correo antes de entrar: te enviamos un enlace.",
    user_already_exists: "Ya existe una cuenta con ese correo. Inicia sesión.",
    same_password: "Esa ya era tu contraseña. Elige una distinta.",
    weak_password: `La contraseña es muy débil. Usa al menos ${CLAVE_MINIMA} caracteres y evita las más comunes.`,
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

// Texto para la pantalla de acceso, según por qué enlace se llegó.
export const avisoDeAcceso = () => {
  if (ENLACE_VENCIDO) return "El enlace del correo venció o ya se usó. Pide uno nuevo.";
  const { partido, reserva } = leerInvitacion();
  return partido || reserva ? "Te invitaron a jugar. Entra o crea tu cuenta para ver el partido." : "";
};

// Abre el partido de un enlace de invitación (sin inscribir a nadie) o acepta
// la invitación a una reserva. Se llama al abrir la app y al entrar.
const atenderInvitacion = async (usuarioId) => {
  const { partido, reserva } = leerInvitacion();
  if (!partido && !reserva) return;
  ir("/", { reemplazar: true });

  if (reserva) {
    const error = await aceptarInvitacion(reserva, usuarioId);
    mostrarMensaje(error ?? "Quedaste en la reserva. La encuentras en Mis reservas.", error ? "error" : "ok");
    return;
  }
  try {
    const id = await partidoDeInvitacion(partido);
    if (id) ir(`/partido/${id}`, { reemplazar: true });
    else mostrarMensaje("Ese partido ya no está disponible.", "error");
  } catch (e) {
    mostrarMensaje(e.message, "error");
  }
};

// Las acciones devuelven un mensaje de error, o null si salió bien.
export const useSesion = () => {
  const [lista, setLista] = useState(false); // ya se sabe si hay sesión
  const [usuario, setUsuario] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [sinConexion, setSinConexion] = useState(false); // no se pudo saber si hay sesión
  const [recuperando, setRecuperando] = useState(VIENE_A_RECUPERAR); // falta elegir la clave nueva

  // Lanza un Error si no se pudo cargar el perfil. "pedido" es el perfil ya solicitado.
  const abrir = async (nuevo, pedido = miPerfil(nuevo.id)) => {
    const suyo = await pedido;
    if (!suyo) mostrarMensaje("Tu cuenta no tiene perfil. Escríbenos para arreglarlo.", "error");
    setPerfil(suyo);
    await atenderInvitacion(nuevo.id);
    setUsuario(nuevo);
  };

  // Sin internet no se muestra el acceso: parecería que la sesión se cerró.
  const iniciar = async () => {
    setLista(false);
    setSinConexion(false);
    try {
      // La sesión guardada dice quién es: se pide su perfil mientras se confirma que siga vigente.
      const guardada = await supabase.auth.getSession();
      if (guardada.error?.name === "AuthRetryableFetchError") throw guardada.error;
      if (guardada.data.session) {
        const pedido = miPerfil(guardada.data.session.user.id);
        pedido.catch(() => {}); // si la sesión ya no sirve, este fallo no importa
        // getUser bloquea la sesión hasta que responde el servidor: se le da el paso a lo anterior.
        await new Promise((listo) => setTimeout(listo));
        const { data, error } = await supabase.auth.getUser();
        if (error?.name === "AuthRetryableFetchError") throw error;
        if (data.user) await abrir(data.user, pedido);
      }
    } catch (e) {
      console.error(e);
      setSinConexion(true);
    }
    setLista(true);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    iniciar();
    // Solo al abrir la app.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Al volver internet se intenta de nuevo sin que la persona toque nada.
  const alConectar = useEffectEvent(iniciar);
  useEffect(() => {
    if (!sinConexion) return;
    const reintentar = () => alConectar();
    window.addEventListener("online", reintentar);
    return () => window.removeEventListener("online", reintentar);
  }, [sinConexion]);

  // Abre la app después de entrar. Devuelve un mensaje de error, o null si salió bien.
  const abrirOExplicar = async (nuevo) => {
    try {
      await abrir(nuevo);
      return null;
    } catch (e) {
      return e.message;
    }
  };

  const entrar = async (acceso) => {
    const { data, error } = await supabase.auth.signInWithPassword(acceso);
    if (error) return mensajeAcceso(error);
    return abrirOExplicar(data.user);
  };

  const crear = async (acceso, datos) => {
    const { data, error } = await supabase.auth.signUp(acceso);
    if (error) return mensajeAcceso(error);
    // Con el correo ya registrado, Supabase no da error: devuelve un usuario sin identidades.
    if (data.user.identities?.length === 0) return "Ya existe una cuenta con ese correo. Inicia sesión.";

    const { error: errorPerfil } = await supabase.from("profiles").insert([{ id: data.user.id, ...datos }]);
    if (errorPerfil) return "Tu cuenta se creó, pero no pudimos guardar tus datos: " + errorPerfil.message;
    if (!data.session) return "Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión.";

    return abrirOExplicar(data.user);
  };

  // Envía el correo con el enlace para crear una contraseña nueva.
  const recuperar = async (correo) => {
    const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: window.location.origin });
    return error ? mensajeAcceso(error) : null;
  };

  const guardarClave = async (clave) => {
    const { error } = await supabase.auth.updateUser({ password: clave });
    if (error) return mensajeAcceso(error);
    setRecuperando(false);
    return null;
  };

  const guardarPerfil = async (datos) => {
    const guardado = await guardarMiPerfil(usuario.id, datos);
    if (!guardado) return "No pudimos guardar los cambios. Inténtalo más tarde.";
    setPerfil(guardado);
    return null;
  };

  const salir = () => {
    setUsuario(null);
    setPerfil(null);
    olvidarCargas();
    ir("/", { reemplazar: true });
  };

  const cerrar = async () => {
    await desactivarNotificaciones(); // necesita la sesión todavía abierta
    await supabase.auth.signOut();
    salir();
  };

  // Pide la contraseña para que nadie más lo haga desde un teléfono prestado (migración 009).
  const eliminarCuenta = async (clave) => {
    const { error: sinClave } = await supabase.auth.signInWithPassword({ email: usuario.email, password: clave });
    if (sinClave) return sinClave.code === "invalid_credentials" ? "La contraseña no es correcta." : mensajeAcceso(sinClave);
    const { error } = await supabase.rpc("eliminar_mi_cuenta");
    if (error) return "No pudimos eliminar tu cuenta y no se borró nada. Inténtalo más tarde.";
    await desactivarNotificaciones();
    await supabase.auth.signOut({ scope: "local" }); // la base ya cerró las sesiones
    salir();
    mostrarMensaje("Tu cuenta y tus datos fueron eliminados.");
    return null;
  };

  return { lista, sinConexion, reintentar: iniciar, usuario, perfil, recuperando, entrar, crear, recuperar, guardarClave, guardarPerfil, cerrar, eliminarCuenta };
};
