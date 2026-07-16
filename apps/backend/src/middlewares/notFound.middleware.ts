/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: middlewares/notFound.middleware.js
 *              (mismo concepto: respuesta 404 cuando ninguna ruta
 *              hizo match con la petición).
 *
 * Cambios clave:
 *   - TypeScript estricto: tipos `Request` y `Response` importados.
 *   - Código del error constante (`RUTA_NO_ENCONTRADA`) — legacy
 *     generaba el mensaje con `req.method` + `req.originalUrl`, igual
 *     que aquí.
 * ============================================================
 */

import type { Request, Response } from "express";

export const notFoundMiddleware = (req: Request, res: Response) => {
  res.status(404).json({
    ok: false,
    error: {
      code: "RUTA_NO_ENCONTRADA",
      message: `Ruta ${req.method} ${req.originalUrl} no existe`,
    },
  });
};
