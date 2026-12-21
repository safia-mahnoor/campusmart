import "server-only";
import sharp from "sharp";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { AppError } from "./types";
import { getCloudinarySettings } from "./cloudinary-settings.mjs";
import { uploadCloudImage, removeCloudImage } from "./cloudinary-upload.mjs";
export type SavedImage = { url: string; file?: string; publicId?: string };
export async function cleanupImages(images: SavedImage[]) {
  await Promise.allSettled(
    images.map((image) =>
      image.publicId
        ? removeCloudImage(image.publicId)
        : image.file
          ? unlink(image.file)
          : Promise.resolve(),
    ),
  );
}
export const uploadDir = () =>
  path.resolve(process.env.UPLOAD_DIR ?? "./data/uploads");
export async function saveImages(files: File[]) {
  if (files.length > 5)
    throw new AppError(400, "INVALID_IMAGES", "Upload at most five images.");
  const settings = getCloudinarySettings();
  const mode = process.env.IMAGE_STORAGE ?? (settings ? "cloudinary" : "local");
  if (
    !["local", "cloudinary"].includes(mode) ||
    (mode === "cloudinary" && !settings) ||
    (process.env.VERCEL === "1" && mode !== "cloudinary")
  )
    throw new AppError(
      503,
      "UPLOAD_CONFIG",
      "Online image storage is not configured.",
    );
  const images: SavedImage[] = [];
  try {
    for (const file of files) {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 5 * 1024 * 1024
      )
        throw new AppError(
          400,
          "INVALID_IMAGES",
          "Use JPG, PNG or WebP images, each up to 5 MB.",
        );
      let output: Buffer;
      try {
        const data = Buffer.from(await file.arrayBuffer());
        const parsed = sharp(data, { limitInputPixels: 25_000_000 });
        const info = await parsed.metadata();
        if (!["jpeg", "png", "webp"].includes(info.format ?? ""))
          throw new Error();
        output = await parsed
          .rotate()
          .resize({
            width: 1280,
            height: 1280,
            fit: "inside",
            withoutEnlargement: true,
          })
          .webp({ quality: 82 })
          .toBuffer();
      } catch {
        throw new AppError(
          400,
          "INVALID_IMAGES",
          "An image is invalid or too large to decode.",
        );
      }
      if (mode === "cloudinary") {
        try {
          const image = await uploadCloudImage(
            output,
            `campusmart/products/${randomUUID()}`,
          );
          images.push({ url: image.url, publicId: image.publicId });
        } catch {
          throw new AppError(
            503,
            "UPLOAD_FAILED",
            "The picture could not be saved online. Check Cloudinary configuration and try again.",
          );
        }
        continue;
      }
      await mkdir(uploadDir(), { recursive: true });
      const name = `${randomUUID()}.webp`;
      const location = path.join(uploadDir(), name);
      await writeFile(location, output, { flag: "wx" });
      images.push({ url: `/uploads/${name}`, file: location });
    }
    return images;
  } catch (error) {
    await cleanupImages(images);
    throw error;
  }
}
