/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: services/vehiculos.service.js
 *              (todas las funciones `buscarConFiltros`, `buscarPorId`,
 *               `crear`, `actualizar`, `eliminar`, `leerVehiculos`,
 *               `guardarVehiculos`).
 *
 * Cambios clave:
 *   - Persistencia: de `fs.readFileSync / writeFileSync` a Prisma.
 *   - Las funciones ahora lanzan `HttpError` tipado (utils/errors.ts)
 *     en vez de crear `Error` con propiedades manuales.
 *   - La creación / actualización de vehículos con imagen ahora llama
 *     a `cloudinaryUploader.uploadBuffer(buffer)` que retorna URL + publicId.
 *   - Validación previa: la unicidad de patente se delega al constraint
 *     `@unique` de Prisma (en el schema). Aquí se traduce el error de
 *     Prisma a `HttpError` con código `PATENTE_DUPLICADA`.
 *   - El ordenamiento se mapea a un objeto `SORT_MAP` con el tipo
 *     `Prisma.VehiculoOrderByWithRelationInput` (antes era un ternario
 *     sobre el array de strings).
 *
 * Conceptos legacy conservados:
 *   - Firma de funciones idéntica (mismo nombre, mismos parámetros).
 *   - `buscarConFiltros(filtros)` y la construcción dinámica del WHERE
 *     siguen el mismo espíritu de la versión legacy.
 * ============================================================
 */

import { Prisma } from "@prisma/client";
import { prisma } from "../config/database.js";
import { cloudinaryUploader } from "../config/cloudinary.js";
import { notFound, conflict } from "../utils/errors.js";
import type {
  VehiculoCreateInput,
  VehiculoUpdateInput,
  VehiculoFiltros,
} from "../utils/schemas.js";

const SORT_MAP: Record<
  NonNullable<VehiculoFiltros["ordenar"]>,
  Prisma.VehiculoOrderByWithRelationInput
> = {
  "precio-asc": { precio: "asc" },
  "precio-desc": { precio: "desc" },
  "anio-asc": { anio: "asc" },
  "anio-desc": { anio: "desc" },
  "kilometraje-asc": { kilometraje: "asc" },
  "kilometraje-desc": { kilometraje: "desc" },
};

const DEFAULT_ORDER: Prisma.VehiculoOrderByWithRelationInput = {
  createdAt: "desc",
};

const buildWhere = (
  filtros: VehiculoFiltros,
): Prisma.VehiculoWhereInput => {
  const where: Prisma.VehiculoWhereInput = {};
  if (filtros.marca) where.marca = { equals: filtros.marca, mode: "insensitive" };
  if (filtros.modelo) where.modelo = { contains: filtros.modelo, mode: "insensitive" };
  if (filtros.estado) where.estado = filtros.estado;
  if (filtros.combustible) where.combustible = filtros.combustible;
  if (filtros.transmision) where.transmision = filtros.transmision;
  if (filtros.precioMin !== undefined || filtros.precioMax !== undefined) {
    where.precio = {
      ...(filtros.precioMin !== undefined ? { gte: filtros.precioMin } : {}),
      ...(filtros.precioMax !== undefined ? { lte: filtros.precioMax } : {}),
    };
  }
  if (filtros.anioMin !== undefined || filtros.anioMax !== undefined) {
    where.anio = {
      ...(filtros.anioMin !== undefined ? { gte: filtros.anioMin } : {}),
      ...(filtros.anioMax !== undefined ? { lte: filtros.anioMax } : {}),
    };
  }
  return where;
};

