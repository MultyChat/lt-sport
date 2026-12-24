// Recibe las notificaciones aunque la app esté cerrada. No guarda páginas ni datos.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("push", (e) => {
  let aviso = {};
  try {
    aviso = e.data.json();
  } catch {
    // Sin datos legibles se muestra un aviso general: el navegador exige mostrar algo.
  }
  e.waitUntil(
    self.registration.showNotification(aviso.titulo || "LT Sport", {
      body: aviso.texto || "Tienes novedades en la app.",
      icon: "/icono-192.png",
      lang: "es-CL",
      data: { ruta: aviso.ruta || "/" },
    })
  );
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
