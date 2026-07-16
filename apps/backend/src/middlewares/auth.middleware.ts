/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía (legacy no tenía autenticación).
 *
 * Esta capa se encarga de validar el JWT y poblar `req.usuario` con
 * el payload decodificado para que los controllers lo usen.
 *
 * Cambios clave:
 *   - Acepta token de dos fuentes (en este orden):
 *       1) Header `Authorization: Bearer <token>` → API directa
 *       2) Cookie `token` (httpOnly) → peticiones del navegador
 *     Esto permite que el JS del admin use `credentials: "include"`
 *     sin tener que exponer el token.
 *   - Tipado fuerte: `AuthPayload { sub, email, rol }` se anexa a
 *     `req.usuario` vía `declare global { namespace Express }`.
 *   - Helper `requireRole(...)` para endpoints restringidos por rol
 *     (ej. sólo `Admin`); por ahora no se usa pero queda listo.
 *
 * Decisión de seguridad: NO se loggean los tokens fallidos en consola
 * para evitar filtrarlos en logs de producción.
 * ============================================================
 */

import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { env } from "../config/env.js";
import { unauthorized, forbidden } from "../utils/errors.js";

export interface AuthPayload {
  sub: string;
  email: string;
  rol: "Admin" | "Editor";
}

declare global {
  namespace Express {
    interface Request {
      usuario?: AuthPayload;
    }
  }
}

/**
 * Extrae el token JWT desde:
 *  1) Header `Authorization: Bearer <token>`
 *  2) Cookie `token` (httpOnly, enviada por el navegador automáticamente)
 */
const extractToken = (req: Request): string | null => {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    return header.slice("Bearer ".length).trim();
  }
  const cookieToken = (req as Request & { cookies?: Record<string, string> }).cookies?.token;
  if (cookieToken) return cookieToken;
  return null;
};

export const authMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  const token = extractToken(req);
  if (!token) return next(unauthorized("Token no proporcionado"));

  try {
    const decoded = jwt.verify(token, env.jwt.secret) as AuthPayload;
    req.usuario = decoded;
    return next();
  } catch {
    return next(unauthorized("Token inválido o expirado"));
  }
};

export const requireRole = (...roles: AuthPayload["rol"][]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.usuario) return next(unauthorized());
    if (!roles.includes(req.usuario.rol)) return next(forbidden("Rol no autorizado"));
    return next();
  };
};
