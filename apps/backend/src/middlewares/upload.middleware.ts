/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: middlewares/upload.middleware.js
 *
 * Cambios clave:
 *   - Multer usa **memoryStorage**: el archivo se sube a Cloudinary
 *     directo desde el buffer, sin pasar por el disco local.
 *     Legacy: diskStorage con `uploads/` directorio.
 *   - Límite de tamaño configurable vía `env.maxFileSizeMb`.
 *   - Validación de formato más tolerante: si el cliente envía
 *     `application/octet-stream` (PowerShell, curl, fetch genéricos),
 *     recurrimos a la extensión del archivo para aceptar JPG/PNG/WebP.
 *   - Errores personalizados se marcan con `code: "FORMATO_INVALIDO"`
 *     para que el `error.middleware.ts` los traduzca a 400.
 *
 * Conceptos legacy conservados:
 *   - Mismo nombre de campo: `imagen`.
 *   - Misma restricción: máximo un archivo por petición.
 * ============================================================
 */

import multer from "multer";
import { env } from "../config/env.js";

// Tabla de fallback: si el cliente envía un MIME genérico
// (`application/octet-stream`), derivamos el MIME real por extensión.
const EXTENSION_MIME: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

const ACCEPTED_MIMES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/x-png",
  "image/pjpeg",
]);

/**
 * Resuelve el MIME real: prefiere el mimetype entregado por Multer,
 * pero si es genérico (`application/octet-stream`) usa la extensión.
 */
const resolveMime = (originalname: string, mimetype: string): string => {
  if (mimetype && mimetype !== "application/octet-stream") return mimetype;
  const dot = originalname.lastIndexOf(".");
  if (dot === -1) return mimetype;
  const ext = originalname.slice(dot).toLowerCase();
  return EXTENSION_MIME[ext] ?? mimetype;
};

const isAccepted = (mimetype: string) => ACCEPTED_MIMES.has(mimetype);

const storage = multer.memoryStorage();

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const effectiveMime = resolveMime(file.originalname, file.mimetype);
    if (!isAccepted(effectiveMime)) {
      const error = new Error(
        `Formato de imagen no permitido: ${file.mimetype} (extensión detectada: ${effectiveMime})`,
      );
      (error as Error & { code?: string }).code = "FORMATO_INVALIDO";
      file.mimetype = effectiveMime;
      return cb(error as Error);
    }
    file.mimetype = effectiveMime;
    cb(null, true);
  },
});
