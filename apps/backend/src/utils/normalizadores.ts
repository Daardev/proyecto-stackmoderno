/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: utils/normalizadores.js (mismas funciones
 *              `normalizarTexto` y `normalizarPatente`).
 *
 * Cambios clave:
 *   - TypeScript estricto en firmas.
 *   - `normalizarTexto` retorna string vacío si la entrada no es
 *     string (mantiene compat con el legacy).
 *   - `normalizarPatente` aplica `toUpperCase` y elimina espacios
 *     y guiones — exactamente la misma regla de negocio.
 *
 * Uso:
 *   - `schemas.ts` los usa para normalizar entradas antes de validar.
 *   - Los controllers los llaman para limpiar parámetros de URL
 *     (ej. `:patente`, `:marca`).
 * ============================================================
 */

/**
 * Normaliza un texto: trim + colapsa espacios múltiples en uno solo.
 */
export const normalizarTexto = (valor: unknown): string => {
  if (typeof valor !== "string") return "";
  return valor.trim().replace(/\s+/g, " ");
};

/**
 * Normaliza una patente: alfanumérica en mayúsculas, sin espacios ni guiones.
 */
export const normalizarPatente = (valor: unknown): string => {
  return normalizarTexto(valor)
    .toUpperCase()
    .replace(/[\s-]/g, "");
};

/**
 * Convierte un valor a número entero seguro.
 */
export const toInt = (valor: unknown): number => {
  if (typeof valor === "number") return Math.trunc(valor);
  if (typeof valor === "string") return Math.trunc(Number(valor));
  return NaN;
};

/**
 * Convierte un valor a número (flotante).
 */
export const toNumber = (valor: unknown): number => {
  if (typeof valor === "number") return valor;
  if (typeof valor === "string") return Number(valor);
  return NaN;
};
