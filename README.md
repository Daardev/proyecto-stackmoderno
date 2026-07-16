# Automotora Ruta 66 — v2.0 (Reestructurado)

Aplicación web fullstack para administrar el inventario de una automotora de vehículos usados. Versión modernizada con **TypeScript**, **Astro**, **Express modular**, **Neon (Serverless Postgres)** y **Cloudinary** para imágenes.

> 🔁 Esta versión reemplaza el monolito Node + Handlebars + JSON de la v1.x. La estructura legacy está en la raíz (`/controllers`, `/services`, `/views`) sólo a modo histórico. La nueva arquitectura vive en [`apps/`](./apps).

## 🏗️ Arquitectura

```
automotora-ruta66/         (monorepo npm workspaces)
├── apps/
│   ├── backend/           API REST modular (Node 20 + Express + TS + Prisma + Vitest)
│   └── frontend/          Sitio público + dashboard (Astro 4 + TS + Tailwind)
├── docs/
│   └── LEGACY_MAPPING.md  Mapa archivo-a-archivo de la migración v1 → v2
├── vercel.json            Routing dual API + frontend para Vercel
├── .gitignore             Exclusiones estándar (node_modules, .env, dist, etc.)
└── package.json           Workspaces y scripts raíz
```

### Stack técnico

| Capa | Tecnología | Propósito |
|---|---|---|
| Frontend | **Astro 4** + **TypeScript** | Renderizado híbrido (SSR para auth + estático para páginas públicas) |
| Estilos | **Tailwind CSS 3** | Diseño rápido y consistente |
| Backend | **Express 4** + **TypeScript** + **ESM** | API REST modular por capas |
| Validación | **Zod** | Schemas tipados en runtime |
| ORM | **Prisma 5** | Mapeo objeto-relacional |
| Base de datos | **Neon** (Postgres serverless) | Persistencia de vehículos y usuarios |
| Imágenes | **Cloudinary** | Almacenamiento + transformaciones on-the-fly |
| Auth | **JWT + bcrypt** | Protección del dashboard admin |
| Seguridad | **Helmet**, **CORS**, **Rate limit** | Hardening HTTP |
| Tests | **Vitest** | Suite unit/integration en `apps/backend/test/` (78 tests) |
| Despliegue | **Vercel** (frontend también en **Cloudflare Pages** vía `DEPLOY_TARGET`) | Backend serverless + frontend SSR |
| Runtime | **Node.js 20.x** LTS | Cumple `engines.node >= 20` |

## 🚀 Inicio rápido

### Requisitos

