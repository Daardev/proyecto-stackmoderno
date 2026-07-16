/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía (legacy no tenía autenticación:
 *              `views/admin.hbs` se servía sin login y los
 *              mutadores del API eran accesibles para cualquiera).
 *
 * Cambios clave:
 *   - Se introduce `auth.service.ts` con `login()` + `register()`
 *     y se prueba bcrypt + JWT sin tocar la BD: `prisma.usuario.*`
 *     se mockea con `vi.fn()` igual que en `vehiculos.service.spec.ts`.
 *   - Los tests de `login` cubren los dos caminos del legacy que
 *     hoy son posibles: (a) usuario inexistente → 401,
 *     (b) password incorrecta → 401, (c) éxito → token JWT.
 *   - `jwt.sign` se mockea o se usa el secret de test; así evitamos
 *     acoplar el test a un `JWT_SECRET` real del entorno.
 *
 * Conceptos legacy conservados:
 *   - La idea de "usuario único con credenciales" se mantiene; lo
 *     que cambia es que ahora se valida con bcrypt + JWT en vez de
 *     con un simple `if (req.body.password === "admin")` inline.
 * ============================================================
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

const prismaMock = {
  usuario: {
    findUnique: vi.fn(),
    create: vi.fn(),
  },
};

vi.mock("../../src/config/database", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/config/env", () => ({
  env: {
    jwt: {
      secret: "test-secret-32-chars-min-XXXXXXXX",
      expiresIn: "7d",
    },
    isProduction: false,
  },
}));

const { authService } = await import("../../src/services/auth.service");

describe("authService.login", () => {
  beforeEach(() => {
    prismaMock.usuario.findUnique.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("retorna token + usuario cuando credenciales son válidas", async () => {
    const passwordHash = await bcrypt.hash("admin123", 4);
    prismaMock.usuario.findUnique.mockResolvedValue({
      id: "u1",
      email: "admin@rut66.cl",
      passwordHash,
      nombre: "Admin",
      rol: "Admin",
      activo: true,
    });

    const result = await authService.login({
      email: "admin@rut66.cl",
      password: "admin123",
    });

    expect(result.token).toBeTruthy();
    expect(result.usuario.email).toBe("admin@rut66.cl");
    expect(result.usuario.rol).toBe("Admin");

    const decoded = jwt.verify(result.token, "test-secret-32-chars-min-XXXXXXXX") as {
      sub: string;
      email: string;
      rol: string;
    };
    expect(decoded.sub).toBe("u1");
    expect(decoded.email).toBe("admin@rut66.cl");
  });

  it("lanza unauthorized (401) si el usuario no existe", async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(null);

    await expect(
      authService.login({ email: "missing@rut66.cl", password: "x123456" })
    ).rejects.toMatchObject({
      name: "HttpError",
      statusCode: 401,
      code: "NO_AUTORIZADO",
    });
  });

  it("lanza unauthorized (401) si el usuario está inactivo", async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({
      id: "u2",
      email: "inactive@rut66.cl",
      passwordHash: await bcrypt.hash("x123456", 4),
      nombre: "Inactive",
      rol: "Admin",
      activo: false,
    });

    await expect(
      authService.login({ email: "inactive@rut66.cl", password: "x123456" })
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it("lanza unauthorized (401) si la contraseña es incorrecta", async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({
      id: "u3",
      email: "admin@rut66.cl",
      passwordHash: await bcrypt.hash("correcta-123456", 4),
      nombre: "Admin",
      rol: "Admin",
      activo: true,
    });

    await expect(
      authService.login({ email: "admin@rut66.cl", password: "otra-123456" })
    ).rejects.toMatchObject({ statusCode: 401 });
  });

  it("normaliza email a lowercase antes de buscar", async () => {
    const passwordHash = await bcrypt.hash("test1234", 4);
    prismaMock.usuario.findUnique.mockResolvedValue({
      id: "u4",
      email: "admin@rut66.cl",
      passwordHash,
      nombre: "Admin",
      rol: "Admin",
      activo: true,
    });

    await authService.login({ email: "ADMIN@RUT66.CL", password: "test1234" });

    expect(prismaMock.usuario.findUnique).toHaveBeenCalledWith({
      where: { email: "admin@rut66.cl" },
    });
  });
});

describe("authService.crearUsuarioAdmin", () => {
  it("hashea el password antes de guardar", async () => {
    const created = {
      id: "u-new",
      email: "new@rut66.cl",
      nombre: "Nuevo",
      rol: "Admin",
    };
    prismaMock.usuario.create.mockResolvedValue(created);

    const result = await authService.crearUsuarioAdmin(
      "new@rut66.cl",
      "plain-pass-1234",
      "Nuevo Admin"
    );

    expect(prismaMock.usuario.create).toHaveBeenCalledTimes(1);
    const callArg = prismaMock.usuario.create.mock.calls[0][0] as {
      data: { passwordHash: string; email: string };
    };
    expect(callArg.data.email).toBe("new@rut66.cl");
    expect(callArg.data.passwordHash).not.toBe("plain-pass-1234");
    expect(await bcrypt.compare("plain-pass-1234", callArg.data.passwordHash)).toBe(true);
    expect(result.id).toBe("u-new");
  });
});