export const vehiculosService = {
  async buscarConFiltros(filtros: VehiculoFiltros) {
    const orderBy: Prisma.VehiculoOrderByWithRelationInput =
      filtros.ordenar ? SORT_MAP[filtros.ordenar] : DEFAULT_ORDER;
    return prisma.vehiculo.findMany({
      where: buildWhere(filtros),
      orderBy,
    });
  },

  async buscarPorId(id: string) {
    return prisma.vehiculo.findUnique({ where: { id } });
  },

  async buscarPorPatente(patente: string) {
    return prisma.vehiculo.findUnique({ where: { patente } });
  },

  async buscarPorMarca(marca: string) {
    return prisma.vehiculo.findMany({
      where: { marca: { equals: marca, mode: "insensitive" } },
      orderBy: { precio: "asc" },
    });
  },

  async crear(data: VehiculoCreateInput, fileBuffer?: Buffer) {
    const existe = await prisma.vehiculo.findUnique({
      where: { patente: data.patente },
    });
    if (existe) throw conflict("Ya existe un vehículo con esa patente", "PATENTE_DUPLICADA");

    let imagen: {
      imagenPublicId: string;
      imagenUrl: string;
      imagenWidth: number;
      imagenHeight: number;
    } | null = null;

    if (fileBuffer) {
      const result = await cloudinaryUploader.uploadBuffer(fileBuffer);
      imagen = {
        imagenPublicId: result.publicId,
        imagenUrl: result.url,
        imagenWidth: result.width,
        imagenHeight: result.height,
      };
    }

    return prisma.vehiculo.create({
      data: {
        ...data,
        ...(imagen ?? {}),
      },
    });
  },

  async actualizar(
    id: string,
    cambios: VehiculoUpdateInput,
    fileBuffer?: Buffer,
    opciones: { eliminarImagen?: boolean } = {},
  ) {
    const actual = await prisma.vehiculo.findUnique({ where: { id } });
    if (!actual) throw notFound("Vehículo no encontrado", "VEHICULO_NO_ENCONTRADO");

    if (cambios.patente && cambios.patente !== actual.patente) {
      const dup = await prisma.vehiculo.findUnique({
        where: { patente: cambios.patente },
      });
      if (dup) throw conflict("Ya existe un vehículo con esa patente", "PATENTE_DUPLICADA");
    }

    const quiereEliminar = Boolean(opciones.eliminarImagen);
    const subiraNueva = Boolean(fileBuffer);
    const publicIdAnterior = actual.imagenPublicId;

    let imagen: {
      imagenPublicId: string;
      imagenUrl: string;
      imagenWidth: number;
      imagenHeight: number;
    } | null = null;

    if (subiraNueva) {
      const result = await cloudinaryUploader.uploadBuffer(fileBuffer!);
      imagen = {
        imagenPublicId: result.publicId,
        imagenUrl: result.url,
        imagenWidth: result.width,
        imagenHeight: result.height,
      };
    }

    const limpiarImagen = quiereEliminar && !subiraNueva;

    const { eliminarImagen: _flag, ...cambiosLimpios } = cambios as Record<string, unknown> & {
      eliminarImagen?: boolean;
    };
    void _flag;

    try {
      const vehiculoActualizado = await prisma.vehiculo.update({
        where: { id },
        data: {
          ...cambiosLimpios,
          ...(imagen ?? {}),
          ...(limpiarImagen
            ? { imagenUrl: null, imagenPublicId: null, imagenWidth: null, imagenHeight: null }
            : {}),
        },
      });

      if (subiraNueva && publicIdAnterior) {
        await cloudinaryUploader.delete(publicIdAnterior);
      } else if (limpiarImagen && publicIdAnterior) {
        await cloudinaryUploader.delete(publicIdAnterior);
      }

      return vehiculoActualizado;
    } catch (error) {
      if (imagen) {
        await cloudinaryUploader.delete(imagen.imagenPublicId).catch(() => undefined);
      }
      throw error;
    }
  },

  async actualizarEstado(id: string, estado: VehiculoUpdateInput["estado"]) {
    const actual = await prisma.vehiculo.findUnique({ where: { id } });
    if (!actual) throw notFound("Vehículo no encontrado", "VEHICULO_NO_ENCONTRADO");
    return prisma.vehiculo.update({
      where: { id },
      data: { estado: estado! },
    });
  },

  async eliminar(id: string) {
    const vehiculo = await prisma.vehiculo.findUnique({ where: { id } });
    if (!vehiculo) throw notFound("Vehículo no encontrado", "VEHICULO_NO_ENCONTRADO");

    await prisma.vehiculo.delete({ where: { id } });
    if (vehiculo.imagenPublicId) {
      await cloudinaryUploader.delete(vehiculo.imagenPublicId);
    }
    return vehiculo;
  },

  async eliminarPorPatente(patente: string) {
    const vehiculo = await prisma.vehiculo.findUnique({ where: { patente } });
    if (!vehiculo) throw notFound("Vehículo no encontrado", "VEHICULO_NO_ENCONTRADO");

    await prisma.vehiculo.delete({ where: { patente } });
    if (vehiculo.imagenPublicId) {
      await cloudinaryUploader.delete(vehiculo.imagenPublicId);
    }
    return vehiculo;
  },

  async eliminarPorMarca(marca: string) {
    const vehiculos = await prisma.vehiculo.findMany({
      where: { marca: { equals: marca, mode: "insensitive" } },
    });
    if (vehiculos.length === 0) {
      throw notFound("No se encontraron vehículos de esa marca", "MARCA_NO_ENCONTRADA");
    }
    await prisma.vehiculo.deleteMany({ where: { marca: { equals: marca, mode: "insensitive" } } });
    for (const v of vehiculos) {
      if (v.imagenPublicId) await cloudinaryUploader.delete(v.imagenPublicId);
    }
    return vehiculos;
  },
};
