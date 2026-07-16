/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: controllers/vehiculos.controller.js
 *              (todas las funciones `obtenerVehiculos`,
 *              `crearVehiculo`, etc.)
 *
 * Cambios clave:
 *   - TypeScript estricto: cada `req.params`, `req.body` y `req.file`
 *     tiene tipo. Validación con Zod (`schemas.ts`).
 *   - Las funciones ahora delegan TODO a `vehiculosService`:
 *     el controller ya no toca `fs.promises` ni multer directo.
 *   - Manejo centralizado de errores vía `HttpError` (utils/errors.ts).
 *     Legacy creaba `Error` con propiedades manuales (`error.statusCode`).
 *   - Ya no manipula la imagen directamente: el controller solo decide
 *     si hay `req.file.buffer` y se lo pasa al service.
 *
 * Conceptos legacy conservados:
 *   - Una función por endpoint: `listar`, `obtenerPorId`, `crear`,
 *     `actualizar`, `actualizarEstado`, `eliminar`, `eliminarPorPatente`,
 *     `eliminarPorMarca` — los mismos nombres.
 *   - `req.file?.buffer` reemplaza al `req.file.path` del legacy
 *     (que era la ruta local en `uploads/`).
 * ============================================================
 */

import type { Request, Response, NextFunction } from "express";
import { vehiculosService } from "../services/vehiculos.service.js";
import { uploadMiddleware } from "../middlewares/upload.middleware.js";
import {
  vehiculoCreateSchema,
  vehiculoUpdateSchema,
  estadoUpdateSchema,
  vehiculoFiltrosSchema,
} from "../utils/schemas.js";
import { normalizarTexto } from "../utils/normalizadores.js";
import { notFound, badRequest } from "../utils/errors.js";

const handleImagen = (req: Request) => req.file?.buffer;

export const vehiculosController = {
  upload: uploadMiddleware.single("imagen"),

  async listar(req: Request, res: Response, next: NextFunction) {
    try {
      const filtros = vehiculoFiltrosSchema.parse(req.query ?? {});
      const vehiculos = await vehiculosService.buscarConFiltros(filtros);
      return res.status(200).json({
        ok: true,
        cantidad: vehiculos.length,
        vehiculos,
      });
    } catch (error) {
      return next(error);
    }
  },

  async obtenerPorId(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id ?? "").trim();
      const vehiculo = await vehiculosService.buscarPorId(id);
      if (!vehiculo) throw notFound("Vehículo no encontrado", "VEHICULO_NO_ENCONTRADO");
      return res.status(200).json({ ok: true, vehiculo });
    } catch (error) {
      return next(error);
    }
  },

  async obtenerPorPatente(req: Request, res: Response, next: NextFunction) {
    try {
      const patente = normalizarTexto(req.params.patente);
      const vehiculo = await vehiculosService.buscarPorPatente(patente);
      if (!vehiculo) throw notFound("Vehículo no encontrado", "VEHICULO_NO_ENCONTRADO");
      return res.status(200).json({ ok: true, vehiculo });
    } catch (error) {
      return next(error);
    }
  },

  async obtenerPorMarca(req: Request, res: Response, next: NextFunction) {
    try {
      const marca = normalizarTexto(req.params.marca);
      const vehiculos = await vehiculosService.buscarPorMarca(marca);
      if (vehiculos.length === 0)
        throw notFound("No se encontraron vehículos de esa marca", "MARCA_NO_ENCONTRADA");
      return res.status(200).json({ ok: true, cantidad: vehiculos.length, vehiculos });
    } catch (error) {
      return next(error);
    }
  },

  async crear(req: Request, res: Response, next: NextFunction) {
    try {
      const data = vehiculoCreateSchema.parse(req.body ?? {});
      const vehiculo = await vehiculosService.crear(data, handleImagen(req));
      return res.status(201).json({ ok: true, mensaje: "Vehículo creado", vehiculo });
    } catch (error) {
      return next(error);
    }
  },

  async actualizar(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id ?? "").trim();
      const cambios = vehiculoUpdateSchema.parse(req.body ?? {});
      if (Object.keys(cambios).length === 0 && !req.file) {
        throw badRequest("Debe enviar al menos un campo", "SIN_CAMBIOS");
      }
      const { eliminarImagen, ...datosVehiculo } = cambios as typeof cambios & {
        eliminarImagen?: boolean;
      };
      const vehiculo = await vehiculosService.actualizar(
        id,
        datosVehiculo,
        handleImagen(req),
        { eliminarImagen: Boolean(eliminarImagen) },
      );
      return res.status(200).json({ ok: true, mensaje: "Vehículo actualizado", vehiculo });
    } catch (error) {
      return next(error);
    }
  },

  async actualizarEstado(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id ?? "").trim();
      const { estado } = estadoUpdateSchema.parse(req.body ?? {});
      const vehiculo = await vehiculosService.actualizarEstado(id, estado);
      return res.status(200).json({ ok: true, mensaje: "Estado actualizado", vehiculo });
    } catch (error) {
      return next(error);
    }
  },

  async eliminar(req: Request, res: Response, next: NextFunction) {
    try {
      const id = String(req.params.id ?? "").trim();
      const vehiculo = await vehiculosService.eliminar(id);
      return res.status(200).json({ ok: true, mensaje: "Vehículo eliminado", vehiculo });
    } catch (error) {
      return next(error);
    }
  },

  async eliminarPorPatente(req: Request, res: Response, next: NextFunction) {
    try {
      const patente = normalizarTexto(req.params.patente);
      const vehiculo = await vehiculosService.eliminarPorPatente(patente);
      return res.status(200).json({ ok: true, mensaje: "Vehículo eliminado", vehiculo });
    } catch (error) {
      return next(error);
    }
  },

  async eliminarPorMarca(req: Request, res: Response, next: NextFunction) {
    try {
      const marca = normalizarTexto(req.params.marca);
      const vehiculos = await vehiculosService.eliminarPorMarca(marca);
      return res.status(200).json({
        ok: true,
        mensaje: "Vehículos eliminados",
        cantidad: vehiculos.length,
        vehiculos,
      });
    } catch (error) {
      return next(error);
    }
  },
};
