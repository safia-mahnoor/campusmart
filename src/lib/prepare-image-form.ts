// Loaded only when a vendor submits pictures, keeping public pages small.
const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
const MAX_OUTPUT = 500 * 1024;
export async function prepareImageForm(form: FormData): Promise<void> {
  const files = form
    .getAll("images")
    .filter((v): v is File => v instanceof File && v.size > 0);
  if (files.length > 5) throw new Error("Choose at most five images.");
  const prepared: File[] = [];
  for (const file of files) {
    if (!allowedTypes.includes(file.type) || file.size > 5 * 1024 * 1024)
      throw new Error("Use JPG, PNG or WebP images, each up to 5 MB.");
    const bitmap = await createImageBitmap(file).catch(() => {
      throw new Error("One of the pictures could not be opened.");
    });
    try {
      if (bitmap.width * bitmap.height > 25_000_000)
        throw new Error("Choose pictures below 25 megapixels.");
      const scale = Math.min(1, 1280 / bitmap.width, 1280 / bitmap.height);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Your browser cannot prepare pictures.");
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      let output: Blob | null = null;
      for (const quality of [0.82, 0.65, 0.45, 0.3]) {
        output = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, "image/webp", quality),
        );
        if (output && output.size <= MAX_OUTPUT) break;
      }
      if (!output || output.size > MAX_OUTPUT)
        throw new Error(
          "This picture is too detailed to upload. Choose a smaller version.",
        );
      prepared.push(
        new File(
          [output],
          `photo-${prepared.length + 1}.${output.type === "image/webp" ? "webp" : "png"}`,
          { type: output.type },
        ),
      );
    } finally {
      bitmap.close();
    }
  }
  // At most 2.5 MB of image data leaves room below the free host's request limit.
  form.delete("images");
  for (const image of prepared) form.append("images", image);
}
