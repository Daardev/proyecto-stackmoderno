/**
 * ============================================================
 * 🆕 MIGRACIÓN DESDE PROYECTO LEGACY (CommonJS + HBS + JSON)
 * ============================================================
 * Origen legacy: combinación de dos archivos:
 *              - `middlewares/upload.middleware.js` (la parte de
 *                configuración de Multer + storage en disco)
 *              - `utils/imagenes.js` (la función `eliminarImagen()`)
 *
 * Cambios clave:
 *   - Las imágenes ahora suben a Cloudinary (CDN), no a `uploads/`
 *   - Multer pasó de disk storage a **memoryStorage**: el buffer
 *     se envía directo a Cloudinary con `cloudinary.uploader.upload_stream()`
 *   - Transformaciones automáticas al subir: ancho máximo 1600px,
 *     compresión `quality: auto`, formato `fetch_format: auto` (WebP).
 *   - La eliminación remota se centraliza aquí (antes vivía en
 *     `utils/imagenes.js:eliminarImagen()`).
 *
 * Conceptos legacy conservados:
 *   - Sigue habiendo un único "uploader" — los servicios no saben
 *     del detalle del storage (mismo contrato que legacy).
 * ============================================================
 */

import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";
import streamifier from "streamifier";

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true,
});

export interface UploadResult {
  publicId: string;
  url: string;
  width: number;
  height: number;
  bytes: number;
  format: string;
}

export const cloudinaryUploader = {
  /**
   * Sube un buffer de imagen (multipart/form-data) a Cloudinary.
   */
  async uploadBuffer(
    buffer: Buffer,
    folder: string = env.cloudinary.folder,
  ): Promise<UploadResult> {
    return new Promise((resolve, reject) => {
      const uploadStream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: "image",
          transformation: [
            { width: 1600, height: 1200, crop: "limit" },
            { quality: "auto", fetch_format: "auto" },
          ],
        },
        (error, result) => {
          if (error || !result) {
            return reject(error ?? new Error("Cloudinary upload failed"));
          }
          resolve({
            publicId: result.public_id,
            url: result.secure_url,
            width: result.width,
            height: result.height,
            bytes: result.bytes,
            format: result.format,
          });
        },
      );

      streamifier.createReadStream(buffer).pipe(uploadStream);
    });
  },

  /**
   * Elimina una imagen por su public_id.
   */
  async delete(publicId: string): Promise<void> {
    if (!publicId) return;
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.error(`No se pudo eliminar la imagen ${publicId}:`, error);
    }
  },
};
