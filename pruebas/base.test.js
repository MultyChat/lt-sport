// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ANA, DUENO, LEO, SOL, crearBase } from "./base";

let base;
beforeAll(async () => {
  base = await crearBase();
}, 60000);
afterAll(() => base.cerrar());

const nuevoPartido = async ({ cupos = 2, dias = 3 } = {}) =>
  (
    await base.sql(
      `insert into matches (creator_id, sport, city, location_text, match_date, start_time, end_time, max_players, court_price)
       values ($1, 'Fútbol', 'Temuco', 'Estadio', current_date + $2::int, '20:00', '21:00', $3, 10000) returning id`,
      [ANA, dias, cupos]
    )
  )[0].id;
const unirse = (quien, partido, a = quien) =>
  base.como(quien, "insert into match_participants (match_id, user_id, status) values ($1, $2, 'joined')", [partido, a]);
const avisosDe = (quien) => base.como(quien, "select * from avisos order by created_at");

describe("unirse a un partido", () => {
  it("rechaza a quien llega cuando está lleno y vuelve a abrir si alguien sale", async () => {
    const id = await nuevoPartido({ cupos: 2 });
    await unirse(ANA, id);
    await unirse(LEO, id);
    await expect(unirse(SOL, id)).rejects.toThrow("Este partido ya está completo.");
    await base.sql("delete from match_participants where match_id = $1 and user_id = $2", [id, LEO]);
    await unirse(SOL, id);
  });

  it("repetirse da el error de duplicado, aunque esté lleno", async () => {
    const id = await nuevoPartido({ cupos: 2 });
    await unirse(ANA, id);
    await unirse(LEO, id);
    await expect(unirse(LEO, id)).rejects.toMatchObject({ code: "23505" });
  });

  it("no deja inscribir a otra persona ni entrar a uno que ya empezó", async () => {
    await expect(unirse(LEO, await nuevoPartido(), SOL)).rejects.toThrow("Solo puedes inscribirte a ti.");
    await expect(unirse(LEO, await nuevoPartido({ dias: -2 }))).rejects.toThrow("Este partido ya comenzó.");
  });
});

describe("editar y cancelar un partido", () => {
  const editar = (quien, id, { inicio = "20:00", fin = "21:00", lugar = "Estadio", cupos = 4, precio = 10000, texto = null, dias = 3 } = {}) =>
    base.como(
      quien,
      "select editar_partido($1, current_date + $2::int, $3, $4, 'Temuco', $5, null, null, $6, $7, $8)",
      [id, dias, inicio, fin, lugar, cupos, precio, texto]
    );
  beforeEach(() => base.sql("delete from avisos"));

  it("avisa a los inscritos lo que cambió, y no a quien organiza", async () => {
    const id = await nuevoPartido({ cupos: 4 });
    await unirse(ANA, id);
    await unirse(LEO, id);
    await editar(ANA, id, { inicio: "21:30", fin: "22:30", lugar: "Complejo M11", precio: 24000 });
    const [aviso, ...otros] = await avisosDe(LEO);
    expect(otros).toHaveLength(0);
    expect(aviso.texto).toMatch(
      /^Cambió tu partido de Fútbol: ahora es el \d\d\/\d\d de 21:30 a 22:30; se juega en Complejo M11, Temuco; la cancha cuesta \$24\.000\.$/
    );
    expect(await avisosDe(ANA)).toHaveLength(0);
    expect(await avisosDe(SOL)).toHaveLength(0);
  });

  it("no avisa si solo cambian la descripción o los cupos", async () => {
    const id = await nuevoPartido({ cupos: 4 });
    await unirse(LEO, id);
    await editar(ANA, id, { cupos: 6, texto: "Traer polera" });
    expect(await avisosDe(LEO)).toHaveLength(0);
    expect((await base.sql("select max_players from matches where id = $1", [id]))[0].max_players).toBe(6);
  });

  it("rechaza a otra persona, menos cupos que inscritos y fechas pasadas", async () => {
    const id = await nuevoPartido({ cupos: 4 });
    for (const p of [ANA, LEO, SOL]) await unirse(p, id);
    await expect(editar(LEO, id)).rejects.toThrow("Solo quien organiza");
    await expect(editar(ANA, id, { cupos: 2 })).rejects.toThrow("Ya hay 3 inscritos");
    await expect(editar(ANA, id, { dias: -2 })).rejects.toThrow("Elige una fecha");
  });

  it("cancelar avisa una sola vez y cierra las inscripciones", async () => {
    const id = await nuevoPartido({ cupos: 4 });
    await unirse(LEO, id);
    await expect(base.como(LEO, "select cancelar_partido($1)", [id])).rejects.toThrow("Solo quien organiza");
    await base.como(ANA, "select cancelar_partido($1)", [id]);
    await expect(base.como(ANA, "select cancelar_partido($1)", [id])).rejects.toThrow();
    await expect(unirse(SOL, id)).rejects.toThrow("Este partido fue cancelado.");
    await expect(editar(ANA, id)).rejects.toThrow("Este partido fue cancelado.");
    const avisos = await avisosDe(LEO);
    expect(avisos).toHaveLength(1);
    expect(avisos[0].texto).toMatch(/^Se canceló el partido de Fútbol del \d\d\/\d\d a las 20:00 en Estadio\.$/);
  });

  it("cada persona solo marca como leído lo suyo y nadie inventa avisos", async () => {
    const id = await nuevoPartido({ cupos: 4 });
    await unirse(LEO, id);
    await base.como(ANA, "select cancelar_partido($1)", [id]);
    await base.como(SOL, "update avisos set read_at = now()");
    expect((await avisosDe(LEO))[0].read_at).toBeNull();
    await base.como(LEO, "update avisos set read_at = now()");
    expect((await avisosDe(LEO))[0].read_at).not.toBeNull();
    await expect(base.como(LEO, "update avisos set texto = 'x'")).rejects.toThrow(/permission denied/);
    await expect(
      base.como(ANA, "insert into avisos (user_id, match_id, tipo, texto) values ($1, $2, 'cambio', 'x')", [LEO, id])
    ).rejects.toThrow(/permission denied/);
  });
});

