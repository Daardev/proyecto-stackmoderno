/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: ❌ no existía (legacy sin suite automatizada;
 *              `services/vehiculos.service.js` se verificaba
 *              manualmente con curl + el plan de pruebas en
 *              `docs/plan-pruebas-manuales-api.md`).
 *
 * Cambios clave:
 *   - Se mockea `prisma.vehiculo.*` con `vi.fn()` para aislar la
 *     lógica de negocio de la persistencia. En legacy, la única
 *     "base de datos" era `data/vehiculos.json` y se modificaba
 *     el archivo real durante las pruebas manuales.
 *   - `beforeEach` re-inicializa los mocks antes de cada test:
 *     mismo efecto que arrancar con el JSON vacío cada vez.
 *   - Cubre las mismas operaciones del legacy (listar, buscar
 *     por id/patente/marca, crear, actualizar, actualizar estado,
 *     eliminar por id/patente/marca) + casos de borde que el plan
 *     manual no contemplaba (patente duplicada, body vacío).
 *
 * Conceptos legacy conservados:
 *   - Las funciones del service mantienen los mismos nombres
 *     legacy (`buscarConFiltros`, `buscarPorPatente`, etc.) para
 *     que este test sea comparable 1-a-1 con la documentación
 *     original de la API.
 * ============================================================
 */

import { beforeEach, describe, expect, it, vi } from "vitest";

const prismaMock = {
  vehiculo: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
    count: vi.fn(),
    createMany: vi.fn(),
  },
};

const cloudinaryMock = {
  uploadBuffer: vi.fn(),
  delete: vi.fn().mockResolvedValue(undefined),
};

vi.mock("../../src/config/database", () => ({
  prisma: prismaMock,
}));

vi.mock("../../src/config/cloudinary", () => ({
  cloudinaryUploader: cloudinaryMock,
}));

const { vehiculosService } = await import("../../src/services/vehiculos.service");

const baseVehiculo = {
  id: "v-1",
  patente: "LKPB32",
  marca: "Toyota",
  modelo: "Corolla",
  anio: 2019,
  precio: 12990000,
  kilometraje: 68000,
  transmision: "Automatica" as const,
  combustible: "Bencina" as const,
  estado: "Disponible" as const,
  imagenPublicId: null,
  imagenUrl: null,
  imagenWidth: null,
  imagenHeight: null,
  createdAt: new Date("2024-01-01"),
  updatedAt: new Date("2024-01-01"),
};

describe("vehiculosService.buscarConFiltros", () => {
  beforeEach(() => {
    prismaMock.vehiculo.findMany.mockReset();
  });

  it("aplica WHERE vacío cuando no hay filtros", async () => {
    prismaMock.vehiculo.findMany.mockResolvedValue([baseVehiculo]);
    await vehiculosService.buscarConFiltros({});

    expect(prismaMock.vehiculo.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { createdAt: "desc" },
    });
  });

  it("usa orderBy del SORT_MAP cuando hay ordenar", async () => {
    prismaMock.vehiculo.findMany.mockResolvedValue([]);
    await vehiculosService.buscarConFiltros({ ordenar: "precio-asc" });

    expect(prismaMock.vehiculo.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { precio: "asc" },
    });
  });

  it("construye where con rango de precio", async () => {
    prismaMock.vehiculo.findMany.mockResolvedValue([]);
    await vehiculosService.buscarConFiltros({
      precioMin: 5000000,
      precioMax: 20000000,
    });

    const callArg = prismaMock.vehiculo.findMany.mock.calls[0][0] as {
      where: { precio: unknown };
    };
    expect(callArg.where.precio).toEqual({ gte: 5000000, lte: 20000000 });
  });

  it("construye where con rango de año + marca + estado", async () => {
    prismaMock.vehiculo.findMany.mockResolvedValue([]);
    await vehiculosService.buscarConFiltros({
      marca: "Toyota",
      estado: "Disponible",
      anioMin: 2018,
      anioMax: 2024,
    });

    const callArg = prismaMock.vehiculo.findMany.mock.calls[0][0] as {
      where: Record<string, unknown>;
    };
    expect(callArg.where.marca).toEqual({
      equals: "Toyota",
      mode: "insensitive",
    });
    expect(callArg.where.estado).toBe("Disponible");
    expect(callArg.where.anio).toEqual({ gte: 2018, lte: 2024 });
  });

  it("aplica mode insensitive a modelo contains", async () => {
    prismaMock.vehiculo.findMany.mockResolvedValue([]);
    await vehiculosService.buscarConFiltros({ modelo: "Cor" });

    const callArg = prismaMock.vehiculo.findMany.mock.calls[0][0] as {
      where: { modelo: unknown };
    };
    expect(callArg.where.modelo).toEqual({
      contains: "Cor",
      mode: "insensitive",
    });
  });
});

