import CrearPartido from "../components/CrearPartido";
import DetallePartido from "../components/DetallePartido";
import EstadoCarga from "../components/EstadoCarga";
import GestionEquipos from "../components/GestionEquipos";
import ControlJugadores from "../components/ControlJugadores";
import {
  cancelarPartido,
  editarPartido,
  entrarListaEspera,
  guardarEquipos,
  marcarAsistencia,
  marcarPago,
  registrarResultado,
  salir,
  salirListaEspera,
  unirse,
  verPartido,
} from "../datos/partidos";
import { useCarga } from "../lib/carga";
import { avisamosA } from "../lib/formato";
import { estadoPartido } from "../lib/horas";
import { mostrarMensaje } from "../lib/mensajes";
import { ir, volver } from "../lib/ruta";

// Un partido y sus pantallas de organizador. vista: "detalle" | "equipos" | "editar" | "control".
export default function PaginaPartido({ id, vista, usuario, navegacion }) {
  const carga = useCarga(`partido-${id}`, () => verPartido(id));
  const { datos, recargar } = carga;
  const atras = () => volver(vista === "detalle" ? "/" : `/partido/${id}`);

  if (!datos?.partido) {
    return <EstadoCarga titulo="Partido" detalle carga={carga} vacio="Ese partido no existe o ya no está disponible." onVolver={atras} />;
  }

  const { partido, participantes, espera, control, asistencia } = datos;
  const estado = estadoPartido(partido);

  if (vista !== "detalle") {
    const sirveEn = { editar: ["proximo"], equipos: ["proximo", "en curso"], control: ["proximo", "en curso", "finalizado"] };
    const permitido = partido.creator_id === usuario.id && sirveEn[vista].includes(estado);
    if (!permitido) return <EstadoCarga titulo="Partido" vacio="No puedes modificar este partido." onVolver={atras} />;
  }

  if (vista === "equipos") {
    return (
      <GestionEquipos
        partido={partido}
        participantes={participantes}
        onVolver={atras}
        onGuardar={async (ajustes, equipos) => {
          const error = await guardarEquipos(id, ajustes, equipos);
          if (error) return error;
          await recargar();
          mostrarMensaje("Equipos guardados.");
          atras();
          return null;
        }}
      />
    );
  }

  if (vista === "control") {
    // Guarda y actualiza; si falla, lo dice.
    const marcar = async (accion) => {
      const error = await accion;
      if (error) mostrarMensaje(error, "error");
      await recargar();
    };
    return (
      <ControlJugadores
        partido={partido}
        participantes={participantes}
        control={control}
        yaEmpezo={estado !== "proximo"}
        onPago={(p, pago) => marcar(marcarPago(p.id, pago))}
        onAsistencia={(p, vino) => marcar(marcarAsistencia(p.id, vino))}
        onVolver={atras}
      />
    );
  }

  if (vista === "editar") {
    return (
      <CrearPartido
        partido={partido}
        inscritos={participantes.length}
        navegacion={navegacion}
        onVolver={atras}
        onPublicar={async (cambios) => {
          const { error, avisados } = await editarPartido(id, cambios);
          if (error) return error;
          await recargar();
          mostrarMensaje(`Cambios guardados.${avisamosA(avisados)}`);
          atras();
          return null;
        }}
      />
    );
  }

  return (
    <DetallePartido
      partido={partido}
      participantes={participantes}
      espera={espera}
      control={control}
      asistencia={asistencia}
      usuarioId={usuario.id}
      onVolver={atras}
      onEsperar={async () => {
        const error = await entrarListaEspera(id);
        mostrarMensaje(error ?? "Quedaste en la lista de espera. Si se libera un cupo, entras y te avisamos.", error ? "error" : "ok");
        await recargar();
      }}
      onNoEsperar={async () => {
        const error = await salirListaEspera(id, usuario.id);
        await recargar();
        return error;
      }}
      onControl={() => ir(`/partido/${id}/control`)}
      onRepetir={() => ir("/partidos/nuevo", { datos: { repetir: partido } })}
      onUnirme={async () => {
        const error = await unirse(id, usuario.id);
        mostrarMensaje(error ?? "Te uniste al partido.", error ? "error" : "ok");
        await recargar(); // también si falló: puede que se haya llenado recién
      }}
      onSalir={async () => {
        const error = await salir(id, usuario.id);
        if (!error) await recargar();
        return error;
      }}
      onGestionar={() => ir(`/partido/${id}/equipos`)}
      onEditar={() => ir(`/partido/${id}/editar`)}
      onCancelar={async () => {
        const { error, avisados } = await cancelarPartido(id);
        if (error) return error;
        await recargar();
        mostrarMensaje(`Partido cancelado.${avisamosA(avisados)}`);
        return null;
      }}
      onRegistrar={async (local, visita) => {
        const error = await registrarResultado(id, local, visita);
        if (!error) await recargar();
        return error;
      }}
    />
  );
}