describe("reservar una cancha", () => {
  let cancha;
  beforeEach(async () => {
    const [{ id }] = await base.sql("insert into venues (owner_id, name) values ($1, 'R') returning id", [DUENO]);
    cancha = (await base.sql("insert into courts (venue_id, name) values ($1, 'C1') returning id", [id]))[0].id;
  });
  const reservar = async (quien, inicio, fin, { dias = 2, estado = "pending" } = {}) =>
    (
      await base.como(
        quien,
        `insert into bookings (court_id, user_id, booking_date, start_time, end_time, status, payment_status)
         values ($1, $2, current_date + $3::int, $4, $5, $6, 'unpaid') returning id`,
        [cancha, quien, dias, inicio, fin, estado]
      )
    )[0].id;
  const aprobar = (id) => base.como(DUENO, "update bookings set status = 'confirmed' where id = $1", [id]);

  it("no deja dos reservas a la misma hora, pero sí una después de otra", async () => {
    await reservar(LEO, "20:00", "21:00");
    await expect(reservar(SOL, "20:00", "21:00")).rejects.toThrow("Alguien acaba de pedir esa hora.");
    await expect(reservar(SOL, "20:30", "21:30")).rejects.toThrow("Alguien acaba de pedir esa hora.");
    await reservar(SOL, "21:00", "22:00");
    await reservar(SOL, "20:00", "21:00", { dias: 3 });
  });

  it("trata las 00:00 como el final del día", async () => {
    await reservar(LEO, "23:00", "00:00");
    await expect(reservar(SOL, "23:00", "00:00")).rejects.toThrow("Alguien acaba de pedir esa hora.");
    await reservar(SOL, "22:00", "23:00");
  });

  it("al cancelar, la hora queda libre", async () => {
    const id = await reservar(LEO, "20:00", "21:00");
    await expect(base.como(SOL, "select cancelar_reserva($1)", [id])).rejects.toThrow();
    await base.como(LEO, "select cancelar_reserva($1)", [id]);
    await reservar(SOL, "20:00", "21:00");
  });

  it("nadie aprueba su propia solicitud al crearla, ni reserva en el pasado o en una cancha en pausa", async () => {
    await expect(reservar(LEO, "20:00", "21:00", { estado: "confirmed" })).rejects.toThrow("debe aprobarla el recinto");
    await expect(reservar(LEO, "20:00", "21:00", { dias: -2 })).rejects.toThrow("Esa hora ya pasó.");
    await base.sql("update courts set is_active = false where id = $1", [cancha]);
    await expect(reservar(LEO, "20:00", "21:00")).rejects.toThrow("no está recibiendo reservas");
  });

  it("con solicitudes repetidas de antes, se aprueba una sola", async () => {
    const a = await reservar(LEO, "20:00", "21:00");
    await base.sql("alter table bookings disable trigger controlar_horario");
    const b = await reservar(SOL, "20:00", "21:00");
    await base.sql("alter table bookings enable trigger controlar_horario");
    await aprobar(a);
    await expect(aprobar(b)).rejects.toThrow("Ya aprobaste otra reserva");
  });
});
