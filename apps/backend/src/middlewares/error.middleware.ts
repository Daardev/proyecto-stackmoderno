/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: middlewares/error.middleware.js
 *
 * Cambios clave:
 *   - Reconoce explícitamente `ZodError` (devuelve `DATOS_INVALIDOS` con
 *     `details: err.flatten()`) — Zod es la nueva fuente de validación.
 *   - Reconoce `multer.MulterError` y errores personalizados del upload
 *     con código `FORMATO_INVALIDO` (ambos se devuelven como 400, no 500
 *     como sucedía en legacy cuando un error de multer caía al catch global).
 *   - Manejo de `HttpError` tipado (`utils/errors.ts`): cada tipo
 *     mantiene su `statusCode` y `code` originales.
 *   - En producción (`isProduction === true`) NO se incluye `error.stack`,
 *     para evitar exponer rutas del servidor (legacy lo hacía igual).
 *
 * Conceptos legacy conservados:
 *   - Forma estándar de respuesta: `{ ok:false, error:{ code, message } }`.
 * ============================================================
 */

import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import multer from "multer";
import { HttpError } from "../utils/errors.js";
import { env } from "../config/env.js";

export const errorMiddleware = (
  err: Error & { code?: string },
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
) => {
  if (err instanceof ZodError) {
    return res.status(400).json({
      ok: false,
      error: {
        code: "DATOS_INVALIDOS",
        message: "Los datos enviados no son válidos",
        details: err.flatten(),
      },
    });
  }

  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      ok: false,
      error: {
        code: `UPLOAD_${err.code}`,
        message: err.message,
        field: err.field,
      },
    });
  }

  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({
      ok: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details ? { details: err.details } : {}),
      },
    });
  }

  // Errores no controlados: 400 si vienen de validaciones de multer personalizadas,
  // 500 si son realmente inesperados.
  const status = err.code === "FORMATO_INVALIDO" ? 400 : 500;
  if (status === 400) {
    return res.status(400).json({
      ok: false,
      error: {
        code: err.code ?? "ARCHIVO_INVALIDO",
        message: err.message,
      },
    });
  }

  console.error("Error inesperado:", err);

  return res.status(500).json({
    ok: false,
    error: {
      code: "ERROR_INTERNO",
      message: env.isProduction
        ? "Error interno del servidor"
        : err.message,
      ...(env.isProduction ? {} : { stack: err.stack }),
    },
  });
};
