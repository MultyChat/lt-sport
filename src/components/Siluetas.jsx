// Lo que se ve mientras cargan los datos: la forma de lo que viene, para que la pantalla
// no salte cuando llega. Los lectores de pantalla solo anuncian "Cargando".
const Bloque = ({ className }) => <div className={`rounded-lg bg-white/[0.07] ${className}`} />;

function Contenedor({ texto = "Cargando…", className = "", children }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{texto}</span>
      <div aria-hidden="true" className="contents">{children}</div>
    </div>
  );
}

// Tarjetas del carrusel de Inicio.
export function SiluetasCarrusel() {
  return (
    <Contenedor texto="Buscando partidos…" className="flex gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="w-[150px] shrink-0 animate-pulse overflow-hidden rounded-2xl border border-white/5 bg-[#1a1815]">
          <div className="h-[100px] bg-white/[0.07]" />
          <div className="space-y-2.5 px-3 pb-4 pt-6">
            <Bloque className="h-4 w-1/2" />
            <Bloque className="h-3.5 w-3/4" />
            <Bloque className="h-3.5 w-full" />
            <Bloque className="h-3 w-1/2" />
          </div>
        </div>
      ))}
    </Contenedor>
  );
}

export function SiluetasLista({ texto, cantidad = 3 }) {
  return (
    <Contenedor texto={texto} className="mt-6">
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className="mb-4 animate-pulse rounded-2xl border border-white/10 bg-[#1a1815] p-4">
          <div className="flex gap-4">
            <Bloque className="h-16 w-24 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2.5 pt-1">
              <Bloque className="h-4 w-1/2" />
              <Bloque className="h-3.5 w-4/5" />
            </div>
          </div>
          <Bloque className="mt-5 h-3.5 w-3/5" />
          <Bloque className="mt-3 h-3.5 w-2/5" />
        </div>
      ))}
    </Contenedor>
  );
}

// Un partido, una reserva o un recinto.
export function SiluetaDetalle() {
  return (
    <Contenedor className="mt-4">
      <div className="animate-pulse">
        <Bloque className="h-56 w-full rounded-3xl" />
        <Bloque className="mt-6 h-6 w-2/5" />
        <Bloque className="mt-3 h-4 w-3/5" />
        <div className="mt-6 space-y-5">
          {["w-3/5", "w-2/5", "w-1/2"].map((ancho) => <Bloque key={ancho} className={`h-4 ${ancho}`} />)}
        </div>
      </div>
    </Contenedor>
  );
}
