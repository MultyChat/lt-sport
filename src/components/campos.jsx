// Campos que comparten el registro, el perfil y el recinto.
import { IconoBalon, IconoCasa } from "./iconos";
import { chileRegions } from "../data/chileCities";
import { claseCampo } from "../lib/estilos";

export function SelectorComuna({ valor, onCambiar }) {
  const enLista = chileRegions.some((r) => r.cities.includes(valor));
  return (
    <select value={valor} onChange={(e) => onCambiar(e.target.value)} className={claseCampo}>
      <option value="">Elige una comuna</option>
      {valor && !enLista && <option value={valor}>{valor}</option>}
      {chileRegions.map((r) => (
        <optgroup key={r.region} label={r.region}>
          {r.cities.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

// "id" es el valor que guarda Supabase en profiles.role.
const ROLES = [
  { id: "player", titulo: "Jugador", detalle: "Busco y organizo partidos", Icono: IconoBalon },
  { id: "venue_admin", titulo: "Administrador de cancha", detalle: "Gestiono un recinto y sus reservas", Icono: IconoCasa },
];

export function SelectorRol({ valor, onCambiar }) {
  return (
    <fieldset>
      <legend>Uso LT Sport como</legend>
      <div className="mt-2 space-y-2">
        {ROLES.map(({ id, titulo, detalle, Icono }) => {
          const elegido = valor === id;
          return (
            <label
              key={id}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 has-focus-visible:outline-2 has-focus-visible:outline-[#e8b65a] ${
                elegido ? "border-[#e8b65a] bg-[#e8b65a]/10" : "border-white/10 bg-[#15130f]"
              }`}
            >
              <input type="radio" name="rol" value={id} checked={elegido} onChange={() => onCambiar(id)} className="sr-only" />
              <Icono className={`w-6 h-6 shrink-0 ${elegido ? "text-[#e8b65a]" : "text-zinc-400"}`} />
              <span>
                <span className="block text-[15px] text-zinc-100">{titulo}</span>
                <span className="block">{detalle}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
