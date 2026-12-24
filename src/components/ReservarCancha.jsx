import { useCallback, useEffect, useState } from "react";
import TiraDias from "./TiraDias";
import { EncabezadoPantalla } from "./piezas";
import { fechaCorta } from "../lib/deportes";
import { claseOpcion, clasePrincipal } from "../lib/estilos";
import { formatoCLP } from "../lib/formato";
import { HORAS_CANCHA, diasDesde, hoy, minutos, reservaEn, textoHora, yaEmpezo } from "../lib/horas";

// cargarAgenda(canchaId, desde, hasta) devuelve las reservas vigentes, o null si falló.
// onReservar(cancha, fecha, hora) devuelve un mensaje de error, o null si salió bien.
export default function ReservarCancha({ cancha, cargarAgenda, onReservar, onVolver }) {
  const [dias] = useState(() => diasDesde(hoy(), 14));
  const [dia, setDia] = useState(dias[0]);
  const [hora, setHora] = useState("");
  const [agenda, setAgenda] = useState(null); // null mientras carga
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");

  const cargar = useCallback(async () => {
    const reservas = await cargarAgenda(cancha.id, dias[0], dias.at(-1));
    if (reservas) setAgenda(reservas);
    else setError("No pudimos cargar los horarios. Vuelve a intentarlo.");
    // cargarAgenda cambia en cada render de App, pero hace siempre lo mismo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cancha.id, dias]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    cargar();
  }, [cargar]);

  const libre = (h) => !yaEmpezo(dia, h) && !reservaEn(agenda, dia, h);
  const quedanLibres = agenda && HORAS_CANCHA.some(libre);

  const solicitar = async () => {
    setEnviando(true);
    setError("");
    const mensaje = await onReservar(cancha, dia, hora);
    setEnviando(false);
    if (mensaje) {
      setError(mensaje);
      setHora("");
      await cargar();
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className={`max-w-md mx-auto px-5 pt-6 ${hora ? "pb-36" : "pb-8"}`}>
        <EncabezadoPantalla titulo="Reservar" onVolver={onVolver} />

        <section className="mt-5">
          <h2 className="text-2xl font-semibold break-words">{cancha.name}</h2>
          <p className="mt-1 text-[15px] text-zinc-400 break-words">
            {[cancha.venues?.name, cancha.sport].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-1 text-[15px] text-[#f6cf86]">{formatoCLP(cancha.price_per_hour)} la hora</p>
        </section>

        <TiraDias
          dias={dias}
          dia={dia}
          onElegir={(d) => {
            setDia(d);
            setHora("");
            setError("");
          }}
          className="mt-6 -mx-5 px-5"
        />

        <h3 className="mt-6 text-lg font-medium">{fechaCorta(dia)}</h3>
        {error && <p role="alert" className="mt-2 text-sm text-red-300">{error}</p>}

        {!agenda ? (
          !error && <p className="mt-4 text-zinc-400">Cargando horarios…</p>
        ) : (
          <>
            {!quedanLibres && <p className="mt-2 text-sm text-zinc-400">No quedan horas libres este día. Prueba con otro.</p>}
            <div className="mt-3 grid grid-cols-3 gap-2">
              {HORAS_CANCHA.map((h) => {
                const disponible = libre(h);
                return (
                  <button
                    key={h}
                    disabled={!disponible}
                    onClick={() => setHora(h)}
                    aria-pressed={hora === h}
                    className={`${claseOpcion(hora === h)} py-2.5`}
                  >
                    {h}
                    <span className="block text-xs font-normal opacity-70">
                      {disponible ? "Libre" : yaEmpezo(dia, h) ? "Ya pasó" : "Ocupada"}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </main>

      {hora && (
        <div className="fixed inset-x-0 bottom-[84px] z-10 bg-gradient-to-t from-[#0b0a08] via-[#0b0a08] to-transparent pt-6">
          <div className="max-w-md mx-auto px-5 pb-3">
            <button onClick={solicitar} disabled={enviando} className={clasePrincipal}>
              {enviando
                ? "Enviando…"
                : `Solicitar ${hora} – ${textoHora(minutos(hora) + 60)} · ${formatoCLP(cancha.price_per_hour)}`}
            </button>
            <p className="mt-2 text-center text-xs text-zinc-400">El recinto debe aprobar tu solicitud.</p>
          </div>
        </div>
      )}
    </div>
  );
}