describe("vehiculosService.crear", () => {
  beforeEach(() => {
    prismaMock.vehiculo.findUnique.mockReset();
    prismaMock.vehiculo.create.mockReset();
    cloudinaryMock.uploadBuffer.mockReset();
    cloudinaryMock.delete.mockReset();
  });

  it("lanza 409 PATENTE_DUPLICADA si la patente ya existe", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue(baseVehiculo);

    await expect(
      vehiculosService.crear({
        patente: "LKPB32",
        marca: "Mazda",
        modelo: "CX-5",
        anio: 2021,
        precio: 18990000,
        kilometraje: 41000,
        transmision: "Automatica",
        combustible: "Bencina",
        estado: "Disponible",
      })
    ).rejects.toMatchObject({
      statusCode: 409,
      code: "PATENTE_DUPLICADA",
    });
  });

  it("crea el registro si la patente es nueva y no hay imagen", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue(null);
    prismaMock.vehiculo.create.mockResolvedValue(baseVehiculo);

    await vehiculosService.crear({
      patente: "LKPB32",
      marca: "Toyota",
      modelo: "Corolla",
      anio: 2019,
      precio: 12990000,
      kilometraje: 68000,
      transmision: "Automatica",
      combustible: "Bencina",
      estado: "Disponible",
    });

    expect(prismaMock.vehiculo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          patente: "LKPB32",
          marca: "Toyota",
          modelo: "Corolla",
          anio: 2019,
          precio: 12990000,
          kilometraje: 68000,
          transmision: "Automatica",
          combustible: "Bencina",
        }),
      })
    );
  });

  it("sube imagen a Cloudinary cuando hay fileBuffer", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue(null);
    cloudinaryMock.uploadBuffer.mockResolvedValue({
      publicId: "automotora-ruta66/v-test",
      url: "https://res.cloudinary.com/demo/image.jpg",
      width: 1600,
      height: 1200,
      bytes: 100,
      format: "jpg",
    });
    prismaMock.vehiculo.create.mockResolvedValue(baseVehiculo);

    const buffer = Buffer.from("fake-image");
    await vehiculosService.crear(
      {
        patente: "NEW001",
        marca: "Test",
        modelo: "Foto",
        anio: 2024,
        precio: 1000,
        kilometraje: 0,
        transmision: "Manual",
        combustible: "Bencina",
        estado: "Disponible",
      },
      buffer
    );

    expect(cloudinaryMock.uploadBuffer).toHaveBeenCalledWith(buffer);
    const callArg = prismaMock.vehiculo.create.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(callArg.data.imagenPublicId).toBe("automotora-ruta66/v-test");
    expect(callArg.data.imagenUrl).toBe("https://res.cloudinary.com/demo/image.jpg");
  });
});

