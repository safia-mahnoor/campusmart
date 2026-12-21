// Server/CLI module only: the browser never receives these credentials.
import { v2 as cloudinary } from "cloudinary";
import {
  getCloudinarySettings,
  isCloudinaryImageUrl,
} from "./cloudinary-settings.mjs";

function client() {
  const settings = getCloudinarySettings();
  if (!settings)
    throw new Error("Cloudinary credentials have not been configured.");
  cloudinary.config({ ...settings, secure: true });
  return settings;
}

/** @param {Buffer} buffer @param {string} publicId @returns {Promise<{url:string,publicId:string}>} */
export async function uploadCloudImage(buffer, publicId) {
  if (!/^campusmart\/(?:products|migrated)\/[a-z0-9-]+$/.test(publicId))
    throw new Error("Invalid CampusMart image identifier.");
  const settings = client();
  const result = await new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        public_id: publicId,
        resource_type: "image",
        format: "webp",
        overwrite: false,
        unique_filename: false,
        timeout: 60000,
      },
      (error, uploaded) =>
        error
          ? reject(
              new Error(
                "Cloudinary upload failed. Check credentials, connection and account limits.",
              ),
            )
          : resolve(uploaded),
    );
    stream.end(buffer);
  });
  if (!result || !isCloudinaryImageUrl(result.secure_url, settings.cloud_name))
    throw new Error("Cloudinary did not return a valid HTTPS image URL.");
  return { url: result.secure_url, publicId };
}

/** Used only to clean up new, uncommitted uploads. @param {string} publicId */
export async function removeCloudImage(publicId) {
  if (!/^campusmart\/products\/[a-z0-9-]+$/.test(publicId))
    throw new Error("Invalid CampusMart cleanup identifier.");
  client();
  await cloudinary.uploader.destroy(publicId, {
    resource_type: "image",
    invalidate: true,
  });
}
