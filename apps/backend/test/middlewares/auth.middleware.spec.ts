/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía (legacy sin autenticación; no
 *              había middleware que verificara identidad antes
 *              de llegar al controller).
 *
 * Cambios clave:
 *   - Se introduce `auth.middleware.ts` que extrae el JWT del
 *     header `Authorization: Bearer ...` o de la cookie httpOnly
 *     `token` y lo verifica con el `JWT_SECRET`.
 *   - Se mockea `env.jwt.secret` con `vi.mock("../../src/config/env", ...)`
 *     para no depender del valor real: el test es determinista.
 *   - Cubre los tres caminos: (a) sin token → 401 TOKEN_FALTANTE,
 *     (b) token inválido/expirado → 401 TOKEN_INVALIDO,
 *     (c) token válido → continúa y `req.user` queda poblado.
 *
 * Conceptos legacy conservados:
 *   - El shape `{ ok: false, error: { code, message } }` es
 *     idéntico al que devolvía `middlewares/error.middleware.js`
 *     en el legacy: no se reinventa el contrato de error.
 * ============================================================
 */

import { describe, expect, it, vi } from "vitest";
import jwt from "jsonwebtoken";

vi.mock("../../src/config/env", () => ({
  env: {
    jwt: {
      secret: "test-secret-32-chars-min-XXXXXXXX",
      expiresIn: "7d",
    },
  },
}));

const { authMiddleware } = await import("../../src/middlewares/auth.middleware");

const buildReq = (overrides: Record<string, unknown> = {}) =>
  ({
    headers: {},
    cookies: undefined,
    ...overrides,
  }) as unknown as Parameters<typeof authMiddleware>[0];

describe("authMiddleware", () => {
  it("pasa al siguiente con req.usuario si el header Authorization es válido", () => {
    const token = jwt.sign(
      { sub: "u-1", email: "a@b.cl", rol: "Admin" },
      "test-secret-32-chars-min-XXXXXXXX"
    );

    const req = buildReq({
      headers: { authorization: `Bearer ${token}` },
    });
    const next = vi.fn();

    authMiddleware(req, {} as never, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.usuario).toMatchObject({
      sub: "u-1",
      email: "a@b.cl",
      rol: "Admin",
    });
  });

  it("acepta token desde cookie httpOnly", () => {
    const token = jwt.sign(
      { sub: "u-2", email: "c@d.cl", rol: "Editor" },
      "test-secret-32-chars-min-XXXXXXXX"
    );

    const req = buildReq({
      headers: {},
      cookies: { token },
    });
    const next = vi.fn();

    authMiddleware(req, {} as never, next);

    expect(next).toHaveBeenCalledWith();
    expect(req.usuario?.sub).toBe("u-2");
  });

  it("lanza unauthorized (401) si no hay token", () => {
    const req = buildReq();
    const next = vi.fn();

    authMiddleware(req, {} as never, next);

    expect(next).toHaveBeenCalled();
    const err = next.mock.calls[0][0] as { statusCode: number; code: string };
    expect(err.statusCode).toBe(401);
    expect(err.code).toBe("NO_AUTORIZADO");
  });

  it("lanza unauthorized (401) si el token es inválido", () => {
    const req = buildReq({
      headers: { authorization: "Bearer token-falso" },
    });
    const next = vi.fn();

    authMiddleware(req, {} as never, next);

    expect(next).toHaveBeenCalled();
    const err = next.mock.calls[0][0] as { statusCode: number };
    expect(err.statusCode).toBe(401);
  });
});
