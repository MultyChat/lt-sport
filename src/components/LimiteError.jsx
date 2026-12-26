import { Component } from "react";
import PantallaFalla from "./PantallaFalla";

// Tras publicar una versión nueva, a quien tenía la app abierta le faltan las partes
// antiguas: se recarga una sola vez para tomar la nueva. Cada navegador lo dice a su modo.
const FALTA_UNA_PARTE = /dynamically imported module|module script failed|preload CSS/i;
const recargarUnaVez = () => {
  const ultima = Number(sessionStorage.getItem("recarga"));
  if (!navigator.onLine || Date.now() - ultima < 60000) return;
  sessionStorage.setItem("recarga", Date.now());
  window.location.reload();
};

// Si algo falla al dibujar una pantalla, muestra una explicación en vez de quedar en blanco.
// Se recarga la página completa porque una parte que no se pudo descargar no se vuelve a pedir.
export default class LimiteError extends Component {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
  }

  componentDidCatch(error) {
    if (FALTA_UNA_PARTE.test(error?.message)) recargarUnaVez();
  }

  render() {
    if (!this.state.fallo) return this.props.children;
    return (
      <PantallaFalla
        titulo="Algo no salió bien"
        texto="No pudimos mostrar esta pantalla. Tus partidos y reservas están a salvo."
        onReintentar={() => window.location.reload()}
        onInicio={() => window.location.assign("/")}
      />
    );
  }
}
