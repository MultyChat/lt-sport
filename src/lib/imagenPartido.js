// Imagen del partido para compartir (1080 x 1350, el formato vertical de redes y WhatsApp).
import { ESTILO_DEPORTE, tipoDeporte } from "./deportes";

const ANCHO = 1080;
const ALTO = 1350;
const MARGEN = 80;
const letra = (peso, px) => `${peso} ${px}px "Outfit Variable", system-ui, sans-serif`;

const cargarFoto = async (src) => {
  const foto = new Image();
  foto.src = src;
  await foto.decode();
  return foto;
};

// Parte el texto en renglones; lo que no cabe en "maximo" renglones termina en "…".
export const enRenglones = (texto, cabe, maximo) => {
  const renglones = [""];
  for (const palabra of texto.split(/\s+/).filter(Boolean)) {
    const ultimo = renglones.at(-1);
    const junto = ultimo ? `${ultimo} ${palabra}` : palabra;
    if (cabe(junto) || !ultimo) renglones[renglones.length - 1] = junto;
    else renglones.push(palabra);
  }
  const visibles = renglones.slice(0, maximo);
  let ultimo = visibles.at(-1);
  if (renglones.length > maximo || !cabe(ultimo)) {
    while (ultimo && !cabe(`${ultimo}…`)) ultimo = ultimo.slice(0, -1);
    visibles[visibles.length - 1] = `${ultimo.trimEnd()}…`;
  }
  return visibles;
};

// datos: { deporte, fecha, hora, lugar, cupos, precio }, textos ya listos para mostrar.
export const imagenPartido = async ({ deporte, fecha, hora, lugar, cupos, precio }) => {
  const lienzo = document.createElement("canvas");
  lienzo.width = ANCHO;
  lienzo.height = ALTO;
  const c = lienzo.getContext("2d");
  await document.fonts.load(letra(700, 100));
  const foto = await cargarFoto(ESTILO_DEPORTE[tipoDeporte(deporte)].foto);

  // La foto cubre lo de arriba y se funde con el fondo.
  const altoFoto = 800;
  c.fillStyle = "#0b0a08";
  c.fillRect(0, 0, ANCHO, ALTO);
  // Algunas fotos traen las esquinas redondeadas: un poco más grande no se ven.
  const escala = 1.1 * Math.max(ANCHO / foto.naturalWidth, altoFoto / foto.naturalHeight);
  const [w, h] = [foto.naturalWidth * escala, foto.naturalHeight * escala];
  c.save();
  c.beginPath();
  c.rect(0, 0, ANCHO, altoFoto);
  c.clip();
  c.drawImage(foto, (ANCHO - w) / 2, (altoFoto - h) / 2, w, h);
  c.restore();
  const sombra = c.createLinearGradient(0, 0, 0, altoFoto);
  [[0, 0.55], [0.3, 0.1], [0.55, 0.25], [1, 1]].forEach(([en, opacidad]) => sombra.addColorStop(en, `rgba(11,10,8,${opacidad})`));
  c.fillStyle = sombra;
  c.fillRect(0, 0, ANCHO, altoFoto + 1);

  const dorado = c.createLinearGradient(MARGEN, 0, 700, 0);
  dorado.addColorStop(0, "#f6cf86");
  dorado.addColorStop(1, "#d99a3e");

  const escribir = (texto, y, fuente, color, maximo = 1) => {
    c.font = fuente;
    c.fillStyle = color;
    const alto = parseInt(fuente.split(" ")[1], 10) * 1.2;
    const renglones = enRenglones(texto, (t) => c.measureText(t).width <= ANCHO - MARGEN * 2, maximo);
    renglones.forEach((r, i) => c.fillText(r, MARGEN, y + i * alto));
    return y + renglones.length * alto;
  };

  escribir("LT Sport", 130, letra(700, 60), dorado);
  let y = escribir(`¡Juguemos ${deporte}!`, 690, letra(700, 100), "#ffffff", 2);
  y = escribir(fecha, y + 10, letra(600, 56), dorado);
  y = escribir(hora, y + 8, letra(500, 50), "#e4e4e7");
  escribir(lugar, y + 8, letra(400, 46), "#d4d4d8", 2);

  // Abajo: los cupos en una etiqueta dorada, y el precio al lado.
  c.font = letra(600, 46);
  const ancho = c.measureText(cupos).width + 80;
  c.fillStyle = dorado;
  c.beginPath();
  c.roundRect(MARGEN, ALTO - 170, ancho, 90, 45);
  c.fill();
  c.fillStyle = "#0b0a08";
  c.fillText(cupos, MARGEN + 40, ALTO - 109);
  if (precio) {
    c.font = letra(400, 42);
    c.fillStyle = "#d4d4d8";
    c.fillText(precio, MARGEN + ancho + 36, ALTO - 110);
  }

  const archivo = await new Promise((listo) => lienzo.toBlob(listo, "image/jpeg", 0.88));
  return new File([archivo], "partido-lt-sport.jpg", { type: "image/jpeg" });
};

// Compartir archivos no existe en todos los navegadores.
export const puedeCompartirImagen = () => {
  try {
    return Boolean(navigator.canShare?.({ files: [new File([""], "p.jpg", { type: "image/jpeg" })] }));
  } catch {
    return false;
  }
};
