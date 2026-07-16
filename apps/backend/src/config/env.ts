/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: variables `process.env.PORT`, `process.env.NODE_ENV`
 *              dispersas por `app.js` (sin tipado ni validación).
 *
 * Cambios clave:
 *   - Tipado fuerte con `as const`: `env.cloudinary.apiKey` en vez de
 *     `process.env.CLOUDINARY_API_KEY` (string suelto).
 *   - Validación: si falta una variable obligatoria, falla al arrancar
 *     (no al primer request) con un mensaje claro.
 *   - Conversión de tipos numéricos centralizada (PORT, MAX_FILE_SIZE_MB)
 *   - Cómputos derivados: `isProduction` se deriva de `nodeEnv === "production"`,
 *     legacy lo escribía inline en `app.js` (`process.env.NODE_ENV === "production"`)
 *
 * Variables nuevas que no existían en legacy:
 *   - DATABASE_URL, CLOUDINARY_*, JWT_SECRET, JWT_EXPIRES_IN, MAX_FILE_SIZE_MB
 *   - FRONTEND_URL (para CORS correcto entre el backend y Astro)
 * ============================================================
 */

import dotenv from "dotenv";

dotenv.config();

const required = (key: string, fallback?: string): string => {
  const value = process.env[key] ?? fallback;
  if (value === undefined || value === "") {
    throw new Error(`Variable de entorno requerida: ${key}`);
  }
  return value;
};

const numeric = (key: string, fallback: number): number => {
  const raw = process.env[key];
  if (raw === undefined || raw === "") return fallback;
  const parsed = Number(raw);
  if (Number.isNaN(parsed)) throw new Error(`${key} debe ser numérico`);
  return parsed;
};

const splitCsv = (raw: string): string[] =>
  raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: numeric("PORT", 4000),

  databaseUrl: required("DATABASE_URL", ""),

  cloudinary: {
    cloudName: required("CLOUDINARY_CLOUD_NAME", ""),
    apiKey: required("CLOUDINARY_API_KEY", ""),
    apiSecret: required("CLOUDINARY_API_SECRET", ""),
    folder: process.env.CLOUDINARY_FOLDER ?? "automotora-ruta66",
  },

  jwt: {
    secret: required("JWT_SECRET", "dev-secret-change-me"),
    expiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  },

  frontendUrl: process.env.FRONTEND_URL ?? "http://localhost:4321",
  allowedOrigins: [
    process.env.FRONTEND_URL ?? "http://localhost:4321",
    ...splitCsv(process.env.FRONTEND_URL_EXTRA ?? ""),
  ],
  maxFileSizeMb: numeric("MAX_FILE_SIZE_MB", 5),

  isProduction: process.env.NODE_ENV === "production",
} as const;

export type Env = typeof env;
