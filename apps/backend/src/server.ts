/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: app.js (líneas finales con la función `iniciar()`
 *              y el `app.listen(port)`)
 *
 * Cambios clave:
 *   - Importa `buildApp` desde `app.ts` (separación de responsabilidades)
 *   - Inicia y conecta Prisma antes de levantar el servidor HTTP
 *   - Maneja SIGINT/SIGTERM para un shutdown limpio (graceful shutdown)
 *
 * Conceptos legacy conservados:
 *   - Lee el puerto desde la variable de entorno PORT o argumento --port.
 *     En el nuevo, esa lógica vive en `config/env.ts`.
 * ============================================================
 */

import { buildApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/database.js";

const app = buildApp();

const start = async () => {
  try {
    await prisma.$connect();
    console.log("✅ Base de datos conectada");
  } catch (error) {
    console.error("❌ No se pudo conectar a la base de datos:", error);
    process.exit(1);
  }

  const server = app.listen(env.port, () => {
    console.log(`🚀 Backend escuchando en http://localhost:${env.port}`);
    console.log(`🌍 Entorno: ${env.nodeEnv}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`\n🛑 Señal ${signal} recibida, cerrando servidor...`);
    server.close(async () => {
      await prisma.$disconnect();
      console.log("✅ Servidor cerrado correctamente");
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
};

start();
