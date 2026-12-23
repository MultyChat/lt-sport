// Crédito obligatorio de los datos y el estilo del mapa. Va aparte del que trae
// MapLibre porque nuestros paneles lo taparían.
export default function Creditos({ className = "" }) {
  return (
    <p className={`text-[11px] text-zinc-400 ${className}`}>
      ©{" "}
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline">
        OpenStreetMap
      </a>{" "}
      ©{" "}
      <a href="https://carto.com/attributions" target="_blank" rel="noreferrer" className="underline">
        CARTO
      </a>
    </p>
  );
}
