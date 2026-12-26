import BuscarCancha from "../components/BuscarCancha";
import CanchasRecinto from "../components/CanchasRecinto";
import EstadoCarga from "../components/EstadoCarga";
import MisReservas from "../components/MisReservas";
import PartidoReservado from "../components/PartidoReservado";
import ReservarCancha from "../components/ReservarCancha";
import { recintosActivos, verRecinto } from "../datos/recintos";
import { agendaCancha, cancelarReserva, misReservas, reservar, verReserva } from "../datos/reservas";
import { useCarga } from "../lib/carga";
import { mostrarMensaje } from "../lib/mensajes";
import { ir, volver } from "../lib/ruta";

const atras = () => volver("/");

export function PaginaMisReservas({ usuario }) {
  const carga = useCarga(`reservas-${usuario.id}`, () => misReservas(usuario.id));
  if (!carga.datos) return <EstadoCarga titulo="Mis reservas" carga={carga} onVolver={atras} />;
  return (
    <MisReservas
      reservas={carga.datos}
      usuarioId={usuario.id}
      onVolver={atras}
      onAbrir={(r) => ir(`/reserva/${r.id}`)}
      onCancelar={async (r) => {
        const error = await cancelarReserva(r.id);
        if (error) return error;
        mostrarMensaje("Reserva cancelada.");
        await carga.recargar();
        return null;
      }}
      onBuscarCancha={() => ir("/canchas")}
    />
  );
}

export function PaginaReserva({ id }) {
  const carga = useCarga(`reserva-${id}`, () => verReserva(id));
  const alVolver = () => volver("/reservas");
  if (!carga.datos?.reserva) {
    return <EstadoCarga titulo="Reserva" detalle carga={carga} vacio="Esa reserva no existe o no tienes acceso." onVolver={alVolver} />;
  }
  return <PartidoReservado {...carga.datos} onVolver={alVolver} />;
}

export function PaginaBuscarCancha({ zona, acciones }) {
  const carga = useCarga("recintos", recintosActivos);
  if (!carga.datos) return <EstadoCarga titulo="Buscar cancha" carga={carga} onVolver={atras} />;
  return (
    <BuscarCancha
      recintos={carga.datos}
      zona={zona}
      onVolver={atras}
      onVerCanchas={acciones.verRecinto}
      onCrearPartido={acciones.crearPartido}
    />
  );
}

// Canchas de un recinto y, con "canchaId", los horarios de una de ellas.
export function PaginaRecinto({ id, canchaId, usuario }) {
  const carga = useCarga(`recinto-${id}`, () => verRecinto(id));
  const alVolver = () => volver(canchaId ? `/recinto/${id}` : "/canchas");
  const cancha = carga.datos?.canchas.find((c) => c.id === canchaId);

  if (!carga.datos?.recinto || (canchaId && !cancha)) {
    return <EstadoCarga titulo="Canchas" carga={carga} vacio="Esa cancha ya no está disponible." onVolver={alVolver} />;
  }
  if (cancha) {
    return (
      <ReservarCancha
        cancha={cancha}
        cargarAgenda={agendaCancha}
        onReservar={async (_, fecha, hora) => {
          const error = await reservar(usuario.id, cancha, fecha, hora);
          if (error) return error;
          mostrarMensaje("Solicitud enviada. El recinto debe aprobarla.");
          ir("/reservas", { reemplazar: true });
          return null;
        }}
        onVolver={alVolver}
      />
    );
  }
  return (
    <CanchasRecinto
      {...carga.datos}
      onVolver={alVolver}
      onReservar={(c) => ir(`/recinto/${id}/cancha/${c.id}`)}
    />
  );
}
