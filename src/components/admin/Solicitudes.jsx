import { SiluetasLista } from "../Siluetas";
import TarjetaSolicitud from "./TarjetaSolicitud";
import { EncabezadoPantalla, SinResultados } from "../piezas";

export default function Solicitudes({ solicitudes, cargando, onResponder, onVolver, onAgenda }) {
  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo="Solicitudes" onVolver={onVolver} />
        {solicitudes.length > 0 ? (
          <ul className="mt-6 space-y-4">
            {solicitudes.map((r) => (
              <li key={r.id}>
                <TarjetaSolicitud reserva={r} onResponder={onResponder} />
              </li>
            ))}
          </ul>
        ) : cargando ? (
          <SiluetasLista texto="Cargando solicitudes…" cantidad={2} />
        ) : (
          <SinResultados texto="Estás al día, no hay solicitudes por responder." boton="Ver agenda" onClick={onAgenda} />
        )}
      </main>
    </div>
  );
}
