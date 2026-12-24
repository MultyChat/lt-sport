// @vitest-environment node
// Servicio enviar-avisos: se prueba descifrando lo que recibiría el navegador.
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from "node:crypto";
import { Buffer } from "node:buffer";
import { beforeEach, expect, it, vi } from "vitest";

vi.stubGlobal("Deno", {
  serve: () => {},
  env: { get: (n) => ({ SUPABASE_URL: "https://base.test", SUPABASE_SERVICE_ROLE_KEY: "eyJprueba" })[n] },
});
const { atender } = await import("../supabase/functions/enviar-avisos/index.ts");

const b64 = (b) => Buffer.from(b).toString("base64url");
const navegador = createECDH("prime256v1");
navegador.generateKeys();
const auth = randomBytes(16);

// Lo que hace el navegador al recibirla (RFC 8291).
const descifrar = (cuerpo) => {
  const c = Buffer.from(cuerpo);
  const salt = c.subarray(0, 16);
  const servidor = c.subarray(21, 21 + c[20]);
  const cifrado = c.subarray(21 + c[20]);
  const derivar = (origen, sal, info, n) => Buffer.from(hkdfSync("sha256", origen, sal, info, n));
  const info = Buffer.concat([Buffer.from("WebPush: info\0"), navegador.getPublicKey(), servidor]);
  const secreto = derivar(navegador.computeSecret(servidor), auth, info, 32);
  const d = createDecipheriv(
    "aes-128-gcm",
    derivar(secreto, salt, "Content-Encoding: aes128gcm\0", 16),
    derivar(secreto, salt, "Content-Encoding: nonce\0", 12)
  );
  d.setAuthTag(cifrado.subarray(-16));
  const claro = Buffer.concat([d.update(cifrado.subarray(0, -16)), d.final()]);
  expect(claro.at(-1)).toBe(2);
  return JSON.parse(claro.subarray(0, -1).toString());
};

let clave, pendientes, enviados, borrados, estado;
beforeEach(() => {
  clave = null;
  enviados = [];
  borrados = [];
  estado = () => 201;
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (url, o = {}) => {
    const { pathname, host, searchParams } = new URL(url);
    if (host !== "base.test") {
      enviados.push({ url, ...o });
      const s = estado(url);
      if (s === "caido") throw new Error("sin conexión");
      return new Response(null, { status: s });
    }
    expect(o.headers.Authorization).toBe("Bearer eyJprueba");
    if (pathname.endsWith("/clave_notificaciones")) {
      if (o.method === "POST") clave ??= JSON.parse(o.body);
      return Response.json(o.method === "POST" ? null : clave ? [clave] : []);
    }
    if (o.method === "DELETE") borrados.push(searchParams.get("endpoint"));
    return Response.json(pathname.includes("/rpc/") ? pendientes : null);
  });
});
const envio = (n) => ({
  endpoint: `https://fcm.googleapis.com/fcm/send/${n}`, p256dh: b64(navegador.getPublicKey()), auth: b64(auth),
  tipo: "reserva_si", texto: "Aprobaron tu reserva en Cancha 1, Ñielol.", ruta: "/reserva/1", vence_at: null,
});
const llamar = (method) => atender(new Request("https://f.test", { method }));

it("crea la clave una sola vez y entrega solo la pública", async () => {
  const uno = await (await llamar("GET")).json();
  const dos = await (await llamar("GET")).json();
  expect(uno).toEqual({ clave: clave.publica });
  expect(dos).toEqual(uno);
  expect(Buffer.from(uno.clave, "base64url")).toHaveLength(65);
});

it("el navegador puede leer el mensaje y la firma es válida", async () => {
  pendientes = [envio(1)];
  expect((await llamar("POST")).status).toBe(200);
  const [e] = enviados;
  expect(descifrar(e.body)).toEqual({ titulo: "Reserva aprobada", texto: pendientes[0].texto, ruta: "/reserva/1" });

  const [, jwt, k] = e.headers.Authorization.match(/^vapid t=(\S+), k=(\S+)$/);
  const [cabeza, datos, firma] = jwt.split(".");
  expect(k).toBe(clave.publica);
  expect(JSON.parse(Buffer.from(datos, "base64url")).aud).toBe("https://fcm.googleapis.com");
  const { kty, crv, x, y } = clave.privada;
  const publica = createPublicKey({ key: { kty, crv, x, y }, format: "jwk" });
  expect(
    verify("sha256", Buffer.from(`${cabeza}.${datos}`), { key: publica, dsaEncoding: "ieee-p1363" }, Buffer.from(firma, "base64url"))
  ).toBe(true);
});

it("si un envío falla siguen los demás, y olvida los teléfonos que ya no existen", async () => {
  pendientes = [envio(1), envio(2), envio(3)];
  estado = (url) => (url.endsWith("1") ? 410 : url.endsWith("2") ? "caido" : 201);
  expect((await llamar("POST")).status).toBe(200);
  expect(enviados).toHaveLength(3);
  expect(borrados).toEqual(["eq.https://fcm.googleapis.com/fcm/send/1"]);
});
