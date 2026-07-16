/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: `middlewares/error.middleware.js`
 *              (legacy no tenía tests automatizados; su
 *              funcionamiento se verificaba con curl y lectura
 *              del log de Morgan).
 *
 * Cambios clave:
 *   - Se mockea `env.isProduction = false` para que el middleware
 *     incluya `error.stack` en la respuesta y poder asserirlo.
 *     En producción ese campo se omite.
 *   - Cubre los tres tipos de error más comunes en runtime:
 *     (a) `HttpError` propio (código de dominio), (b) `ZodError`
 *     de validación de schemas, (c) `MulterError` de upload.
 *     El legacy solo atendía `Error` genérico.
 *   - Verifica que el shape de respuesta se mantiene estable:
 *     `{ ok: false, error: { code, message } }`. Esto protege el
 *     contrato que consume el frontend (`vehiculosApi`).
 *
 * Conceptos legacy conservados:
 *   - El middleware se ubica al final del pipeline Express, igual
 *     que en `app.js` legacy (después de las rutas y del 404).
 * ============================================================
 */

import { beforeEach, describe, expect, it, vi } from "vitest";
import { ZodError } from "zod";
import multer from "multer";
import { HttpError } from "../../src/utils/errors";

vi.mock("../../src/config/env", () => ({
  env: { isProduction: false },
}));

const { errorMiddleware } = await import("../../src/middlewares/error.middleware");

const buildRes = () => {
  const res: Record<string, unknown> = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res as unknown as Parameters<typeof errorMiddleware>[2];
};

describe("errorMiddleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("ZodError → 400 DATOS_INVALIDOS con details.flatten()", async () => {
    const { z } = await import("zod");
    let zodErr: unknown;
    try {
      z.object({ email: z.string().email() }).parse({ email: "no-es-email" });
    } catch (e) {
      zodErr = e;
    }

    const res = buildRes();
    errorMiddleware(zodErr as ZodError, {} as never, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      ok: false,
      error: {
        code: "DATOS_INVALIDOS",
        message: "Los datos enviados no son válidos",
        details: expect.any(Object),
      },
    });
  });

  it("HttpError → preserva statusCode y code", () => {
    const res = buildRes();
    const err = new HttpError(409, "PATENTE_DUPLICADA", "ya existe");

    errorMiddleware(err, {} as never, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      ok: false,
      error: {
        code: "PATENTE_DUPLICADA",
        message: "ya existe",
      },
    });
  });

  it("multer.MulterError → 400 con código UPLOAD_<código>", () => {
    const res = buildRes();
    const err = new multer.MulterError("LIMIT_FILE_SIZE", "imagen");
    err.message = "File too large";
    err.field = "imagen";

    errorMiddleware(err as Error & { code?: string }, {} as never, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    const payload = (res.json as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(payload.error.code).toBe("UPLOAD_LIMIT_FILE_SIZE");
    expect(payload.error.message).toBe("File too large");
    expect(payload.error.field).toBe("imagen");
  });

  it("Error genérico con code FORMATO_INVALIDO → 400", () => {
    const res = buildRes();
    const err = new Error("Formato no permitido") as Error & { code?: string };
    err.code = "FORMATO_INVALIDO";

    errorMiddleware(err, {} as never, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      ok: false,
      error: {
        code: "FORMATO_INVALIDO",
        message: "Formato no permitido",
      },
    });
  });

  it("Error inesperado → 500 ERROR_INTERNO (con stack en dev)", () => {
    const res = buildRes();
    const err = new Error("Algo explotó");
    err.stack = "stack-trace";

    errorMiddleware(err, {} as never, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      ok: false,
      error: {
        code: "ERROR_INTERNO",
        message: "Algo explotó",
        stack: "stack-trace",
      },
    });
  });
});
