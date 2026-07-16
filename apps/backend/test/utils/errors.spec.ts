/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía como módulo. En el legacy, los
 *              controllers creaban `Error` "tirados a mano" con
 *              propiedades manuales (`error.statusCode = 404`),
 *              sin clase común ni helpers.
 *
 * Cambios clave:
 *   - Se introduce la clase `HttpError` con `statusCode` + `code`
 *     tipados, y los helpers `badRequest()`, `unauthorized()`,
 *     `forbidden()`, `notFound()`, `conflict()` para no repetir
 *     literales en cada controller.
 *   - Los tests verifican que cada helper produce el statusCode
 *     y el código de error correctos, garantizando consistencia
 *     entre el controller que lanza y el `error.middleware` que
 *     serializa la respuesta.
 *
 * Conceptos legacy conservados:
 *   - Los códigos HTTP coinciden con la tabla "Códigos HTTP
 *     frecuentes" del README del legacy (200, 201, 400, 401,
 *     404, 409, 500). Solo se agregaron 401 (porque ahora hay
 *     auth) y los helpers para no repetirlos.
 * ============================================================
 */

import { describe, expect, it } from "vitest";
import { HttpError, badRequest, unauthorized, forbidden, notFound, conflict } from "../../src/utils/errors";

describe("HttpError", () => {
  it("construye con statusCode y code", () => {
    const err = new HttpError(418, "TEAPOT", "soy una tetera");
    expect(err).toBeInstanceOf(Error);
    expect(err).toBeInstanceOf(HttpError);
    expect(err.statusCode).toBe(418);
    expect(err.code).toBe("TEAPOT");
    expect(err.message).toBe("soy una tetera");
    expect(err.name).toBe("HttpError");
    expect(err.details).toBeUndefined();
  });

  it("acepta details opcionales", () => {
    const err = new HttpError(400, "X", "msg", { foo: "bar" });
    expect(err.details).toEqual({ foo: "bar" });
  });
});

describe("helpers de fábrica", () => {
  it("badRequest → 400 + DATOS_INVALIDOS por defecto", () => {
    const err = badRequest("falta campo");
    expect(err.statusCode).toBe(400);
    expect(err.code).toBe("DATOS_INVALIDOS");
    expect(err.message).toBe("falta campo");
  });

  it("badRequest acepta code custom", () => {
    const err = badRequest("vacio", "SIN_CAMBIOS");
    expect(err.code).toBe("SIN_CAMBIOS");
  });

  it("unauthorized → 401 + NO_AUTORIZADO", () => {
    const err = unauthorized();
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe("NO_AUTORIZADO");
  });

  it("forbidden → 403 + PROHIBIDO", () => {
    const err = forbidden();
    expect(err.statusCode).toBe(403);
    expect(err.code).toBe("PROHIBIDO");
  });

  it("notFound → 404 + NO_ENCONTRADO por defecto", () => {
    const err = notFound();
    expect(err.statusCode).toBe(404);
    expect(err.code).toBe("NO_ENCONTRADO");
  });

  it("notFound acepta code custom", () => {
    const err = notFound("no existe", "VEHICULO_NO_ENCONTRADO");
    expect(err.code).toBe("VEHICULO_NO_ENCONTRADO");
  });

  it("conflict → 409 + CONFLICTO por defecto", () => {
    const err = conflict("duplicado");
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe("CONFLICTO");
  });
});
