import { diaNumero, diaSemana, hoy, mesCorto } from "../lib/horas";

// Fila de días para tocar. Con marcas = { "2026-12-23": 2 }, en vez del mes se muestra
// cuántas reservas hay ese día, y los días se angostan para que quepa la semana.
export default function TiraDias({ dias, dia, onElegir, marcas, className = "" }) {
  const actual = hoy();
  return (
    <div role="group" aria-label="Elegir día" className={`flex overflow-x-auto sin-scroll ${marcas ? "gap-1.5" : "gap-2"} ${className}`}>
      {dias.map((d) => {
        const elegido = d === dia;
        const n = marcas?.[d] ?? 0;
        return (
          <button
            key={d}
            type="button"
            onClick={() => onElegir(d)}
            aria-pressed={elegido}
            aria-label={`${d === actual ? "Hoy, " : ""}${diaSemana(d)} ${diaNumero(d)} de ${mesCorto(d)}${n ? `, ${n} ${n === 1 ? "reserva" : "reservas"}` : ""}`}
            className={`flex-1 shrink-0 rounded-2xl border py-2 ${marcas ? "min-w-10" : "min-w-14 px-2"} text-center focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#e8b65a] ${
              elegido
                ? "border-[#e8b65a] bg-[#e8b65a] text-black"
                : "border-white/10 bg-[#1a1815] text-zinc-200 hover:border-[#e8b65a]/50"
            }`}
          >
            <span className="block text-xs">{d === actual ? "Hoy" : diaSemana(d)}</span>
            <span className="block text-lg font-semibold leading-6">{diaNumero(d)}</span>
            {!marcas ? (
              <span className="block text-[11px] leading-4 opacity-70">{mesCorto(d)}</span>
            ) : (
              <span
                className={`mx-auto block h-4 w-5 rounded-full text-[11px] font-semibold leading-4 ${
                  n === 0 ? "" : elegido ? "bg-black text-[#f6cf86]" : "bg-[#e8b65a] text-black"
                }`}
              >
                {n || ""}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
