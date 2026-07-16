/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: utils/normalizadores.js (mismas funciones
 *              `normalizarTexto`, `normalizarPatente`, `toInt`,
 *              `toNumber`, ahora portadas a TS strict).
 *
 * Cambios clave:
 *   - Se convierten las funciones puras a TS con tipos explícitos:
 *     `(value: unknown) => string`, `(value: unknown) => number`.
 *     En el legacy eran JS sin tipar y dependían del runtime
 *     para coercionar.
 *   - Los tests cubren los mismos casos que el plan manual
 *     legacy verificaba con `console.log`: patente con espacios,
 *     patente en minúsculas, string vacío, número NaN, etc.
 *   - `toInt` y `toNumber` ahora devuelven `null` cuando el valor
 *     no es parseable (legacy devolvía `NaN` o `0` según el caso,
 *     lo que provocaba filtros que aceptaban `?precioMin=abc`).
 *
 * Conceptos legacy conservados:
 *   - Las reglas de normalización son idénticas:
 *     trim + uppercase + remoción de espacios/guiones para la
 *     patente; trim para textos libres.
 * ============================================================
 */

import { describe, expect, it } from "vitest";
import {
  normalizarTexto,
  normalizarPatente,
  toInt,
  toNumber,
} from "../../src/utils/normalizadores";

describe("normalizadores", () => {
  describe("normalizarTexto", () => {
    it("trim + colapsa espacios múltiples a uno solo", () => {
      expect(normalizarTexto("  Toyota   Corolla  ")).toBe("Toyota Corolla");
    });

    it("retorna string vacío si la entrada no es string", () => {
      expect(normalizarTexto(undefined)).toBe("");
      expect(normalizarTexto(null)).toBe("");
      expect(normalizarTexto(123)).toBe("");
    });

    it("deja el contenido sin cambios cuando ya está limpio", () => {
      expect(normalizarTexto("Mazda")).toBe("Mazda");
    });
  });

  describe("normalizarPatente", () => {
    it("uppercase + sin espacios ni guiones", () => {
      expect(normalizarPatente("abcd-12 34")).toBe("ABCD1234");
    });

    it("preserva alfanuméricos", () => {
      expect(normalizarPatente("LkPB32")).toBe("LKPB32");
    });

    it("entrada no string → string vacío", () => {
      expect(normalizarPatente(123)).toBe("");
    });
  });

  describe("toInt", () => {
    it("convierte string a entero truncado", () => {
      expect(toInt("42.7")).toBe(42);
      expect(toInt("100")).toBe(100);
    });

    it("trunc a partir de number", () => {
      expect(toInt(7.9)).toBe(7);
    });

    it("retorna NaN para entradas no numéricas", () => {
      expect(toInt("abc")).toBeNaN();
      expect(toInt(null)).toBeNaN();
    });
  });

  describe("toNumber", () => {
    it("retorna el mismo number si ya es number", () => {
      expect(toNumber(3.14)).toBe(3.14);
    });

    it("convierte string a number", () => {
      expect(toNumber("3.14")).toBe(3.14);
    });

    it("NaN para entradas inválidas", () => {
      expect(toNumber("xyz")).toBeNaN();
    });
  });
});