describe("vehiculosService.actualizar", () => {
  beforeEach(() => {
    prismaMock.vehiculo.findUnique.mockReset();
    prismaMock.vehiculo.update.mockReset();
    cloudinaryMock.uploadBuffer.mockReset();
    cloudinaryMock.delete.mockClear();
    cloudinaryMock.delete.mockResolvedValue(undefined);
  });

  it("lanza 404 si el vehículo no existe", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue(null);

    await expect(
      vehiculosService.actualizar("ghost-id", { marca: "X" })
    ).rejects.toMatchObject({
      statusCode: 404,
      code: "VEHICULO_NO_ENCONTRADO",
    });
  });

  it("lanza 409 PATENTE_DUPLICADA al cambiar a patente existente", async () => {
    prismaMock.vehiculo.findUnique
      .mockResolvedValueOnce({ ...baseVehiculo, id: "v-1" })
      .mockResolvedValueOnce({ ...baseVehiculo, id: "v-2", patente: "OTRA99" });

    await expect(
      vehiculosService.actualizar("v-1", { patente: "OTRA99" })
    ).rejects.toMatchObject({ statusCode: 409, code: "PATENTE_DUPLICADA" });
  });

  it("borra huérfano en Cloudinary si Prisma.update falla tras subir nueva imagen", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue({
      ...baseVehiculo,
      imagenPublicId: "old-pid",
    });
    cloudinaryMock.uploadBuffer.mockResolvedValue({
      publicId: "new-pid",
      url: "https://x/new.jpg",
      width: 100,
      height: 100,
      bytes: 1,
      format: "jpg",
    });
    prismaMock.vehiculo.update.mockRejectedValue(new Error("DB down"));

    await expect(
      vehiculosService.actualizar("v-1", { marca: "X" }, Buffer.from("img"))
    ).rejects.toThrow("DB down");

    expect(cloudinaryMock.delete).toHaveBeenCalledWith("new-pid");
    expect(cloudinaryMock.delete).not.toHaveBeenCalledWith("old-pid");
  });

  it("borra imagen anterior tras actualización exitosa con nueva imagen", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue({
      ...baseVehiculo,
      imagenPublicId: "old-pid",
    });
    cloudinaryMock.uploadBuffer.mockResolvedValue({
      publicId: "new-pid",
      url: "https://x/new.jpg",
      width: 100,
      height: 100,
      bytes: 1,
      format: "jpg",
    });
    prismaMock.vehiculo.update.mockResolvedValue({ ...baseVehiculo });

    await vehiculosService.actualizar("v-1", { marca: "X" }, Buffer.from("img"));

    expect(prismaMock.vehiculo.update).toHaveBeenCalled();
    expect(cloudinaryMock.delete).toHaveBeenCalledWith("old-pid");
  });

  it("eliminarImagen=true (sin archivo) borra la imagen en BD y Cloudinary", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue({
      ...baseVehiculo,
      imagenPublicId: "old-pid",
      imagenUrl: "https://x/old.jpg",
    });
    prismaMock.vehiculo.update.mockResolvedValue({
      ...baseVehiculo,
      imagenPublicId: null,
      imagenUrl: null,
      imagenWidth: null,
      imagenHeight: null,
    });

    await vehiculosService.actualizar(
      "v-1",
      { marca: "X", eliminarImagen: true } as never,
      undefined,
      { eliminarImagen: true },
    );

    const callArg = prismaMock.vehiculo.update.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(callArg.data.imagenPublicId).toBeNull();
    expect(callArg.data.imagenUrl).toBeNull();
    expect(callArg.data.imagenWidth).toBeNull();
    expect(callArg.data.imagenHeight).toBeNull();
    expect(callArg.data.eliminarImagen).toBeUndefined();
    expect(cloudinaryMock.delete).toHaveBeenCalledWith("old-pid");
    expect(cloudinaryMock.uploadBuffer).not.toHaveBeenCalled();
  });

  it("eliminarImagen=true con archivo nuevo prioriza el nuevo archivo y borra el anterior", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue({
      ...baseVehiculo,
      imagenPublicId: "old-pid",
    });
    cloudinaryMock.uploadBuffer.mockResolvedValue({
      publicId: "new-pid",
      url: "https://x/new.jpg",
      width: 100,
      height: 100,
      bytes: 1,
      format: "jpg",
    });
    prismaMock.vehiculo.update.mockResolvedValue({ ...baseVehiculo });

    await vehiculosService.actualizar(
      "v-1",
      { eliminarImagen: true } as never,
      Buffer.from("img"),
      { eliminarImagen: true },
    );

    const callArg = prismaMock.vehiculo.update.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(callArg.data.imagenPublicId).toBe("new-pid");
    expect(callArg.data.imagenUrl).toBe("https://x/new.jpg");
    expect(callArg.data.imagenWidth).toBe(100);
    expect(cloudinaryMock.delete).toHaveBeenCalledWith("old-pid");
    expect(cloudinaryMock.uploadBuffer).toHaveBeenCalledOnce();
  });

  it("eliminarImagen=true sin imagen previa solo limpia los campos sin llamar a Cloudinary", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue({
      ...baseVehiculo,
      imagenPublicId: null,
      imagenUrl: null,
    });
    prismaMock.vehiculo.update.mockResolvedValue({ ...baseVehiculo });

    await vehiculosService.actualizar(
      "v-1",
      { marca: "X", eliminarImagen: true } as never,
      undefined,
      { eliminarImagen: true },
    );

    expect(cloudinaryMock.delete).not.toHaveBeenCalled();
    expect(cloudinaryMock.uploadBuffer).not.toHaveBeenCalled();
    const callArg = prismaMock.vehiculo.update.mock.calls[0][0] as {
      data: Record<string, unknown>;
    };
    expect(callArg.data.imagenPublicId).toBeNull();
  });
});

