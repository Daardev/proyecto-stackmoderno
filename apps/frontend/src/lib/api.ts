/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía como módulo separado.
 *              En el legacy, `public/js/admin.js` consumía la API
 *              sin tipos y las vistas HBS renderizaban datos
 *              traídos desde el controlador sin validación estática.
 *
 * Esta capa define los tipos compartidos del dominio `Vehículo`
 * (estado, transmisión, combustible, etc.) y se reutiliza tanto en
 * SSR (Astro) como en el cliente (admin script).
 *
 * Beneficios respecto al legacy:
 *   - Un cambio en el contrato se propaga a todo el codebase vía
 *     TypeScript.
 *   - Las vistas Astro autocompletan los campos del `VehiculoCard`
 *     al recibir `Vehiculo`.
 * ============================================================
 */

export type Estado = "Disponible" | "Reservado" | "Vendido";
export type Transmision = "Manual" | "Automatica";
export type Combustible = "Bencina" | "Diesel" | "Hibrido" | "Electrico";

export interface Vehiculo {
  id: string;
  patente: string;
  marca: string;
  modelo: string;
  anio: number;
  precio: number;
  kilometraje: number;
  transmision: Transmision;
  combustible: Combustible;
  estado: Estado;
  imagenUrl: string | null;
  imagenPublicId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface VehiculoListResponse {
  ok: boolean;
  cantidad: number;
  vehiculos: Vehiculo[];
}

export interface ApiError {
  ok: false;
  error: { code: string; message: string; details?: unknown };
}
