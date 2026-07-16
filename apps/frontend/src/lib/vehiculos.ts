/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: `public/js/admin.js` (cliente HTTP con axios)
 *              + helpers inline en cada vista HBS.
 *
 * Cambios clave:
 *   - `axios.create({ baseURL: "/api" })`  →  `fetch(...)` directo
 *     (`credentials: "include"` en el cliente para enviar cookies
 *     httpOnly automáticamente; en SSR toma el token de `ctx.cookies`).
 *   - La lógica compartida `listar / obtenerPorId / listarPorMarca`
 *     se reutiliza desde SSR y desde el cliente, en vez de duplicar
 *     el código por vista.
 *   - `formatPrecio` y `formatKilometraje` estaban en admin.js del
 *     legacy; aquí se centralizan para que también las usen los
 *     `VehiculoCard.astro` y `vehiculos/[id].astro`.
 *
 * Conceptos legacy conservados:
 *   - Mismo formato CLP (`Intl.NumberFormat("es-CL", { currency: "CLP" })`)
 *     que el legacy en `public/js/admin.js`.
 *   - Los nombres `vehiculosApi.listar`, `obtenerPorId`, etc. son
 *     los mismos que las llamadas legacy nombraban mentalmente.
 * ============================================================
 */

import type { APIContext } from "astro";
import type { Vehiculo, VehiculoListResponse } from "./api";

const API_URL = import.meta.env.PUBLIC_API_URL ?? "http://localhost:4000";

interface ApiErrorBody {
  error?: { message?: string };
}

function getApiErrorMessage(status: number, body: unknown): string {
  if (body && typeof body === "object" && "error" in body) {
    const err = (body as ApiErrorBody).error;
    if (err?.message) return err.message;
  }
  return `API error ${status}`;
}

async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  ctx?: APIContext,
): Promise<T> {
  const headers = new Headers(init.headers);
  const body = init.body;

  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const isUrlEncoded =
    typeof URLSearchParams !== "undefined" && body instanceof URLSearchParams;
  const hasBody = body !== undefined && body !== null;

  if (!isFormData && !isUrlEncoded) {
    if (hasBody && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  // Solo se usa para SSR (ctx existe en renderizado server-side).
  // En el cliente se usa `credentials: "include"` para enviar la cookie httpOnly.
  const token = ctx?.cookies.get("token")?.value;
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });

  if (!response.ok) {
    let respBody: unknown = null;
    try {
      respBody = await response.json();
    } catch {
      // ignore
    }
    throw new ApiError(response.status, respBody, getApiErrorMessage(response.status, respBody));
  }
  return (await response.json()) as T;
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly body: unknown,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export interface FiltrosVehiculos {
  marca?: string;
  modelo?: string;
  estado?: "Disponible" | "Reservado" | "Vendido";
  precioMin?: number;
  precioMax?: number;
  anioMin?: number;
  anioMax?: number;
  combustible?: string;
  transmision?: string;
  ordenar?: string;
}

function construirQuery(filtros: FiltrosVehiculos): string {
  const params = new URLSearchParams();
  Object.entries(filtros).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      params.append(key, String(value));
    }
  });
  return params.toString();
}

export const vehiculosApi = {
  async listar(
    filtros: FiltrosVehiculos = {},
    ctx?: APIContext,
  ): Promise<VehiculoListResponse> {
    const query = construirQuery(filtros);
    return apiFetch<VehiculoListResponse>(
      `/api/vehiculos${query ? `?${query}` : ""}`,
      {},
      ctx,
    );
  },

  async obtenerPorId(id: string, ctx?: APIContext): Promise<Vehiculo> {
    const data = await apiFetch<{ ok: boolean; vehiculo: Vehiculo }>(
      `/api/vehiculos/${id}`,
      {},
      ctx,
    );
    return data.vehiculo;
  },

  async listarPorMarca(marca: string, ctx?: APIContext): Promise<Vehiculo[]> {
    const data = await apiFetch<VehiculoListResponse>(
      `/api/vehiculos/marca/${encodeURIComponent(marca)}`,
      {},
      ctx,
    );
    return data.vehiculos;
  },
};

export const formatPrecio = (valor: number): string =>
  new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(valor);

export const formatKilometraje = (valor: number): string =>
  new Intl.NumberFormat("es-CL").format(valor) + " km";

export { API_URL };
