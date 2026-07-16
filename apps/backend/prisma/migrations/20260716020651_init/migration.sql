-- CreateEnum
CREATE TYPE "EstadoVehiculo" AS ENUM ('Disponible', 'Reservado', 'Vendido');

-- CreateEnum
CREATE TYPE "Transmision" AS ENUM ('Manual', 'Automatica');

-- CreateEnum
CREATE TYPE "Combustible" AS ENUM ('Bencina', 'Diesel', 'Hibrido', 'Electrico');

-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('Admin', 'Editor');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL DEFAULT 'Admin',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vehiculos" (
    "id" TEXT NOT NULL,
    "patente" TEXT NOT NULL,
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "anio" INTEGER NOT NULL,
    "precio" INTEGER NOT NULL,
    "kilometraje" INTEGER NOT NULL,
    "transmision" "Transmision" NOT NULL,
    "combustible" "Combustible" NOT NULL,
    "estado" "EstadoVehiculo" NOT NULL DEFAULT 'Disponible',
    "imagen_public_id" TEXT,
    "imagen_url" TEXT,
    "imagen_width" INTEGER,
    "imagen_height" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vehiculos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "vehiculos_patente_key" ON "vehiculos"("patente");

-- CreateIndex
CREATE INDEX "vehiculos_marca_idx" ON "vehiculos"("marca");

-- CreateIndex
CREATE INDEX "vehiculos_estado_idx" ON "vehiculos"("estado");

-- CreateIndex
CREATE INDEX "vehiculos_precio_idx" ON "vehiculos"("precio");

-- CreateIndex
CREATE INDEX "vehiculos_anio_idx" ON "vehiculos"("anio");
