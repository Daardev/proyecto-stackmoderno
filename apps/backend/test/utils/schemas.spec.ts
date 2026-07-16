/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: utils/validacionesVehiculo.js (funciones
 *              sueltas tipo `esPatenteValida`, `esAnioValido`,
 *              `validarVehiculo`, etc.).
 *
 * Cambios clave:
 *   - Se migra a **Zod** (`vehiculoCreateSchema`,
 *     `vehiculoUpdateSchema`, `vehiculoFiltrosSchema`,
 *     `estadoUpdateSchema`, `loginSchema`) que valida Y genera
 *     tipos TS en un solo paso.
 *   - Los tests asseren tanto el éxito (datos válidos pasan) como
 *     los errores de validación (campo faltante, año fuera de
 *     rango, patente mal formada). En el legacy, las funciones
 *     devolvían `string` con el mensaje o `null`, fácil de olvidar.
 *   - `vehiculoFiltrosSchema` trata string vacío como `undefined`,
 *     permitiendo que `?marca=` no rompa la query (mejora sobre
 *     el legacy, donde `?marca=` llegaba como `""` y filtraba por
 *     marca vacía).
 *
 * Conceptos legacy conservados:
 *   - Las reglas de dominio (año ∈ [1900, añoActual+1],
 *     transmisión ∈ {Manual, Automatica}, etc.) son las mismas;
 *     solo cambia el mecanismo de validación.
 * ============================================================
 */

import { describe, expect, it } from "vitest";
import {
  vehiculoCreateSchema,
  vehiculoUpdateSchema,
  vehiculoFiltrosSchema,
  loginSchema,
  estadoUpdateSchema,
} from "../../src/utils/schemas";

describe("vehiculoCreateSchema", () => {
  const base = {
    patente: "ABCD12",
    marca: "Toyota",
    modelo: "Corolla",
    anio: 2020,
    precio: 10000000,
    kilometraje: 50000,
    transmision: "Automatica",
    combustible: "Bencina",
  } as const;

  it("acepta un payload válido", () => {
    const parsed = vehiculoCreateSchema.parse({ ...base });
    expect(parsed.patente).toBe("ABCD12");
    expect(parsed.estado).toBe("Disponible");
  });

  it("normaliza la patente a uppercase sin guiones ni espacios", () => {
    const parsed = vehiculoCreateSchema.parse({ ...base, patente: "ab-cd 12" });
    expect(parsed.patente).toBe("ABCD12");
  });

  it("rechaza patente fuera de 4-8 caracteres alfanuméricos", () => {
    expect(() => vehiculoCreateSchema.parse({ ...base, patente: "AB" })).toThrow();
    expect(() => vehiculoCreateSchema.parse({ ...base, patente: "ABCD90123X" })).toThrow();
  });

  it("rechaza año fuera de rango", () => {
    expect(() => vehiculoCreateSchema.parse({ ...base, anio: 1899 })).toThrow();
    expect(() => vehiculoCreateSchema.parse({ ...base, anio: new Date().getFullYear() + 5 })).toThrow();
  });

  it("rechaza precio no positivo", () => {
    expect(() => vehiculoCreateSchema.parse({ ...base, precio: 0 })).toThrow();
    expect(() => vehiculoCreateSchema.parse({ ...base, precio: -100 })).toThrow();
  });

  it("rechaza kilometraje negativo", () => {
    expect(() => vehiculoCreateSchema.parse({ ...base, kilometraje: -1 })).toThrow();
  });

  it("rechaza transmisión fuera de enum", () => {
    expect(() => vehiculoCreateSchema.parse({ ...base, transmision: "CVT" as never })).toThrow();
  });

  it("convierte strings numéricos en números (vía preprocess)", () => {
    const parsed = vehiculoCreateSchema.parse({
      ...base,
      anio: "2021",
      precio: "12000000",
      kilometraje: "80000",
    });
    expect(parsed.anio).toBe(2021);
    expect(parsed.precio).toBe(12000000);
    expect(parsed.kilometraje).toBe(80000);
  });
});

describe("vehiculoUpdateSchema", () => {
  it("permite partial (todos los campos opcionales)", () => {
    expect(() => vehiculoUpdateSchema.parse({})).not.toThrow();
    expect(() => vehiculoUpdateSchema.parse({ marca: "Mazda" })).not.toThrow();
  });

  it("coerce eliminarImagen a boolean desde múltiples formas truthy", () => {
    expect(vehiculoUpdateSchema.parse({ eliminarImagen: true }).eliminarImagen).toBe(true);
    expect(vehiculoUpdateSchema.parse({ eliminarImagen: "true" }).eliminarImagen).toBe(true);
    expect(vehiculoUpdateSchema.parse({ eliminarImagen: "on" }).eliminarImagen).toBe(true);
    expect(vehiculoUpdateSchema.parse({ eliminarImagen: "1" }).eliminarImagen).toBe(true);
    expect(vehiculoUpdateSchema.parse({ eliminarImagen: 1 }).eliminarImagen).toBe(true);
  });

  it("eliminarImagen omitido queda undefined (no fuerza boolean)", () => {
    const parsed = vehiculoUpdateSchema.parse({ marca: "X" });
    expect(parsed.eliminarImagen).toBeUndefined();
  });

  it("rechaza valores falsy como 'false', '0', ''", () => {
    expect(vehiculoUpdateSchema.parse({ eliminarImagen: "false" }).eliminarImagen).toBeUndefined();
    expect(vehiculoUpdateSchema.parse({ eliminarImagen: "0" }).eliminarImagen).toBeUndefined();
    expect(vehiculoUpdateSchema.parse({ eliminarImagen: "" }).eliminarImagen).toBeUndefined();
  });
});

describe("estadoUpdateSchema", () => {
  it("requiere estado válido", () => {
    expect(() => estadoUpdateSchema.parse({ estado: "Disponible" })).not.toThrow();
    expect(() => estadoUpdateSchema.parse({ estado: "Invalido" as never })).toThrow();
  });
});

describe("vehiculoFiltrosSchema", () => {
  it("acepta payload vacío", () => {
    expect(() => vehiculoFiltrosSchema.parse({})).not.toThrow();
  });

  it("trata string vacío como undefined", () => {
    const parsed = vehiculoFiltrosSchema.parse({ marca: "", modelo: "" });
    expect(parsed.marca).toBeUndefined();
    expect(parsed.modelo).toBeUndefined();
  });

  it("normaliza strings de filtro con trim", () => {
    const parsed = vehiculoFiltrosSchema.parse({ marca: "  Toyota  " });
    expect(parsed.marca).toBe("Toyota");
  });

  it("ordenar acepta solo enums válidos", () => {
    expect(() => vehiculoFiltrosSchema.parse({ ordenar: "precio-asc" })).not.toThrow();
    expect(() => vehiculoFiltrosSchema.parse({ ordenar: "random" as never })).toThrow();
  });
});

describe("loginSchema", () => {
  it("lowercase al email y exige password >= 6", () => {
    const parsed = loginSchema.parse({ email: "ADMIN@rut66.cl", password: "123456" });
    expect(parsed.email).toBe("admin@rut66.cl");
  });

  it("rechaza password corta", () => {
    expect(() => loginSchema.parse({ email: "a@b.cl", password: "12345" })).toThrow();
  });

  it("rechaza email inválido", () => {
    expect(() => loginSchema.parse({ email: "no-es-email", password: "123456" })).toThrow();
  });
});
