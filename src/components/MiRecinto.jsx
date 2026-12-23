import { useState } from "react";
import CampoUbicacion from "./CampoUbicacion";
import { EncabezadoPantalla } from "./piezas";
import { chileRegions } from "../data/chileCities";
import { puntoDe } from "../lib/geo";

const claseCampo =
  "mt-1 w-full rounded-xl border border-white/10 bg-[#15130f] px-3 py-2.5 text-[15px] text-white outline-none focus:border-[#e8b65a]/60 [color-scheme:dark]";

// recinto: el ya registrado, o null para mostrar el formulario.
// onGuardar y onUbicar devuelven un mensaje de error, o null si salió bien.
export default function MiRecinto({ recinto, ciudadInicial, onGuardar, onUbicar, onVolver }) {
  const [datos, setDatos] = useState({ name: "", city: ciudadInicial || "", address: "", phone: "", description: "" });
  const [punto, setPunto] = useState(puntoDe(recinto));
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState(null); // { error: boolean, texto }

  const cambiar = (campo) => (e) => setDatos((d) => ({ ...d, [campo]: e.target.value }));

  const guardar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    setMensaje(null);
    const error = recinto ? await onUbicar(recinto, punto) : await onGuardar({ ...datos, punto });
    setEnviando(false);
    setMensaje(error ? { error: true, texto: error } : { error: false, texto: "Ubicación guardada." });
  };

  const listo = recinto ? true : datos.name.trim() && datos.city;

  return (
    <div className="min-h-screen bg-[#0b0a08] text-white font-display">
      <main className="max-w-md mx-auto px-5 pt-6 pb-8">
        <EncabezadoPantalla titulo="Mi recinto" onVolver={onVolver} />

        <form onSubmit={guardar} className="mt-6 rounded-3xl border border-white/10 bg-[#17150f] p-5 space-y-4 text-sm text-zinc-400">
          {recinto ? (
            <div>
              <h2 className="text-xl font-medium text-white break-words">{recinto.name}</h2>
              <p className="mt-1 text-[15px] break-words">
                {[recinto.address, recinto.city].filter(Boolean).join(" · ")}
              </p>
              {recinto.phone && <p className="mt-1 text-[15px]">{recinto.phone}</p>}
            </div>
          ) : (
            <>
              <label className="block">
                Nombre del recinto
                <input type="text" value={datos.name} onChange={cambiar("name")} className={claseCampo} />
              </label>
              <label className="block">
                Comuna
                <select value={datos.city} onChange={cambiar("city")} className={claseCampo}>
                  <option value="">Elige una comuna</option>
                  {chileRegions.map((r) => (
                    <optgroup key={r.region} label={r.region}>
                      {r.cities.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="block">
                Dirección
                <input type="text" value={datos.address} onChange={cambiar("address")} className={claseCampo} />
              </label>
              <label className="block">
                Teléfono de contacto
                <input type="tel" value={datos.phone} onChange={cambiar("phone")} className={claseCampo} />
              </label>
              <label className="block">
                Descripción
                <textarea rows={3} value={datos.description} onChange={cambiar("description")} className={claseCampo} />
              </label>
            </>
          )}

          <div>
            <p className="mb-1">Ubicación en el mapa</p>
            <CampoUbicacion ciudad={recinto?.city || datos.city} punto={punto} onCambiar={setPunto} />
            <p className="mt-2 text-zinc-500">Con el punto marcado, los jugadores ven tu recinto en el mapa y saben cómo llegar.</p>
          </div>

          {mensaje && (
            <p role={mensaje.error ? "alert" : "status"} className={mensaje.error ? "text-red-300" : "text-emerald-300"}>
              {mensaje.texto}
            </p>
          )}

          <button
            type="submit"
            disabled={!listo || enviando}
            className="w-full rounded-2xl bg-gradient-to-b from-[#f6cf86] to-[#d99a3e] py-3.5 text-base font-semibold text-black disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b65a]"
          >
            {enviando ? "Guardando…" : recinto ? "Guardar ubicación" : "Guardar recinto"}
          </button>
        </form>
      </main>
    </div>
  );
}
