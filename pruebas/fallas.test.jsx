// Que la app nunca quede en blanco: errores al dibujar y cortes de internet.
import { act, cleanup, fireEvent, configure, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { USUARIO, pedidos, respuestas, supabase } from "./supabaseFalso";
import LimiteError from "../src/components/LimiteError";
import { olvidarCargas } from "../src/lib/carga";
import { ir } from "../src/lib/ruta";
import App from "../src/App";

vi.mock("../src/lib/supabaseClient", () => import("./supabaseFalso"));
window.scrollTo = () => {};
configure({ asyncUtilTimeout: 5000 }); // las pantallas se descargan aparte, y GitHub es más lento

const PERFIL = { id: "yo", full_name: "Yo Prueba", city: "Temuco", role: "player" };
const conInternet = (si) => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(si);
  act(() => void window.dispatchEvent(new Event(si ? "online" : "offline")));
};

beforeEach(() => {
  olvidarCargas();
  pedidos.length = 0;
  for (const c of Object.keys(respuestas)) delete respuestas[c];
  respuestas.profiles = { data: [PERFIL] };
  vi.spyOn(console, "error").mockImplementation(() => {});
  ir("/", { reemplazar: true });
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("si una pantalla falla, lo explica y ofrece salidas", () => {
  const Rota = () => {
    throw new Error("falla");
  };
  render(<LimiteError><Rota /></LimiteError>);
  expect(screen.getByRole("alert").textContent).toContain("Algo no salió bien");
  screen.getByRole("button", { name: "Reintentar" });
  screen.getByRole("button", { name: "Ir al inicio" });
});

it("una pantalla que falla no bloquea las demás", async () => {
  respuestas.matches = { data: [null] }; // datos imposibles: Mis partidos no se puede dibujar
  respuestas.match_participants = { data: [] };
  ir("/partidos", { reemplazar: true });
  render(<App />);
  await screen.findByText("Algo no salió bien");
  fireEvent.click(screen.getByRole("button", { name: "Perfil" }));
  await screen.findByRole("heading", { name: "Mi perfil" });
});

it("abrir la app sin conexión no muestra el acceso, y entra sola al volver internet", async () => {
  const pedir = vi.spyOn(supabase.auth, "getUser");
  pedir.mockResolvedValueOnce({ data: { user: null }, error: { name: "AuthRetryableFetchError" } });
  render(<App />);
  await screen.findByText("No pudimos conectarnos");
  expect(screen.queryByText("Olvidé mi contraseña")).toBeNull();
  pedir.mockResolvedValue({ data: { user: USUARIO }, error: null });
  conInternet(true);
  await screen.findByText("Partidos en Temuco");
});

it("si el perfil no carga, permite reintentar", async () => {
  respuestas.profiles = { error: { code: "", message: "Failed to fetch" } };
  render(<App />);
  await screen.findByText("No pudimos conectarnos");
  respuestas.profiles = { data: [PERFIL] };
  fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
  await screen.findByText("Partidos en Temuco");
});

it("avisa si se corta internet y al volver actualiza los datos", async () => {
  render(<App />);
  await screen.findByText("Partidos en Temuco");
  conInternet(false);
  screen.getByText(/Sin internet\./);
  const antes = pedidos.filter((p) => p.tabla === "matches").length;
  conInternet(true);
  expect(screen.queryByText(/Sin internet\./)).toBeNull();
  await waitFor(() => expect(pedidos.filter((p) => p.tabla === "matches").length).toBeGreaterThan(antes));
});
