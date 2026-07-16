/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía.
 *
 * Razón: el proyecto original NO tenía autenticación (los estudiantes
 * podían entrar a /admin directamente). Esta capa se agregó completa en
 * la v2 junto con JWT + bcrypt.
 *
 * Endpoints que expone:
 *   - POST /api/auth/login → valida email+password y firma JWT
 *   - GET  /api/auth/me     → devuelve la info del usuario (lo usa
 *                              el JS del admin para validar la sesión
 *                              tras un refresh)
 *
 * El cookie httpOnly se setea en `apps/frontend/src/pages/login.astro`
 * (frontend), no aquí — para que el JS del admin pueda enviarla al
 * backend con `credentials: "include"` sin verla.
 * ============================================================
 */

import type { Request, Response, NextFunction } from "express";
import { authService } from "../services/auth.service.js";
import { loginSchema } from "../utils/schemas.js";
import { env } from "../config/env.js";

const COOKIE_NAME = "token";
const ONE_WEEK_SECONDS = 7 * 24 * 60 * 60;

export const authController = {
  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const data = loginSchema.parse(req.body);
      const result = await authService.login(data);

      res.cookie(COOKIE_NAME, result.token, {
        httpOnly: true,
        secure: env.isProduction,
        sameSite: "lax",
        maxAge: ONE_WEEK_SECONDS * 1000,
        path: "/",
      });

      return res.status(200).json({ ok: true, ...result });
    } catch (error) {
      return next(error);
    }
  },

  async me(req: Request, res: Response) {
    return res.status(200).json({ ok: true, usuario: req.usuario });
  },
};
