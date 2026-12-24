import { EncabezadoPantalla, SinResultados } from "./piezas";

// Lo que se ve mientras una pantalla no tiene sus datos: cargando, error o "no existe".
export default function EstadoCarga({ titulo, carga, vacio, onVolver }) {
  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo={titulo} etiquetaVolver="Volver" onVolver={onVolver} />
        {carga?.error ? (
          <div role="alert">
            <SinResultados texto={carga.error} boton="Reintentar" onClick={carga.recargar} />
          </div>
        ) : carga?.cargando ? (
          <p role="status" className="mt-16 text-center text-zinc-400">Cargando…</p>
        ) : (
          <SinResultados texto={vacio} boton="Volver" onClick={onVolver} />
        )}
      </main>
    </div>
  );
}
