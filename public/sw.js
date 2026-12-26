// Recibe las notificaciones aunque la app esté cerrada, y muestra una pantalla propia si se
// abre sin internet. No guarda datos ni otras páginas: siempre se usa la última versión.
const SIN_CONEXION = "/sin-conexion.html";
const GUARDADO = "sin-conexion-1"; // cambiar el número si cambia esa página

self.addEventListener("install", (e) => {
  self.skipWaiting();
  // Si no se puede guardar, las notificaciones funcionan igual.
  e.waitUntil(caches.open(GUARDADO).then((c) => c.add(SIN_CONEXION)).catch(() => {}));
});
self.addEventListener("activate", (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== GUARDADO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  )
);

self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(async () => (await caches.match(SIN_CONEXION)) ?? Response.error()));
});

self.addEventListener("push", (e) => {
  let aviso = {};
  try {
    aviso = e.data.json();
  } catch {
    // Sin datos legibles se muestra un aviso general: el navegador exige mostrar algo.
  }
  const mostrar = self.registration.showNotification(aviso.titulo || "LT Sport", {
    body: aviso.texto || "Tienes novedades en la app.",
    icon: "/icono-192.png",
    lang: "es-CL",
    vibrate: [200, 100, 200],
    requireInteraction: true, // se queda a la vista hasta que la persona la toque o la quite
    data: { ruta: aviso.ruta || "/" },
  });
  // Si la app está abierta, la campana se actualiza al momento.
  const avisar = self.clients
    .matchAll({ type: "window", includeUncontrolled: true })
    .then((ventanas) => ventanas.forEach((v) => v.postMessage({ nuevo: true })));
  e.waitUntil(Promise.all([mostrar, avisar]));
});

// Al tocarla, abre esa pantalla en la app si ya está abierta, o la abre.
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const { ruta } = e.notification.data;
  e.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (ventanas) => {
      const abierta = ventanas[0];
      if (!abierta) return self.clients.openWindow(ruta);
      abierta.postMessage({ ruta });
      return abierta.focus();
    })
  );
});
