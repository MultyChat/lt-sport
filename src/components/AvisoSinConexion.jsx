import { useConexion } from "../lib/conexion";

// El contenedor existe siempre para que los lectores de pantalla anuncien el cambio.
export default function AvisoSinConexion() {
  const conectado = useConexion();
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-28 z-40 mx-auto max-w-md px-5 text-center font-display">
      {!conectado && (
        <p className="inline-block rounded-full border border-white/15 bg-[#1f1c17] px-4 py-2 text-sm text-zinc-100 shadow-xl shadow-black/60">
          Sin internet. Lo que ves puede no estar al día.
        </p>
      )}
    </div>
  );
}
