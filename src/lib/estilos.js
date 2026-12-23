// Clases que se repiten en los formularios y botones de toda la app.
export const claseCampo =
  "mt-1 w-full rounded-xl border border-white/10 bg-[#15130f] px-3 py-2.5 text-[15px] text-white placeholder:text-zinc-500 outline-none focus:border-[#e8b65a]/60 [color-scheme:dark]";

export const clasePrincipal =
  "w-full rounded-2xl bg-gradient-to-b from-[#f6cf86] to-[#d99a3e] py-3.5 text-base font-semibold text-black disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e8b65a]";

export const claseSecundario =
  "rounded-xl border border-white/10 px-4 py-2.5 text-[15px] text-zinc-200 hover:border-[#e8b65a]/50 focus-visible:outline-2 focus-visible:outline-[#e8b65a]";

// Botón redondeado que se marca en dorado al elegirlo.
export const claseOpcion = (elegida) =>
  `rounded-xl border text-[15px] focus-visible:outline-2 focus-visible:outline-[#e8b65a] disabled:opacity-30 ${
    elegida
      ? "border-[#e8b65a] bg-[#e8b65a] text-black font-semibold"
      : "border-white/10 bg-[#15130f] text-zinc-200 enabled:hover:border-[#e8b65a]/50"
  }`;
