// Utilidades de ubicación. Un "punto" es siempre [longitud, latitud], como lo pide MapLibre.

// Punto de un partido o recinto, o null si nadie lo ha marcado en el mapa.
export const puntoDe = (fila) =>
  fila?.lat != null && fila?.lng != null ? [fila.lng, fila.lat] : null;

// Distancia en metros entre dos puntos (fórmula de Haversine).
export const distanciaMetros = ([lng1, lat1], [lng2, lat2]) => {
  const R = 6371000;
  const rad = (g) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
};

// 340 -> "340 m", 1250 -> "1,3 km"
export const textoDistancia = (metros) => {
  if (metros < 1000) return `${Math.max(10, Math.round(metros / 10) * 10)} m`;
  const km = metros / 1000;
  return `${km.toLocaleString("es-CL", { maximumFractionDigits: km < 10 ? 1 : 0 })} km`;
};

// Abre Google Maps con la ruta. Sin "origin", Google parte desde donde está la persona,
// así que nuestra app no necesita conocer ni enviar su ubicación.
export const enlaceComoLlegar = ([lng, lat]) =>
  `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;

// Lee "-38.7427, -72.6196" (como lo copia Google Maps). Devuelve null si no es un punto de Chile.
export const leerCoordenadas = (texto) => {
  const partes = texto.match(/(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)/);
  if (!partes) return null;
  const lat = Number(partes[1]);
  const lng = Number(partes[2]);
  const enChile = lat > -56.5 && lat < -17 && lng > -110 && lng < -66;
  return enChile ? [lng, lat] : null;
};

// Pide la ubicación al navegador. Si falla, el error trae un mensaje para mostrar.
export const pedirUbicacion = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error("Este navegador no permite obtener tu ubicación."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve([coords.longitude, coords.latitude]),
      (e) =>
        reject(
          new Error(
            e.code === 1
              ? "Permite el acceso a tu ubicación en el navegador para usar esta opción."
              : "No pudimos obtener tu ubicación. Inténtalo de nuevo."
          )
        ),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