- Node.js **≥ 20.0.0**
- npm 10+
- Una cuenta en [Neon](https://neon.tech) (Postgres serverless)
- Una cuenta en [Cloudinary](https://cloudinary.com)
- Opcional: [Vercel CLI](https://vercel.com/docs/cli) para deploy en Vercel
- Opcional: [Wrangler CLI](https://developers.cloudflare.com/workers/wrangler/) para deploy del frontend en Cloudflare Pages

### Instalación

```bash
# 1. Clonar e instalar dependencias (monorepo)
# Repositorio del proyecto original v1 (CommonJS + HBS + JSON).
# Este directorio contiene la versión v2 modernizada con la misma URL.
git clone https://github.com/FaboTower/automotora-ruta66.git
cd automotora-ruta66
npm install

# 2. Configurar variables de entorno del backend
cp apps/backend/.env.example apps/backend/.env
# editar apps/backend/.env con tu DATABASE_URL, credenciales Cloudinary, JWT_SECRET

# 3. Configurar variables de entorno del frontend
cp apps/frontend/.env.example apps/frontend/.env
# editar apps/frontend/.env con PUBLIC_API_URL

# 4. Generar cliente Prisma y aplicar migraciones
npm run prisma:generate --workspace=@automotora/backend
npm run prisma:migrate --workspace=@automotora/backend

# 5. Cargar datos iniciales (usuario admin + vehículos demo)
npm run db:seed --workspace=@automotora/backend
# → Crea admin@rut66.cl / admin123 (cámbialo en producción)
```

### Desarrollo

```bash
# Levantar ambos servidores en paralelo
npm run dev
#   • Backend  → http://localhost:4000
#   • Frontend → http://localhost:4321

# O individualmente
npm run dev:backend
npm run dev:frontend
```

## 📚 Estructura del backend (`apps/backend/`)

```
apps/backend/
├── prisma/
│   ├── schema.prisma         Modelos: Vehiculo, Usuario
│   ├── seed.ts               Carga inicial: admin + vehículos demo
│   └── migrations/           Historial de cambios del esquema
├── src/
│   ├── config/
│   │   ├── env.ts            Variables de entorno tipadas
│   │   ├── database.ts       Singleton de PrismaClient
│   │   └── cloudinary.ts     SDK v2 + helpers de upload/delete
│   ├── controllers/          Capa HTTP: traduce req/res → servicio
│   │   ├── auth.controller.ts
│   │   └── vehiculos.controller.ts
│   ├── services/             Lógica de negocio + persistencia
│   │   ├── auth.service.ts
│   │   └── vehiculos.service.ts
│   ├── routes/               Define los endpoints por recurso
│   │   ├── auth.routes.ts
│   │   └── vehiculos.routes.ts
│   ├── middlewares/          auth, upload, error, 404
│   ├── utils/
│   │   ├── errors.ts         HttpError + helpers (badRequest, notFound…)
│   │   ├── normalizadores.ts Limpieza de textos y patentes
│   │   └── schemas.ts        Validación con Zod
│   ├── app.ts                buildApp(): composición del Express
│   └── server.ts             listen() + graceful shutdown
├── test/                     Suite Vitest (78 tests en 8 archivos)
│   ├── controllers/          Specs de los controllers (mockean al service)
│   ├── middlewares/          Specs de los middlewares (auth, error)
│   ├── services/             Specs de los services (mockean Prisma)
│   └── utils/                Specs de errores, normalizadores y schemas
├── vitest.config.ts          Configuración del runner (cubre `src/**/*.ts`)
├── .env.example              Plantilla de variables de entorno
└── tsconfig.json
```

### Endpoints principales

| Método | Ruta | Auth | Descripción |
|---|---|---|---|
| GET | `/api/health` | — | Comprobación de servicio |
| POST | `/api/auth/login` | — | Login con email + password (rate-limited) |
| GET | `/api/auth/me` | JWT | Datos del usuario autenticado |
| GET | `/api/vehiculos` | — | Listar con filtros y orden |
| GET | `/api/vehiculos/:id` | — | Obtener por ID |
| GET | `/api/vehiculos/patente/:p` | — | Obtener por patente |
| GET | `/api/vehiculos/marca/:m` | — | Listar por marca |
| POST | `/api/vehiculos` | JWT | Crear (soporta multipart con imagen) |
| PUT | `/api/vehiculos/:id` | JWT | Actualizar (soporta imagen) |
| PATCH | `/api/vehiculos/:id/estado` | JWT | Cambiar estado |
| DELETE | `/api/vehiculos/:id` | JWT | Eliminar por ID |
| DELETE | `/api/vehiculos/patente/:p` | JWT | Eliminar por patente |
| DELETE | `/api/vehiculos/marca/:m` | JWT | Eliminar por marca |

### Respuesta de error uniforme

```json
{
  "ok": false,
  "error": {
    "code": "DATOS_INVALIDOS",
    "message": "La patente es obligatoria",
    "details": { /* opcional: detalles específicos */ }
  }
}
```

### Códigos HTTP frecuentes

| Código | Significado |
|---:|---|
| 200 | OK |
| 201 | Recurso creado |
| 400 | Datos inválidos (Zod o campos no permitidos) |
| 401 | Sin token / token inválido |
| 404 | Vehículo, marca o ruta no encontrada |
| 409 | Patente duplicada |
| 429 | Rate limit excedido |
| 500 | Error inesperado |

## 🎨 Estructura del frontend (`apps/frontend/`)

```
apps/frontend/
├── src/
│   ├── components/         Navbar, Footer, VehiculoCard
│   ├── layouts/            Layout.astro con Navbar + Footer
│   ├── lib/
│   │   ├── api.ts          Tipos del dominio (Vehiculo, etc.)
│   │   └── vehiculos.ts    Cliente HTTP con cookies de auth
│   ├── pages/
│   │   ├── index.astro              Home
│   │   ├── catalogo.astro           Listado
│   │   ├── vehiculos/[id].astro     Detalle
│   │   ├── login.astro              Auth
│   │   └── admin/
│   │       ├── index.astro          Dashboard (protegido)
│   │       └── logout.astro         Cierre de sesión
│   ├── styles/global.css    Tailwind layers
│   └── env.d.ts             Tipos de import.meta.env (Astro)
├── astro.config.mjs         Adapter seleccionable por DEPLOY_TARGET
├── tailwind.config.mjs      Paleta personalizada "ruta-66"
├── wrangler.toml            Config para Cloudflare Pages (opcional)
└── tsconfig.json
```

## 🔐 Autenticación del dashboard

1. El usuario envía sus credenciales a `POST /api/auth/login` (rate-limited a 20 req / 15 min).
2. El backend valida con bcrypt y firma un JWT (`JWT_SECRET`, expira en `JWT_EXPIRES_IN`).
3. El frontend guarda el token en una cookie `httpOnly`, `sameSite=lax`, `secure` en producción.
4. Rutas protegidas (`/admin/*`) verifican la cookie y redirigen a `/login` si falta.
5. Todas las mutaciones de la API (`POST`, `PUT`, `PATCH`, `DELETE`) requieren el header `Authorization: Bearer <token>`.

### Crear el primer admin

El script `npm run db:seed` crea automáticamente:

- **Email:** `admin@rut66.cl`
- **Contraseña:** `admin123`

⚠️ **Cambia la contraseña** en producción y considera añadir 2FA en una iteración futura.

## ☁️ Despliegue en Vercel

Este monorepo usa **dos proyectos de Vercel** apuntando al mismo repo:

| Proyecto | Root Directory | Build Command | Output |
|---|---|---|---|
| `ruta66-api` | `apps/backend` | `npm run build` (en el workspace) | serverless node |
| `ruta66-web` | `apps/frontend` | `npm run build` (en el workspace) | estáticos + SSR |
| `ruta66-root` | `./` | (opcional) | configuración global vía `vercel.json` |

### Variables de entorno requeridas (Vercel Dashboard)

**Backend (`ruta66-api`):**

| Var | Origen |
|---|---|
| `DATABASE_URL` | Neon (con `?sslmode=require`) |
| `CLOUDINARY_CLOUD_NAME` | Consola de Cloudinary |
| `CLOUDINARY_API_KEY` | Consola de Cloudinary |
| `CLOUDINARY_API_SECRET` | Consola de Cloudinary |
| `CLOUDINARY_FOLDER` | `automotora-ruta66` |
| `JWT_SECRET` | `openssl rand -hex 64` |
| `JWT_EXPIRES_IN` | `7d` |
| `FRONTEND_URL` | URL del deploy del frontend (`https://ruta66-web.vercel.app`) |
| `MAX_FILE_SIZE_MB` | `5` |
| `NODE_ENV` | `production` |

**Frontend (`ruta66-web`):**

| Var | Valor |
|---|---|
| `PUBLIC_API_URL` | URL del deploy del backend (`https://ruta66-api.vercel.app`) |

> 🚨 Astro expone al cliente las variables que empiezan con `PUBLIC_`. Nunca pongas secretos ahí.

### Deploy paso a paso

```bash
# Instalar Vercel CLI
npm i -g vercel

# Login
vercel login

# Opción A — Proyecto único (recomendado, usa vercel.json raíz):
#   Crea un solo proyecto Vercel con Root Directory = "./".
#   El vercel.json raíz compila ambos workspaces y enruta /api/* → backend.
vercel
# configurar: link a repo, env vars del backend + PUBLIC_API_URL del frontend

# Opción B — Dos proyectos (un Vercel project por workspace):
cd apps/backend && vercel   # configurar: root = apps/backend, env vars backend
cd ../frontend && vercel    # configurar: root = apps/frontend, PUBLIC_API_URL

# Promover a producción
vercel --prod
```

## 🔄 Migración desde la v1 (JSON + HBS)

Si vienes del proyecto original (CommonJS, `data/vehiculos.json`, `uploads/`), sigue estos pasos para migrar datos:

1. Exporta el array JSON de `data/vehiculos.json` (versión local).
2. Sube cada imagen a Cloudinary con el SDK (`cloudinary.uploader.upload`), obtén `secure_url` + `public_id`.
3. Construye los registros con la nueva forma:

   ```ts
   {
     patente: "LKPB32",
     marca: "Toyota",
     modelo: "Corolla",
     anio: 2019,
     precio: 12990000,
     kilometraje: 68000,
     transmision: "Automatica", // sin tilde
     combustible: "Bencina",
     estado: "Disponible",
     imagenUrl: "https://res.cloudinary.com/.../image.jpg",
     imagenPublicId: "automotora-ruta66/toyota-corolla-1",
   }
   ```

4. Inserta con `prisma.vehiculo.createMany({ data })` desde un script Node.

## 📜 Scripts disponibles

```bash
# Desde la raíz del monorepo
npm run dev                # Backend + Frontend en paralelo
npm run dev:backend        # Solo backend (tsx watch)
npm run dev:frontend       # Solo Astro dev
npm run build              # Build de ambos workspaces
npm run start              # Inicia el backend compilado (node dist/server.js)
npm run typecheck          # Verifica tipos en ambos workspaces
npm run lint               # Placeholder de linting (por workspace)
npm run test               # Ejecuta Vitest en apps/backend/test (78 tests)
npm run prisma:generate    # Genera cliente Prisma
npm run prisma:migrate     # Aplica migraciones al dev DB
npm run prisma:deploy      # Aplica migraciones en producción (sin --create-only)
npm run db:seed            # Carga admin + vehículos demo

# Desde apps/frontend (deploy targets)
npm run build:node         # Build con adapter @astrojs/node (default)
npm run build:vercel       # Build con adapter @astrojs/vercel
npm run build:cloudflare   # Build con adapter @astrojs/cloudflare (Pages Functions)
```

## 🌍 Despliegue dual: Vercel + Cloudflare Pages

El frontend soporta dos targets de deploy seleccionables por variable de entorno:

| `DEPLOY_TARGET` | Adapter activo     | Comando de build          | Plataforma |
|-----------------|--------------------|---------------------------|------------|
| `node` (default)| `@astrojs/node`    | `npm run build:node`      | Local / VM |
| `vercel`        | `@astrojs/vercel`  | `npm run build:vercel`    | Vercel     |
| `cloudflare`    | `@astrojs/cloudflare` (directory mode → Pages Functions) | `npm run build:cloudflare` | Cloudflare Pages |

```bash
# Vercel (auto-detecta Astro)
npm run build:vercel

# Cloudflare Pages (configura Build Command = "npm run build:cloudflare" en el dashboard)
npm run build:cloudflare
```

**Backend** sigue siendo Express + Prisma + Neon → desplegarlo en **Vercel Functions** (no es viable en Cloudflare Workers sin reescribir a handlers del Workers runtime). Configura `FRONTEND_URL` y `FRONTEND_URL_EXTRA` (CSV) en el backend con los dominios del deploy.

> ⚠️ **CORS**: el backend permite múltiples orígenes vía whitelist (`apps/backend/src/config/env.ts`). Variable `FRONTEND_URL_EXTRA=https://ruta66.pages.dev,ruta66.pages.dev` para sumar el deploy de Cloudflare Pages.

## 🛣️ Roadmap

- [x] Migración a TypeScript + ESM
- [x] Persistencia en Postgres (Neon)
- [x] Almacenamiento de imágenes en Cloudinary
- [x] Autenticación JWT para `/admin`
- [x] Despliegue en Vercel
- [x] Despliegue dual **Vercel + Cloudflare Pages** (selectable via `DEPLOY_TARGET`)
- [x] Suite de tests con **Vitest** (`apps/backend/test/`)
- [ ] Paginación y búsqueda parcial en catálogo
- [ ] Pruebas E2E con Playwright
- [ ] Integración con API de RTO / SOAP
- [ ] 2FA para el dashboard

## 📄 Licencia

ISC © FaboTower

---

## 🔗 Mapa de migración Legacy → Nuevo

Cada archivo del proyecto nuevo lleva un comentario al inicio que indica su equivalente en la versión legacy. **49 archivos** del nuevo código (backend + frontend + configs + deploy) llevan una cabecera `🆕 MIGRACIÓN DESDE PROYECTO LEGACY` con tres secciones:

- **Origen legacy**: ruta del archivo equivalente en v1 (o `❌ no existía`)
- **Cambios clave**: bullets con lo que se transformó en este archivo puntual
- **Conceptos legacy conservados**: qué se mantuvo igual para preservar la lógica de negocio

Adicionalmente, existe un **mapa completo y detallado** en:

👉 **[docs/LEGACY_MAPPING.md](./docs/LEGACY_MAPPING.md)**

Ese documento es la guía maestra del proyecto: contiene

- Tabla archivo-a-archivo de toda la migración
- Explicación de qué quedó, qué se eliminó y qué se transformó
- Sección sobre los conceptos del legacy que se conservaron
- Diagrama del flujo de autenticación (legacy vs nuevo)

Si vienes de la v1, abre primero docs/LEGACY_MAPPING.md y de ahí podrás navegar al archivo equivalente en el nuevo código abriendo su comentario inicial.
