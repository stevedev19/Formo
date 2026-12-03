/** Longest side sent for scanning: enough to recognise food. */
const MAX_SIDE = 1024;

export interface Photo {
  blob: Blob;
  url: string;
  aspect: number;
}

/** Redraws a video frame or picture as a small JPEG. Redrawing also drops metadata such as location. */
export async function toPhoto(source: CanvasImageSource, width: number, height: number): Promise<Photo> {
  if (!width || !height) throw new Error("empty picture");
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("no canvas");
  context.drawImage(source, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82));
  if (!blob) throw new Error("no picture");
  return { blob, url: URL.createObjectURL(blob), aspect: canvas.width / canvas.height };
}

export async function fileToPhoto(file: File): Promise<Photo> {
  const bitmap = await createImageBitmap(file);
  try {
    return await toPhoto(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}
