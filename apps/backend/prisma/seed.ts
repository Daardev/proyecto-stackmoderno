/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: data/vehiculos.seed.js (mismos 6 vehículos de
 *              ejemplo). El proyecto original lo invocaba con
 *              `npm start -- --seed` o `--reset` desde `app.js`.
 *
 * Cambios clave:
 *   - Ya no manipula `fs/promises` (legacy leía/escribía JSON).
 *   - Usa Prisma para insertar, lo que respeta FK / @unique / enums.
 *   - Ahora también crea el **usuario administrador** (no existía
 *     en legacy).
 *   - Usa el helper `authService.crearUsuarioAdmin()` para garantizar
 *     que la contraseña se guarda hasheada con bcrypt.
 *
 * Variables de entorno:
 *   ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NOMBRE (opcionales,
 *   con valores por defecto).
 *
 * Uso:
 *   npm run db:seed
 * ============================================================
 */

import { prisma } from "../src/config/database.js";
import { authService } from "../src/services/auth.service.js";
import bcrypt from "bcryptjs";

interface SeedVehiculo {
  patente: string;
  marca: string;
  modelo: string;
  anio: number;
  precio: number;
  kilometraje: number;
  transmision: "Manual" | "Automatica";
  combustible: "Bencina" | "Diesel" | "Hibrido" | "Electrico";
  estado: "Disponible" | "Reservado" | "Vendido";
}

const vehiculosSeed: SeedVehiculo[] = [
  { patente: "LKPB32", marca: "Toyota", modelo: "Corolla", anio: 2019, precio: 12990000, kilometraje: 68000, transmision: "Automatica", combustible: "Bencina", estado: "Disponible" },
  { patente: "JHXR45", marca: "Mazda", modelo: "CX-5", anio: 2021, precio: 18990000, kilometraje: 41000, transmision: "Automatica", combustible: "Bencina", estado: "Disponible" },
  { patente: "BCDF12", marca: "Nissan", modelo: "Versa", anio: 2020, precio: 9990000, kilometraje: 55000, transmision: "Manual", combustible: "Bencina", estado: "Disponible" },
  { patente: "PRTS88", marca: "Hyundai", modelo: "Tucson", anio: 2022, precio: 21500000, kilometraje: 22000, transmision: "Automatica", combustible: "Diesel", estado: "Disponible" },
  { patente: "MNQR21", marca: "Kia", modelo: "Sportage", anio: 2018, precio: 13500000, kilometraje: 92000, transmision: "Automatica", combustible: "Bencina", estado: "Reservado" },
  { patente: "XYZW77", marca: "Chevrolet", modelo: "Onix", anio: 2023, precio: 11990000, kilometraje: 12000, transmision: "Manual", combustible: "Bencina", estado: "Disponible" },
];

async function main() {
  console.log("⏳ Iniciando seed...");

  // 1) Usuario admin
  const adminEmail = process.env.ADMIN_EMAIL ?? "admin@rut66.cl";
  const adminPassword = process.env.ADMIN_PASSWORD ?? "admin123";
  const adminNombre = process.env.ADMIN_NOMBRE ?? "Administrador Ruta 66";

  const adminExistente = await prisma.usuario.findUnique({
    where: { email: adminEmail.toLowerCase() },
  });

  if (!adminExistente) {
    await authService.crearUsuarioAdmin(adminEmail, adminPassword, adminNombre);
    console.log(`✅ Usuario admin creado: ${adminEmail}`);
    console.log(`   Contraseña inicial: ${adminPassword}  ⚠️ Cámbiala en producción`);
  } else {
    console.log(`ℹ️  Usuario admin ya existe: ${adminEmail}`);
  }

  // 2) Vehículos (solo si la tabla está vacía)
  const total = await prisma.vehiculo.count();
  if (total > 0) {
    console.log(`ℹ️  Ya hay ${total} vehículos, no se insertó el seed`);
    return;
  }

  await prisma.vehiculo.createMany({ data: vehiculosSeed });
  console.log(`✅ Seed insertado: ${vehiculosSeed.length} vehículos`);
}

main()
  .catch((error) => {
    console.error("❌ Error durante el seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
