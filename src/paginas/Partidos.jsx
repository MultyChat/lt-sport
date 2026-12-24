import CrearPartido from "../components/CrearPartido";
import EstadoCarga from "../components/EstadoCarga";
import Explorar from "../components/Explorar";
import MisPartidos from "../components/MisPartidos";
import { crearPartido, misPartidos, partidosProximos } from "../datos/partidos";
import { useCarga } from "../lib/carga";
import { avisamosA } from "../lib/formato";
import { mostrarMensaje } from "../lib/mensajes";
import { ir, volver } from "../lib/ruta";

const atras = () => volver("/");

export function PaginaExplorar({ usuario, acciones }) {
  const carga = useCarga("proximos", () => partidosProximos());
  if (!carga.datos) return <EstadoCarga titulo="Explorar partidos" carga={carga} onVolver={atras} />;
  return (
    <Explorar
      partidos={carga.datos}
      usuarioId={usuario.id}
      onVolver={atras}
      onAbrir={acciones.abrirPartido}
      onCrear={() => acciones.crearPartido()}
    />
  );
}

export function PaginaMisPartidos({ usuario, pestana, onPestana, acciones }) {
  const carga = useCarga(`partidos-${usuario.id}`, () => misPartidos(usuario.id));
  if (!carga.datos) return <EstadoCarga titulo="Mis partidos" carga={carga} onVolver={atras} />;
  return (
    <MisPartidos
      organizo={carga.datos.organizo}
      juego={carga.datos.juego}
      usuarioId={usuario.id}
      pestana={pestana}
      onPestana={onPestana}
      onVolver={atras}
      onAbrir={acciones.abrirPartido}
      onCrear={() => acciones.crearPartido()}
      onExplorar={() => ir("/explorar")}
    />
  );
}

// "lugar" llega solo cuando se crea desde una cancha del mapa o del buscador, y
// "repetir" es el partido anterior cuando se toca "Repetir partido".
export function PaginaCrearPartido({ usuario, perfil, lugar, repetir, onCreado, navegacion }) {
  const publicar = async (datos) => {
    const { error, sinInscribir, sinAvisar, avisados } = await crearPartido(usuario.id, datos, datos.invitar ? repetir.id : null);
    if (error) return error;
    if (sinInscribir) {
      mostrarMensaje("El partido se publicó, pero no pudimos inscribirte. Hazlo desde el detalle.", "error");
    } else mostrarMensaje(`Partido publicado.${avisamosA(avisados)}`);
    if (sinAvisar) mostrarMensaje("No pudimos invitar a los jugadores anteriores. Compárteles el link.", "error");
    onCreado();
    ir("/partidos", { reemplazar: true });
    return null;
  };

  return (
    <CrearPartido
      lugarInicial={lugar}
      repetir={repetir}
      ciudadInicial={perfil?.city}
      onVolver={atras}
      onPublicar={publicar}
      navegacion={navegacion}
    />
  );
}
