/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: utils/validacionesVehiculo.js
 *              (funciones sueltas: `validarVehiculoNuevo`,
 *              `validarActualizacionVehiculo`, etc.).
 *
 * Cambios clave:
 *   - Validación con **Zod** (runtime + tipos).
 *   - Los tipos `VehiculoCreateInput`, `VehiculoUpdateInput`, etc.
 *     se infieren de los schemas (`z.infer<typeof vehiculoCreateSchema>`)
 *     y se reutilizan en services / controllers sin duplicar interfaces.
 *   - Validación del body (`POST /api/vehiculos`) y de los query
 *     params de filtros vive aquí, no en el controller.
 *   - En filtros, una cadena vacía se interpreta como "no enviado"
 *     (los formularios HTML suelen mandar `?marca=` cuando el
 *     campo está vacío). Esto evita errores `Expected number,
 *     received nan` que ocurrían en el legacy.
 *
 * Conceptos legacy conservados:
 *   - Mismas reglas: año entre 1900 y currentYear+1, precio > 0,
 *     kilometraje >= 0, patente obligatoria 4-8 caracteres alfanuméricos.
 * ============================================================
 */

import { z } from "zod";
import { normalizarPatente, normalizarTexto } from "./normalizadores.js";

const PATENTE_REGEX = /^[A-Z0-9]{4,8}$/;

const estadoEnum = z.enum(["Disponible", "Reservado", "Vendido"]);
const transmisionEnum = z.enum(["Manual", "Automatica"]);
const combustibleEnum = z.enum(["Bencina", "Diesel", "Hibrido", "Electrico"]);

const currentYear = new Date().getFullYear();

/**
 * Convierte un valor a número entero. Devuelve `undefined` para strings vacíos
 * o cualquier valor no numérico, lo que permite tratar los query params vacíos
 * como "no enviados".
 */
const toInt = (valor: unknown): number | undefined => {
  if (valor === undefined || valor === null || valor === "") return undefined;
  if (typeof valor === "number") return Math.trunc(valor);
  if (typeof valor === "string") {
    const n = Number(valor);
    return Number.isNaN(n) ? undefined : Math.trunc(n);
  }
  return undefined;
};

/**
 * Convierte un string a string normalizado. Vacío → undefined.
 */
const emptyToUndefined = (val: unknown): string | undefined => {
  const out = normalizarTexto(val);
  return out === "" ? undefined : out;
};

export const vehiculoCreateSchema = z.object({
  patente: z
    .string({ required_error: "La patente es obligatoria" })
    .transform(normalizarPatente)
    .pipe(
      z
        .string()
        .regex(PATENTE_REGEX, "Formato de patente inválido (4 a 8 caracteres alfanuméricos)"),
    ),
  marca: z
    .string()
    .transform(normalizarTexto)
    .pipe(z.string().min(1, "La marca es obligatoria")),
  modelo: z
    .string()
    .transform(normalizarTexto)
    .pipe(z.string().min(1, "El modelo es obligatorio")),
  anio: z.preprocess(
    toInt,
    z.number().int().gte(1900).lte(currentYear + 1),
  ),
  precio: z.preprocess(
    toInt,
    z.number().int().positive("El precio debe ser mayor a 0"),
  ),
  kilometraje: z.preprocess(
    toInt,
    z.number().int().nonnegative("El kilometraje no puede ser negativo"),
  ),
  transmision: transmisionEnum,
  combustible: combustibleEnum,
  estado: estadoEnum.default("Disponible"),
});

export const vehiculoUpdateSchema = vehiculoCreateSchema.partial().extend({
  eliminarImagen: z.preprocess(
    (v) =>
      v === true || v === "true" || v === "on" || v === "1" || v === 1
        ? true
        : undefined,
    z.boolean().optional(),
  ),
});

export const estadoUpdateSchema = z.object({
  estado: estadoEnum,
});

export const vehiculoFiltrosSchema = z.object({
  marca: z.preprocess(emptyToUndefined, z.string().optional()),
  modelo: z.preprocess(emptyToUndefined, z.string().optional()),
  estado: z.preprocess(emptyToUndefined, estadoEnum.optional()),
  combustible: z.preprocess(emptyToUndefined, combustibleEnum.optional()),
  transmision: z.preprocess(emptyToUndefined, transmisionEnum.optional()),
  precioMin: z.preprocess(toInt, z.number().int().nonnegative().optional()),
  precioMax: z.preprocess(toInt, z.number().int().nonnegative().optional()),
  anioMin: z.preprocess(
    toInt,
    z.number().int().gte(1900).optional(),
  ),
  anioMax: z.preprocess(
    toInt,
    z.number().int().gte(1900).optional(),
  ),
  ordenar: z.preprocess(
    emptyToUndefined,
    z
      .enum([
        "precio-asc",
        "precio-desc",
        "anio-asc",
        "anio-desc",
        "kilometraje-asc",
        "kilometraje-desc",
      ])
      .optional(),
  ),
});

export const loginSchema = z.object({
  email: z.string().email("Email inválido").toLowerCase(),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres"),
});

export type VehiculoCreateInput = z.infer<typeof vehiculoCreateSchema>;
export type VehiculoUpdateInput = z.infer<typeof vehiculoUpdateSchema>;
export type VehiculoFiltros = z.infer<typeof vehiculoFiltrosSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
