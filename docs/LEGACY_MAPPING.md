# 🗺️ Mapa de migración: Legacy v1 → Nuevo v2

Este documento explica la **correspondencia técnica** entre el proyecto original
(Automotora Ruta 66 v1.x — Node.js + Express + Handlebars + JSON) y la versión
refactorizada (v2.0 — monorepo TypeScript + Astro + Prisma/Neon + Cloudinary).

> 🎯 **Objetivo pedagógico:** que cualquier estudiante que conozca la versión
> anterior pueda identificar rápidamente dónde quedó cada responsabilidad.

---

## 🏛️ Cambios estructurales globales

| Aspecto | Legacy (v1.x) | Nuevo (v2.0) |
|---|---|---|
| Tipo de proyecto | Monolito | Monorepo (npm workspaces) |
| Runtime | CommonJS (`require`) | ESM (`import` / `export`) |
| Lenguaje | JavaScript | TypeScript |
| Frontend | Handlebars (renderizado servidor) | Astro 4 + TypeScript + Tailwind |
| Backend | Node.js + Express | Node.js 20 + Express 4 |
| Persistencia | `fs/promises` sobre JSON | Prisma + Postgres (Neon serverless) |
| Imágenes | Multer + disco local (`uploads/`) | Multer (memory) + Cloudinary CDN |
| Autenticación | ❌ no existía | JWT + bcrypt + cookie httpOnly |
| Validación | Manual (utils/validacionesVehiculo.js) | Zod (runtime + tipos) |
| Deploy | Sin configurar | Vercel (dual) + GitHub Actions CI |

---

## 📂 Tabla archivo-a-archivo

### 🟢 Raíz del proyecto

| Archivo nuevo | Equivalente legacy |
|---|---|
| `package.json` | Antiguo `package.json` (ahora es monorepo, ya no existe a nivel raíz) |
| `package-lock.json` | `package-lock.json` (regenerado por npm workspaces) |
| `vercel.json` | ❌ no existía (configuración manual con `yargs`) |
| `.github/workflows/ci.yml` | ❌ no existía |
| `README.md` | El nuevo documento reemplaza a `docs/plan-pruebas-manuales-api.md` y `docs/auditoria-solucion.md` |

### 🔵 Backend — `apps/backend/`

#### Configuración
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/server.ts` | `app.js` (líneas finales con `iniciar()` y `listen`) | Punto de entrada separado, ahora importa `app` desde `app.ts` |
| `src/app.ts` | `app.js` (configuración del servidor Express) | Toda la configuración de Express está aquí, testeable |
| `src/config/env.ts` | Variables `process.env` dispersas en `app.js` | Tipado fuerte con `env.cloudinary.*`, `env.jwt.*`, etc. |
| `src/config/database.ts` | `data/vehiculos.json` + `fs/promises` en `services/vehiculos.service.js` | Singleton de PrismaClient con cache para evitar reconexiones en dev |
| `src/config/cloudinary.ts` | `middlewares/upload.middleware.js` (config) + `utils/imagenes.js` (delete) | Wrapper que combina upload + delete con transformaciones automáticas |

#### Controladores
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/controllers/vehiculos.controller.ts` | `controllers/vehiculos.controller.js` | Misma estructura de funciones, ahora tipadas y con `HttpError` |
| `src/controllers/auth.controller.ts` | ❌ no existía (legacy sin auth) | Nuevo: login + me |

#### Servicios
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/services/vehiculos.service.ts` | `services/vehiculos.service.js` | Misma estructura: listar/buscar/crear/actualizar/eliminar. La persistencia pasa de `fs.writeFile` a Prisma |
| `src/services/auth.service.ts` | ❌ no existía | Login con bcrypt + JWT |

#### Rutas
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/routes/vehiculos.routes.ts` | `routes/vehiculos.routes.js` | Mismas rutas (`/api/vehiculos`, `/patente/:patente`, etc.). Todas las mutaciones ahora pasan por el middleware JWT |
| `src/routes/auth.routes.ts` | ❌ no existía | `/api/auth/login`, `/api/auth/me` |

