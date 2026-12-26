import { Component } from "react";
import PantallaFalla from "./PantallaFalla";

// Si algo falla al dibujar una pantalla, muestra una explicación en vez de quedar en blanco.
// Se recarga la página completa porque una parte que no se pudo descargar no se vuelve a pedir.
export default class LimiteError extends Component {
  state = { fallo: false };

  static getDerivedStateFromError() {
    return { fallo: true };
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
