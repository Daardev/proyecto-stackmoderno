/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: `data/vehiculos.json` + `services/vehiculos.service.js`
 *              que leía/escribía el archivo con `fs/promises`.
 *
 * Cambios clave:
 *   - Reemplazo de persistencia en archivos JSON por Postgres
 *     serverless (Neon). Lecturas/escrituras ahora pasan por Prisma.
 *   - Singleton en `globalThis.__prisma` para que el modo dev de
 *     tsx-watch no cree nuevas conexiones cada vez que reinicia.
 *   - Logs de queries SQL en desarrollo (reducidos a `error` en prod).
 *
 * Conceptos legacy conservados:
 *   - Prisma es típicamente tan simple como `prisma.vehiculo.findMany({})`
 *     — equivalente directo a `JSON.parse(fs.readFileSync(...))`.
 * ============================================================
 */

import { PrismaClient } from "@prisma/client";
import { env } from "./env.js";

declare global {
  // eslint-disable-next-line no-var
  var __prisma: PrismaClient | undefined;
}

export const prisma =
  globalThis.__prisma ??
  new PrismaClient({
    log: env.isProduction ? ["error"] : ["query", "error", "warn"],
  });

if (!env.isProduction) {
  globalThis.__prisma = prisma;
}
