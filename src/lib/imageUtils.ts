export interface ProcessedChartImage {
  dataUrl: string;
  thumbnailUrl: string;
  mimeType: string;
  sizeKb: number;
  fileName: string;
}

/**
 * Resizes and encodes an uploaded/pasted chart screenshot cleanly for Vision API
 * and generates a compact thumbnail safe for localStorage history.
 */
export async function processChartImageFile(
  file: File
): Promise<ProcessedChartImage> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Tệp được chọn không phải là hình ảnh hợp lệ.");
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const mainDataUrl = renderResized(img, 1440, 0.88, "image/jpeg");
  const thumbnailUrl = renderResized(img, 360, 0.72, "image/jpeg");

  const sizeKb = Math.round((mainDataUrl.length * 3) / 4 / 1024);

  return {
    dataUrl: mainDataUrl,
    thumbnailUrl,
    mimeType: "image/jpeg",
    sizeKb,
    fileName: file.name || `chart-${Date.now()}.jpg`,
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Không thể đọc tệp hình ảnh."));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Không thể giải mã hình ảnh."));
    img.src = src;
  });
}

function renderResized(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number,
  mimeType: string
): string {
  const scale = img.width > maxWidth ? maxWidth / img.width : 1;
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) return img.src;

  ctx.fillStyle = "#090C10";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  return canvas.toDataURL(mimeType, quality);
}
