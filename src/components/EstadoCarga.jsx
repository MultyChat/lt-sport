import { SiluetaDetalle, SiluetasLista } from "./Siluetas";
import { EncabezadoPantalla, SinResultados } from "./piezas";

// Lo que se ve mientras una pantalla no tiene sus datos: cargando, error o "no existe".
// "detalle": lo que viene es una sola cosa y no una lista.
export default function EstadoCarga({ titulo, carga, vacio, detalle = false, onVolver }) {
  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo={titulo} etiquetaVolver="Volver" onVolver={onVolver} />
        {carga?.error ? (
          <div role="alert">
            <SinResultados texto={carga.error} boton="Reintentar" onClick={carga.recargar} />
          </div>
        ) : carga?.cargando ? (
          detalle ? <SiluetaDetalle /> : <SiluetasLista />
        ) : (
          <SinResultados texto={vacio} boton="Volver" onClick={onVolver} />
        )}
      </main>
    </div>
  );
}