#### Middlewares
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/middlewares/error.middleware.ts` | `middlewares/error.middleware.js` | Misma idea: respuesta uniforme. Ahora tipado |
| `src/middlewares/notFound.middleware.ts` | `middlewares/notFound.middleware.js` | Mismo código, en TS |
| `src/middlewares/upload.middleware.ts` | `middlewares/upload.middleware.js` | Evoluciona: `memoryStorage` + accepts MIME via extensión como fallback |
| `src/middlewares/auth.middleware.ts` | ❌ no existía | JWT (header **o** cookie httpOnly) |

#### Utilidades
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/utils/errors.ts` | ❌ no existía como tal (legacy lanzaba `Error` con propiedades manuales) | `HttpError` tipado + helpers (`badRequest`, `notFound`, etc.) |
| `src/utils/normalizadores.ts` | `utils/normalizadores.js` | Mismas funciones (`normalizarTexto`, `normalizarPatente`) en TS |
| `src/utils/schemas.ts` | `utils/validacionesVehiculo.js` | Validación con **Zod** (más robusto, con tipos). Trata string vacío como `undefined` en filtros |

#### Prisma
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `prisma/schema.prisma` | `data/vehiculos.json` (estructura) | Modelo relacional con PK, FK, enums (`EstadoVehiculo`, `Transmision`, `Combustible`, `RolUsuario`), índices |
| `prisma/seed.ts` | `data/vehiculos.seed.js` | Mismos 6 vehículos + ahora también crea el usuario admin |

### 🟣 Frontend — `apps/frontend/`

#### Layouts y componentes
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/layouts/Layout.astro` | `views/partials/head.hbs` + `navbar.hbs` + `footer.hbs` (compuestos) | Composición única con Navbar + Footer + slot |
| `src/components/Navbar.astro` | `views/partials/navbar.hbs` | Misma estructura, ahora en Tailwind |
| `src/components/Footer.astro` | `views/partials/footer.hbs` | Idem |
| `src/components/VehiculoCard.astro` | `views/partials/vehiculoCard.hbs` | Recreado en Astro + Tailwind. Mismo aspecto visual |

#### Páginas
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/pages/index.astro` | `views/home.hbs` | Hero + stats + destacados. Cambia Bootstrap CDN → Tailwind |
| `src/pages/catalogo.astro` | `views/catalogo.hbs` | Lista de vehículos disponibles. Filtros via `?estado=…` |
| `src/pages/vehiculos/[id].astro` | `views/detalle.hbs` | Detalle con imagen, specs y CTA de contacto |
| `src/pages/login.astro` | ❌ no existía vista (legacy renderizaba admin sin login) | Form HTML POST que setea cookie httpOnly |
| `src/pages/admin/index.astro` | `views/admin.hbs` | Misma estructura visual (header, filtros, tabla, modal). Lógica JS reescrita usando `fetch` con `credentials: "include"` |
| `src/pages/admin/logout.astro` | ❌ no existía | Limpia cookies y redirige a `/` |

