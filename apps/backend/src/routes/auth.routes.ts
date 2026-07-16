/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía.
 *
 * Endpoints:
 *   - POST /api/auth/login  → público. Devuelve `{ ok, token, usuario }`.
 *                                El frontend (login.astro) toma el
 *                                `token` y lo setea como cookie httpOnly.
 *   - GET  /api/auth/me      → protegido con JWT. Devuelve el payload
 *                                del usuario autenticado.
 *
 * Rate limit: el límite de peticiones se aplica a nivel de `app.ts`
 * con `authLimiter` (20 req / 15 min por IP) porque queremos
 * mitigar fuerza bruta contra el endpoint de login.
 * ============================================================
 */

import { Router } from "express";
import { authController } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

export const authRouter: Router = Router();

authRouter.post("/login", (req, res, next) => authController.login(req, res, next));
authRouter.get("/me", authMiddleware, (req, res) => authController.me(req, res));
