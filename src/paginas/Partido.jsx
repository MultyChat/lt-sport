import CrearPartido from "../components/CrearPartido";
import DetallePartido from "../components/DetallePartido";
import EstadoCarga from "../components/EstadoCarga";
import GestionEquipos from "../components/GestionEquipos";
import { cancelarPartido, editarPartido, guardarEquipos, registrarResultado, salir, unirse, verPartido } from "../datos/partidos";
import { useCarga } from "../lib/carga";
import { estadoPartido } from "../lib/horas";
import { mostrarMensaje } from "../lib/mensajes";
import { ir, volver } from "../lib/ruta";

const avisamosA = (n) => (n > 0 ? ` Avisamos a ${n === 1 ? "1 inscrito" : `${n} inscritos`}.` : "");

// Un partido y sus dos pantallas de organizador. vista: "detalle" | "equipos" | "editar".
export default function PaginaPartido({ id, vista, usuario, navegacion }) {
  const carga = useCarga(`partido-${id}`, () => verPartido(id));
  const { datos, recargar } = carga;
  const atras = () => volver(vista === "detalle" ? "/" : `/partido/${id}`);

  if (!datos?.partido) {
    return <EstadoCarga titulo="Partido" carga={carga} vacio="Ese partido no existe o ya no está disponible." onVolver={atras} />;
  }

  const { partido, participantes } = datos;
  const estado = estadoPartido(partido);

  if (vista !== "detalle") {
    const permitido = partido.creator_id === usuario.id && (estado === "proximo" || (vista === "equipos" && estado === "en curso"));
    if (!permitido) return <EstadoCarga titulo="Partido" vacio="Este partido ya no se puede modificar." onVolver={atras} />;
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
      usuarioId={usuario.id}
      onVolver={atras}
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