#### Lib
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/lib/api.ts` | ❌ no existía | Tipos TypeScript compartidos del dominio (`Vehiculo`, `Estado`, etc.) |
| `src/lib/vehiculos.ts` | `public/js/admin.js` (cliente HTTP) | Wrapper HTTP que se usa desde SSR (con `APIContext`) o desde el cliente |

#### Estilos
| Archivo | Equivalente legacy | Notas |
|---|---|---|
| `src/styles/global.css` | `public/css/styles.css` | Reescrito con Tailwind. Conservamos solo la fuente y reset base |
| `tailwind.config.mjs` | ❌ no existía (legacy usaba Bootstrap CDN) | Paleta `ruta-66-*` que reemplaza los colores `--ruta-*` del CSS legacy |

### ⚪ Configuración de deploy

| Archivo | Equivalente legacy |
|---|---|
| `apps/backend/vercel.json` | ❌ no existía (no había deploy configurado) |
| `vercel.json` (raíz) | ❌ no existía (configuración manual con `yargs`) |
| `apps/frontend/.env.example` | ❌ no existía (legacy usaba solo `PORT`/`NODE_ENV`) |

---

## 🔄 Flujo de autenticación: legacy → nuevo

| Paso | Legacy (v1) | Nuevo (v2) |
|---|---|---|
| 1. Login del admin | Directo, sin auth. `views/admin.hbs` mostraba la UI | `POST /login` (Astro) → `POST /api/auth/login` (Express) → setea cookie `token` httpOnly + redirige a `/admin` |
| 2. Validación de sesión | ❌ no existía (cualquiera podía entrar) | `admin/index.astro` lee la cookie server-side y redirige a `/login` si falta |
| 3. Llamadas del admin al backend | `axios` (con `baseURL: "/api"`) sin auth | `fetch(..., { credentials: "include" })` — la cookie httpOnly viaja automáticamente, y el backend la acepta vía `authMiddleware` |

---

## 🧠 Conceptos reaprovechados (mismas reglas de negocio)

| Concepto | Dónde estaba | Dónde está ahora |
|---|---|---|
| Patente normalizada (uppercase, sin guiones) | `utils/normalizadores.js:normalizarPatente` | `apps/backend/src/utils/normalizadores.ts:normalizarPatente` |
| Enums válidos de estado (`Disponible`, `Reservado`, `Vendido`) | `utils/validacionesVehiculo.js` | `apps/backend/src/utils/schemas.ts:estadoEnum` (Zod) + `apps/backend/prisma/schema.prisma:enum EstadoVehiculo` |
| Formato CLP (`$12.990.000`) | `public/js/admin.js:formatearPrecio` | `apps/frontend/src/lib/vehiculos.ts:formatPrecio` + también en el `<script>` del admin |
| Patente única en BD | `services/vehiculos.service.js` chequeaba array | `apps/backend/src/services/vehiculos.service.ts:crear()` con constraint `@unique` en Prisma |
| Multer acepta JPG/PNG/WebP | `middlewares/upload.middleware.js` | `apps/backend/src/middlewares/upload.middleware.ts` (más tolerante: detecta MIME por extensión si PowerShell envía `application/octet-stream`) |
| Manejo uniforme de errores | `middlewares/error.middleware.js` respondía `{ ok:false, error:{ code, message } }` | `apps/backend/src/middlewares/error.middleware.ts` — mismo shape, ahora tipado + maneja ZodError y MulterError específicamente |

---

## 🚮 Lo que se eliminó (y por qué)

| Legacy eliminado | Motivo |
|---|---|
| `app.js` | Reemplazado por `apps/backend/src/{server,app}.ts` con responsabilidades separadas y testeabilidad |
| `controllers/web.controller.js` | El frontend ya no es server-rendered: lo maneja Astro |
| `routes/web.routes.js` | Misma razón |
| `services/vehiculos.service.js` (versión JS) | Reemplazado por su homólogo TS + persistencia real en BD |
| `utils/hbs.helpers.js` | No hay Handlebars en el nuevo; las funciones se fueron con cada vista |
| `utils/imagenes.js` (parte de delete) | Integrado en `config/cloudinary.ts` |
| `data/vehiculos.json` | Reemplazado por tablas en Neon |
| `data/vehiculos.seed.js` (versión JS) | Reemplazado por `prisma/seed.ts` |
| `public/css/styles.css` | Reemplazado por estilos Tailwind (`src/styles/global.css`) |
| `public/js/admin.js` | Lógica equivalente en `<script>` de `pages/admin/index.astro` |
| `public/img/*` | Las imágenes las gestiona Cloudinary (URLs dinámicas) |
| `views/` (todos los `.hbs`) | Reemplazados por páginas Astro (`.astro`) y componentes |
| `uploads/` | Las imágenes ahora están en Cloudinary |
| `docs/` (legacy) | Reemplazado por `docs/LEGACY_MAPPING.md` (este documento) |

---

## 🧭 Cómo comparar con un archivo legacy

Aunque la carpeta `legacy/` ya no existe en el repo (borrada), cada archivo
nuevo lleva un comentario al inicio con esta forma:

```ts
/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: utils/validacionesVehiculo.js
 * Cambios clave: validación con Zod en vez de funciones sueltas; …
 * ============================================================
 */
```

Si necesitas ver el código legacy original, está disponible en el **historial
de Git** (commit justo antes de esta migración).
