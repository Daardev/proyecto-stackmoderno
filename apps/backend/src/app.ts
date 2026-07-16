/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: app.js (todo el bloque de configuración de Express,
 *              middlewares y montaje de rutas).
 *
 * Cambios clave:
 *   - Exporta `buildApp()` como factory → testeable, sin estado global
 *   - Middlewares más completos: helmet, cors con credentials,
 *     cookie-parser, rate limit sólo a /api/auth
 *   - Separa el entrypoint (server.ts) del setup (app.ts)
 *
 * Conceptos legacy conservados:
 *   - helmet, cors, json, urlencoded (igual que legacy)
 *   - Orden de middlewares: morgan, json, urlencoded, static (legacy)
 *     se conserva json + urlencoded + cookie + morgan al final
 *   - 404 + handler de errores al final
 * ============================================================
 */

import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import rateLimit from "express-rate-limit";

import { env } from "./config/env.js";
import { authRouter } from "./routes/auth.routes.js";
import { vehiculosRouter } from "./routes/vehiculos.routes.js";
import { notFoundMiddleware } from "./middlewares/notFound.middleware.js";
import { errorMiddleware } from "./middlewares/error.middleware.js";

export const buildApp = () => {
  const app = express();

  // Seguridad y utilidades
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
    }),
  );
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (env.allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error(`Origen no permitido por CORS: ${origin}`));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));
  app.use(cookieParser());
  app.use(morgan(env.isProduction ? "combined" : "dev"));

  // Rate limit a rutas de autenticación
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    standardHeaders: true,
    legacyHeaders: false,
    message: { ok: false, error: { code: "RATE_LIMIT", message: "Demasiadas peticiones" } },
  });

  // Health
  app.get("/api/health", (_req, res) => {
    res.status(200).json({ ok: true, status: "ok", time: new Date().toISOString() });
  });

  // Rutas
  app.use("/api/auth", authLimiter, authRouter);
  app.use("/api/vehiculos", vehiculosRouter);

  // 404 y errores
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
};
