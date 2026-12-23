// Íconos SVG simples. Heredan el color del texto (currentColor),
// así que se pintan con clases como "text-[#e8b65a]".

const Icono = ({ children, className = "w-6 h-6" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const IconoPin = (p) => (
  <Icono {...p}>
    <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z" />
    <circle cx="12" cy="9.5" r="2.5" />
  </Icono>
);

export const IconoCampana = (p) => (
  <Icono {...p}>
    <path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" />
    <path d="M10 20a2 2 0 0 0 4 0" />
  </Icono>
);

export const IconoChevron = ({ dir = "down", ...p }) => {
  const rutas = {
    down: "m6 9 6 6 6-6",
    up: "m6 15 6-6 6 6",
    right: "m9 6 6 6-6 6",
    left: "m15 6-6 6 6 6",
  };
  return (
    <Icono {...p}>
      <path d={rutas[dir]} />
    </Icono>
  );
};

export const IconoMas = (p) => (
  <Icono {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icono>
);

export const IconoCheck = (p) => (
  <Icono {...p}>
    <path d="m5 12 5 5 9-10" />
  </Icono>
);

export const IconoCasa = (p) => (
  <Icono {...p}>
    <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1v-8Z" />
  </Icono>
);

export const IconoBrujula = (p) => (
  <Icono {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" />
  </Icono>
);

export const IconoPersona = (p) => (
  <Icono {...p}>
    <circle cx="12" cy="8" r="4" />
    <path d="M4 21a8 8 0 0 1 16 0" />
  </Icono>
);

export const IconoReloj = (p) => (
  <Icono {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icono>
);

export const IconoGrupo = (p) => (
  <Icono {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
    <path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6.5 6.5 0 0 1 3.5 6" />
  </Icono>
);

export const IconoCalendario = (p) => (
  <Icono {...p}>
    <rect x="3.5" y="5" width="17" height="15" rx="2" />
    <path d="M3.5 10h17M8 3v4M16 3v4" />
  </Icono>
);

export const IconoMapa = (p) => (
  <Icono {...p}>
    <path d="m9 4-5.5 2v14L9 18l6 2 5.5-2V4L15 6 9 4Z" />
    <path d="M9 4v14M15 6v14" />
  </Icono>
);

export const IconoBalon = (p) => (
  <Icono {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m12 8 3.8 2.8-1.4 4.4H9.6L8.2 10.8 12 8ZM12 8V3M15.8 10.8l4.7-1.5M14.4 15.2l2.9 4M9.6 15.2l-2.9 4M8.2 10.8 3.5 9.3" />
  </Icono>
);

export const IconoLupa = (p) => (
  <Icono {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </Icono>
);

export const IconoMira = (p) => (
  <Icono {...p}>
    <circle cx="12" cy="12" r="6.5" />
    <circle cx="12" cy="12" r="1.5" />
    <path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" />
  </Icono>
);

export const IconoRuta = (p) => (
  <Icono {...p}>
    <path d="m12 3 9 9-9 9-9-9 9-9Z" />
    <path d="M9 14.5V12a1.5 1.5 0 0 1 1.5-1.5H15M13 8.5l2 2-2 2" />
  </Icono>
);

export const IconoCerrar = (p) => (
  <Icono {...p}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Icono>
);

export const IconoBandeja = (p) => (
  <Icono {...p}>
    <path d="M4 13 6.5 5h11L20 13v6H4v-6Z" />
    <path d="M4 13h4.5l1.5 2.5h4l1.5-2.5H20" />
  </Icono>
);
