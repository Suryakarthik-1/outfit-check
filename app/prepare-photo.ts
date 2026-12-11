export async function preparePhoto(file: File, crop: number) {
  const bitmap = await createImageBitmap(file);
  try {
    const top = Math.floor(bitmap.height * crop / 100);
    const height = bitmap.height - top;
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Photo preparation is unavailable.");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(bitmap, 0, top, bitmap.width, height, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    bitmap.close();
  }
}
