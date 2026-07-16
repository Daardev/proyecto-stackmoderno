/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía (legacy no tenía frontend separado:
 *              todo se renderizaba en el mismo Express vía
 *              `controllers/web.controller.js` + `views/*.hbs`).
 *
 * Cambios clave:
 *   - El frontend se independiza del backend: ahora Astro genera
 *     las páginas y se comunica con la API por HTTP. En legacy,
 *     el servidor Express entregaba HTML directamente.
 *   - `output: "server"` (SSR) reemplaza al renderizado HBS del
 *     legacy. Cada vista decide en su frontmatter si prerenderizar
 *     o renderizar bajo demanda (ej. `/admin` se renderiza por
 *     request porque lee cookies).
 *   - Adapter seleccionable por `DEPLOY_TARGET` (node | vercel |
 *     cloudflare): la misma app se empaqueta para Node standalone,
 *     Vercel Serverless o Cloudflare Pages sin cambiar el código.
 *     En legacy solo existía un Express único sin esta decisión.
 *   - Integración `tailwind({ applyBaseStyles: true })` reemplaza
 *     el Bootstrap 5 que el legacy cargaba por CDN en
 *     `views/partials/head.hbs`.
 *
 * Conceptos legacy conservados:
 *   - El puerto 4321 es análogo al 3000 del legacy: la primera
 *     opción de desarrollo queda explícita en `server.port`.
 *   - `host: true` mantiene el equivalente al `app.set('host', '0.0.0.0')`
 *     del legacy, útil para probar desde otros dispositivos en la LAN.
 * ============================================================
 */

import { defineConfig } from "astro/config";
import node from "@astrojs/node";
import vercel from "@astrojs/vercel/serverless";
import cloudflare from "@astrojs/cloudflare";
import tailwind from "@astrojs/tailwind";

const target = (process.env.DEPLOY_TARGET ?? "node").toLowerCase();

const adapters = {
  node: () => node({ mode: "standalone" }),
  vercel: () => vercel({ webAnalytics: false }),
  cloudflare: () => cloudflare({ mode: "directory", imageService: true }),
};

const adapter = (adapters[target] ?? adapters.node)();

export default defineConfig({
  output: "server",
  adapter,
  integrations: [tailwind({ applyBaseStyles: true })],
  server: {
    port: 4321,
    host: true,
  },
  vite: {
    ssr: {
      noExternal: [],
    },
  },
});
