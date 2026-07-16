/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía (legacy sin suite de tests; las
 *              verificaciones eran manuales vía
 *              `docs/plan-pruebas-manuales-api.md`).
 *
 * Cambios clave:
 *   - Se introduce Vitest como runner de tests, integrado con
 *     `vite-tsconfig-paths` para resolver los alias `@/*`.
 *   - `globals: false` obliga a importar `describe`/`it`/`expect`
 *     explícitamente: más prolijo y compatible con TS strict.
 *   - `include: ["test/** /*.spec.ts"]` define un patrón único
 *     (la barra doble es del glob: `**` recursivo + `/*.spec.ts`
 *     para encontrar todos los specs). Antes no había equivalente.
 *   - `coverage` con provider `v8` permite medir % de líneas
 *     cubiertas; se excluyen `server.ts` (entrypoint con shutdown)
 *     y `database.ts` (singleton de Prisma, ya mockeado por tests).
 *   - `esbuild.target: "node20"` alinea la compilación con el
 *     `engines.node >= 20` declarado en el package.json raíz.
 *
 * Conceptos legacy conservados:
 *   - Las pruebas siguen siendo de caja negra por archivo
 *     (controllers, services, middlewares, utils), igual que las
 *     secciones del plan de pruebas manual original.
 * ============================================================
 */

import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths()],
  server: {
    fs: {
      allow: ["..", "."],
    },
  },
  test: {
    globals: false,
    environment: "node",
    include: ["test/**/*.spec.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      exclude: ["src/server.ts", "src/config/database.ts"],
    },
  },
  esbuild: {
    target: "node20",
  },
});
