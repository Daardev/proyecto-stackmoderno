/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía (legacy sin suite automatizada;
 *              `controllers/vehiculos.controller.js` se ejercía
 *              manualmente con curl/Postman).
 *
 * Cambios clave:
 *   - Se mockea `vehiculosService.*` con `vi.fn()` para aislar el
 *     controller de la persistencia: el controller solo orquesta
 *     req → schema → service → res, y eso es lo que se prueba.
 *   - Las funciones del controller mantienen los mismos nombres
 *     legacy (`listar`, `obtenerPorId`, `crear`, `actualizar`,
 *     `actualizarEstado`, `eliminar`, `eliminarPorPatente`,
 *     `eliminarPorMarca`) para mapeo 1-a-1 con el README original.
 *   - Los tests verifican códigos HTTP (`200`, `201`, `404`,
 *     `400`) que coinciden con la tabla "Códigos HTTP frecuentes"
 *     del README del legacy.
 *
 * Conceptos legacy conservados:
 *   - El controller sigue siendo una capa delgada: si el service
 *     falla, el controller solo llama `next(error)` y el
 *     `error.middleware` se encarga del shape de respuesta, igual
 *     que en el legacy.
 * ============================================================
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const serviceMock = {
  buscarConFiltros: vi.fn(),
  buscarPorId: vi.fn(),
  buscarPorPatente: vi.fn(),
  buscarPorMarca: vi.fn(),
  crear: vi.fn(),
  actualizar: vi.fn(),
  actualizarEstado: vi.fn(),
  eliminar: vi.fn(),
  eliminarPorPatente: vi.fn(),
  eliminarPorMarca: vi.fn(),
};

const uploadMiddleware: unknown = vi.fn();

vi.mock("../../src/services/vehiculos.service", () => ({
  vehiculosService: serviceMock,
}));

vi.mock("../../src/middlewares/upload.middleware", () => ({
  uploadMiddleware: { single: () => uploadMiddleware },
}));

const { vehiculosController } = await import("../../src/controllers/vehiculos.controller");

const buildReq = (overrides: Record<string, unknown> = {}) =>
  ({
    body: {},
    query: {},
    params: {},
    file: undefined,
    ...overrides,
  }) as unknown as Parameters<typeof vehiculosController.listar>[0];

const buildRes = () => {
  const res: Record<string, unknown> = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res as unknown as Parameters<typeof vehiculosController.listar>[1];
};

describe("vehiculosController.listar", () => {
  it("retorna 200 con cantidad + vehiculos cuando OK", async () => {
    serviceMock.buscarConFiltros.mockReset();
    serviceMock.buscarConFiltros.mockResolvedValue([
      { id: "v-1", patente: "AB" },
    ]);

    const req = buildReq();
    const res = buildRes();
    await vehiculosController.listar(req, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      ok: true,
      cantidad: 1,
      vehiculos: [{ id: "v-1", patente: "AB" }],
    });
  });

  it("propaga errores al middleware next (no responde 200)", async () => {
    serviceMock.buscarConFiltros.mockReset();
    serviceMock.buscarConFiltros.mockRejectedValue(new Error("DB fail"));

    const req = buildReq();
    const res = buildRes();
    const next = vi.fn();

    await vehiculosController.listar(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });
});

describe("vehiculosController.obtenerPorId", () => {
  it("lanza 404 si el vehículo no existe", async () => {
    serviceMock.buscarPorId.mockReset();
    serviceMock.buscarPorId.mockResolvedValue(null);

    const next = vi.fn();
    await vehiculosController.obtenerPorId(
      buildReq({ params: { id: "ghost" } }),
      buildRes(),
      next
    );

    expect(next).toHaveBeenCalled();
    const err = next.mock.calls[0][0] as { statusCode: number; code: string };
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe("VEHICULO_NO_ENCONTRADO");
  });
});

describe("vehiculosController.actualizar (verificación del fix 1.1)", () => {
  beforeEach(() => {
    serviceMock.actualizar.mockReset();
  });

  it("lanza 400 SIN_CAMBIOS (no 404) cuando no hay cuerpo ni archivo", async () => {
    const next = vi.fn();
    await vehiculosController.actualizar(
      buildReq({ params: { id: "v-1" }, body: {} }),
      buildRes(),
      next
    );

    expect(next).toHaveBeenCalled();
    const err = next.mock.calls[0][0] as { statusCode: number; code: string };
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("SIN_CAMBIOS");
  });

  it("llama al service cuando hay al menos un cambio", async () => {
    serviceMock.actualizar.mockResolvedValue({ id: "v-1" });

    const res = buildRes();
    const next = vi.fn();
    await vehiculosController.actualizar(
      buildReq({ params: { id: "v-1" }, body: { marca: "X" } }),
      res,
      next
    );

    expect(res.status).toHaveBeenCalledWith(200);
    expect(serviceMock.actualizar).toHaveBeenCalledWith(
      "v-1",
      { marca: "X" },
      undefined,
      { eliminarImagen: false },
    );
  });

  it("ignora el error 404 cuando se envían cambios vacíos pero hay archivo", async () => {
    serviceMock.actualizar.mockResolvedValue({ id: "v-1", imagenUrl: "x" });

    const res = buildRes();
    const next = vi.fn();
    const fakeReq = buildReq({
      params: { id: "v-1" },
      body: {},
      file: { buffer: Buffer.from("img") } as never,
    });

    await vehiculosController.actualizar(fakeReq, res, next);

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
  });

  it("extrae eliminarImagen del body y lo pasa al service en opciones", async () => {
    serviceMock.actualizar.mockResolvedValue({ id: "v-1", imagenUrl: null });

    const res = buildRes();
    const next = vi.fn();
    await vehiculosController.actualizar(
      buildReq({
        params: { id: "v-1" },
        body: { eliminarImagen: "true" },
      }),
      res,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(serviceMock.actualizar).toHaveBeenCalledWith(
      "v-1",
      {},
      undefined,
      { eliminarImagen: true },
    );
  });

  it("eliminarImagen=true sin archivo dispara la limpieza y devuelve 200", async () => {
    serviceMock.actualizar.mockResolvedValue({
      id: "v-1",
      imagenUrl: null,
      imagenPublicId: null,
    });

    const res = buildRes();
    const next = vi.fn();
    await vehiculosController.actualizar(
      buildReq({
        params: { id: "v-1" },
        body: { eliminarImagen: true },
      }),
      res,
      next
    );

    expect(next).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(serviceMock.actualizar).toHaveBeenCalledWith(
      "v-1",
      {},
      undefined,
      { eliminarImagen: true },
    );
  });
});

describe("vehiculosController.crear", () => {
  it("usa handleImagen = req.file?.buffer", async () => {
    serviceMock.crear.mockReset();
    serviceMock.crear.mockResolvedValue({ id: "v-new" });

    const buffer = Buffer.from("img-data");
    const fakeReq = buildReq({
      body: { patente: "AAAA", marca: "x", modelo: "y", anio: 2020, precio: 1, kilometraje: 0, transmision: "Manual", combustible: "Bencina" },
      file: { buffer } as never,
    });
    const res = buildRes();

    await vehiculosController.crear(fakeReq, res, vi.fn());

    expect(serviceMock.crear).toHaveBeenCalledWith(
      expect.objectContaining({ patente: "AAAA" }),
      buffer
    );
    expect(res.status).toHaveBeenCalledWith(201);
  });
});
