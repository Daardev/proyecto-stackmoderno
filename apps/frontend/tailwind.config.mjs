/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: public/css/styles.css
 *              (definía `:root { --ruta-red, --ruta-gold, ... }`
 *              y clases como `.hero-ruta`, `.admin-panel`, etc.).
 *
 * Cambios clave:
 *   - La paleta `--ruta-red` y compañía del CSS legacy se traduce
 *     a una escala `ruta-66-{50,100,500,600,700,900}` consumible
 *     con clases utilitarias (`bg-ruta-66-700`, `text-ruta-66-500`).
 *   - Bootstrap 5 (cargado por CDN en el legacy) se elimina por
 *     completo: aquí se usa solo Tailwind como sistema de diseño.
 *   - La fuente `Inter` definida aquí reemplaza la familia base
 *     heredada del navegador que el legacy dejaba en el `body`.
 *   - `content` limita el barrido de clases solo a `src/**`: el
 *     legacy escaneaba `views/`, `public/` y nada más.
 *
 * Conceptos legacy conservados:
 *   - La identidad cromática (naranjas cálidos sobre fondos
 *     oscuros) es la misma; solo cambia el mecanismo para
 *     aplicarla (utilitarias Tailwind vs CSS custom properties).
 * ============================================================
 */

/** @type {import('tailwindcss').Config} */
export default {
  content: ["./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}"],
  theme: {
    extend: {
      colors: {
        "ruta-66": {
          50: "#fef3e7",
          100: "#fcd9b3",
          500: "#e07b1f",
          600: "#c4621a",
          700: "#a14e14",
          900: "#5a2b0a",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
