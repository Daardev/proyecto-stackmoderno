/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía (legacy no tenía autenticación).
 *
 * Esta capa se encarga de:
 *   - Validar email + password contra la tabla `usuarios`.
 *   - Generar un JWT firmado con `JWT_SECRET` (env.jwt.secret).
 *   - Exponer un helper `crearUsuarioAdmin()` para el seed.
 *
 * Decisión de diseño: las contraseñas se guardan con bcrypt (10 rounds)
 * en la columna `passwordHash` del schema Prisma. Nunca en texto plano.
 *
 * El frontend guarda el JWT en una cookie httpOnly (no accesible vía
 * JS) — la cookie se setea desde Astro en `apps/frontend/src/pages/login.astro`
 * y viaja al backend automáticamente con `credentials: "include"`.
 * ============================================================
 */

import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { prisma } from "../config/database.js";
import { env } from "../config/env.js";
import { unauthorized } from "../utils/errors.js";
import type { LoginInput } from "../utils/schemas.js";
import type { AuthPayload } from "../middlewares/auth.middleware.js";

export const authService = {
  async login({ email, password }: LoginInput) {
    const usuario = await prisma.usuario.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (!usuario || !usuario.activo) {
      throw unauthorized("Credenciales inválidas");
    }

    const passwordValido = await bcrypt.compare(password, usuario.passwordHash);
    if (!passwordValido) {
      throw unauthorized("Credenciales inválidas");
    }

    const payload: AuthPayload = {
      sub: usuario.id,
      email: usuario.email,
      rol: usuario.rol,
    };

    const token = jwt.sign(payload, env.jwt.secret, {
      expiresIn: env.jwt.expiresIn,
    } as SignOptions);

    return {
      token,
      usuario: {
        id: usuario.id,
        email: usuario.email,
        nombre: usuario.nombre,
        rol: usuario.rol,
      },
    };
  },

  async crearUsuarioAdmin(email: string, password: string, nombre: string) {
    const passwordHash = await bcrypt.hash(password, 10);
    return prisma.usuario.create({
      data: { email: email.toLowerCase(), passwordHash, nombre, rol: "Admin" },
      select: { id: true, email: true, nombre: true, rol: true },
    });
  },
};
