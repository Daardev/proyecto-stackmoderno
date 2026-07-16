/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: routes/vehiculos.routes.js
 *              (mismos endpoints `GET/POST /api/vehiculos`,
 *              `/api/vehiculos/:id`, `/patente/:patente`,
 *              `/marca/:marca`, etc.).
 *
 * Cambios clave:
 *   - Las rutas que modifican datos (POST, PUT, PATCH, DELETE) ahora
 *     pasan por `authMiddleware` (excepto los GET públicos).
 *     Legacy: ningún endpoint tenía auth (cualquiera podía mutar).
 *   - Las funciones "específicas" (`/patente/:patente`, `/marca/:marca`)
 *     se declaran **antes** que `/:id` para que Express las enrute
 *     correctamente (misma estrategia que legacy).
 *   - El objeto `vehiculosController` concentra los handlers y se
 *     compone modularmente (legacy exportaba una función por ruta).
 *   - `POST` y `PUT` aplican `uploadMiddleware.single("imagen")`
 *     antes del controller. El controller pasa `req.file?.buffer`
 *     al service.
 * ============================================================
 */

import { Router } from "express";
import { vehiculosController } from "../controllers/vehiculos.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

export const vehiculosRouter: Router = Router();

// Rutas específicas (deben ir antes que /:id)
vehiculosRouter.get("/patente/:patente", (req, res, next) =>
  vehiculosController.obtenerPorPatente(req, res, next),
);
vehiculosRouter.delete("/patente/:patente", authMiddleware, (req, res, next) =>
  vehiculosController.eliminarPorPatente(req, res, next),
);
vehiculosRouter.get("/marca/:marca", (req, res, next) =>
  vehiculosController.obtenerPorMarca(req, res, next),
);
vehiculosRouter.delete("/marca/:marca", authMiddleware, (req, res, next) =>
  vehiculosController.eliminarPorMarca(req, res, next),
);

// Rutas con id
vehiculosRouter.get("/:id", (req, res, next) =>
  vehiculosController.obtenerPorId(req, res, next),
);

// CRUD protegido con auth
vehiculosRouter.get("/", (req, res, next) =>
  vehiculosController.listar(req, res, next),
);
vehiculosRouter.post(
  "/",
  authMiddleware,
  vehiculosController.upload,
  (req, res, next) => vehiculosController.crear(req, res, next),
);
vehiculosRouter.put(
  "/:id",
  authMiddleware,
  vehiculosController.upload,
  (req, res, next) => vehiculosController.actualizar(req, res, next),
);
vehiculosRouter.patch(
  "/:id/estado",
  authMiddleware,
  (req, res, next) => vehiculosController.actualizarEstado(req, res, next),
);
vehiculosRouter.delete("/:id", authMiddleware, (req, res, next) =>
  vehiculosController.eliminar(req, res, next),
);
