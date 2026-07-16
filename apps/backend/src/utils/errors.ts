/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía como módulo.
 *              En legacy, los middlewares creaban `Error` con
 *              propiedades manuales (`error.statusCode = 404`,
 *              `error.code = "..."`). Era frágil y no tipado.
 *
 * Esta capa:
 *   - Define `HttpError` con `statusCode` y `code` tipados.
 *   - Helpers de fábrica: `badRequest`, `unauthorized`, `forbidden`,
 *     `notFound`, `conflict`.
 *   - Permite que los services lancen errores de negocio sin
 *     saber de Express, y que el `error.middleware.ts` los traduzca
 *     a respuestas JSON con el código HTTP correcto.
 * ============================================================
 */

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

export const badRequest = (message: string, code = "DATOS_INVALIDOS", details?: unknown) =>
  new HttpError(400, code, message, details);

export const unauthorized = (message = "No autorizado") =>
  new HttpError(401, "NO_AUTORIZADO", message);

export const forbidden = (message = "Acceso prohibido") =>
  new HttpError(403, "PROHIBIDO", message);

export const notFound = (message = "Recurso no encontrado", code = "NO_ENCONTRADO") =>
  new HttpError(404, code, message);

export const conflict = (message: string, code = "CONFLICTO") =>
  new HttpError(409, code, message);
