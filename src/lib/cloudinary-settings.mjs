/** Read server-side credentials without ever returning them to the browser.
 * @param {Record<string, string | undefined>} env
 */
export function getCloudinarySettings(env = process.env) {
  let cloud_name = env.CLOUDINARY_CLOUD_NAME;
  let api_key = env.CLOUDINARY_API_KEY;
  let api_secret = env.CLOUDINARY_API_SECRET;
  if (env.CLOUDINARY_URL) {
    try {
      const url = new URL(env.CLOUDINARY_URL);
      if (url.protocol !== "cloudinary:") throw new Error();
      cloud_name = url.hostname;
      api_key = decodeURIComponent(url.username);
      api_secret = decodeURIComponent(url.password);
    } catch {
      throw new Error(
        "CLOUDINARY_URL is invalid. Copy the full credential URL into your private configuration.",
      );
    }
  }
  if (!cloud_name && !api_key && !api_secret) return null;
  if (
    !cloud_name ||
    !api_key ||
    !api_secret ||
    !/^[a-zA-Z0-9_-]+$/.test(cloud_name)
  )
    throw new Error(
      "Set all three Cloudinary credentials, or set CLOUDINARY_URL.",
    );
  return { cloud_name, api_key, api_secret };
}

/** @param {string} value @param {string} cloudName */
export function isCloudinaryImageUrl(value, cloudName) {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      url.hostname === "res.cloudinary.com" &&
      url.port === "" &&
      !url.username &&
      !url.password &&
      url.pathname.startsWith(`/${cloudName}/image/upload/`) &&
      !url.search &&
      !url.hash
    );
  } catch {
    return false;
  }
}
