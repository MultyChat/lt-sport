import { clasePrincipal, claseSecundario } from "../lib/estilos";

// Cuando no se puede mostrar la pantalla: siempre queda una salida.
export default function PantallaFalla({ titulo, texto, onReintentar, onInicio }) {
  return (
    <div className="flex min-h-screen items-center bg-[#0b0a08] font-display text-white">
      <main role="alert" className="mx-auto w-full max-w-md px-5 py-10 text-center">
        <p className="bg-gradient-to-r from-[#f6cf86] to-[#d99a3e] bg-clip-text text-3xl font-bold text-transparent">LT Sport</p>
        <h1 className="mt-6 text-xl font-medium">{titulo}</h1>
        <p className="mt-2 text-[15px] text-zinc-300">{texto}</p>
        <button onClick={onReintentar} className={`mt-6 ${clasePrincipal}`}>Reintentar</button>
        {onInicio && (
          <button onClick={onInicio} className={`mt-3 min-h-11 w-full ${claseSecundario}`}>Ir al inicio</button>
        )}
      </main>
    </div>
  );
}