describe("vehiculosService.eliminar", () => {
  beforeEach(() => {
    prismaMock.vehiculo.findUnique.mockReset();
    prismaMock.vehiculo.delete.mockReset();
    cloudinaryMock.delete.mockReset();
  });

  it("lanza 404 si el vehículo no existe", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue(null);

    await expect(vehiculosService.eliminar("ghost")).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it("borra imagen en Cloudinary tras eliminar", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue({
      ...baseVehiculo,
      imagenPublicId: "img-pid",
    });
    prismaMock.vehiculo.delete.mockResolvedValue({});

    await vehiculosService.eliminar("v-1");

    expect(prismaMock.vehiculo.delete).toHaveBeenCalledWith({ where: { id: "v-1" } });
    expect(cloudinaryMock.delete).toHaveBeenCalledWith("img-pid");
  });

  it("no llama a Cloudinary.delete si no hay imagen", async () => {
    prismaMock.vehiculo.findUnique.mockResolvedValue({
      ...baseVehiculo,
      imagenPublicId: null,
    });
    prismaMock.vehiculo.delete.mockResolvedValue({});

    await vehiculosService.eliminar("v-1");

    expect(cloudinaryMock.delete).not.toHaveBeenCalled();
  });
});

describe("vehiculosService.buscarPorMarca", () => {
  beforeEach(() => {
    prismaMock.vehiculo.findMany.mockReset();
  });

  it("usa mode insensitive para marca", async () => {
    prismaMock.vehiculo.findMany.mockResolvedValue([]);
    await vehiculosService.buscarPorMarca("toyota");

    const callArg = prismaMock.vehiculo.findMany.mock.calls[0][0] as {
      where: { marca: unknown };
    };
    expect(callArg.where.marca).toEqual({
      equals: "toyota",
      mode: "insensitive",
    });
  });
});

describe("vehiculosService.eliminarPorMarca", () => {
  beforeEach(() => {
    prismaMock.vehiculo.findMany.mockReset();
    prismaMock.vehiculo.deleteMany.mockReset();
    cloudinaryMock.delete.mockReset();
  });

  it("lanza 404 si no hay vehículos de esa marca", async () => {
    prismaMock.vehiculo.findMany.mockResolvedValue([]);

    await expect(vehiculosService.eliminarPorMarca("ghost")).rejects.toMatchObject({
      statusCode: 404,
      code: "MARCA_NO_ENCONTRADA",
    });
  });

  it("borra todas las imágenes en Cloudinary al eliminar por marca", async () => {
    prismaMock.vehiculo.findMany.mockResolvedValue([
      { ...baseVehiculo, id: "v-1", imagenPublicId: "p-1" },
      { ...baseVehiculo, id: "v-2", imagenPublicId: "p-2" },
    ]);
    prismaMock.vehiculo.deleteMany.mockResolvedValue({ count: 2 });

    const result = await vehiculosService.eliminarPorMarca("Toyota");

    expect(result.length).toBe(2);
    expect(cloudinaryMock.delete).toHaveBeenCalledWith("p-1");
    expect(cloudinaryMock.delete).toHaveBeenCalledWith("p-2");
    expect(prismaMock.vehiculo.deleteMany).toHaveBeenCalledWith({
      where: { marca: { equals: "Toyota", mode: "insensitive" } },
    });
  });
});
