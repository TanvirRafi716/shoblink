/**
 * Resize and compress an uploaded image file in the browser into a compact
 * WebP/JPEG, then upload it to Cloudflare R2 (via /api/upload) when configured.
 * Falls back cleanly to the compressed data URL if R2 is not configured yet.
 */
function compressToDataUrl(
  file: File,
  maxDim = 400,
  quality = 0.82,
): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select an image file"));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        // Prefer WebP if supported (smaller size), fallback to JPEG
        let out = canvas.toDataURL("image/webp", quality);
        if (!out.startsWith("data:image/webp")) {
          out = canvas.toDataURL("image/jpeg", quality);
        }
        // If still too large (> 260 KB base64), re-compress at lower quality
        if (out.length > 340_000) {
          out = canvas.toDataURL("image/jpeg", 0.65);
        }
        resolve(out);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export async function compressImageFile(
  file: File,
  maxDim = 400,
  quality = 0.82,
): Promise<string> {
  const dataUrl = await compressToDataUrl(file, maxDim, quality);
  try {
    const res = await fetch("/api/upload", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ dataUrl }),
    });
    if (res.ok) {
      const payload = (await res.json()) as { configured?: boolean; url?: string };
      if (payload.configured && payload.url) {
        return payload.url;
      }
    }
  } catch {
    // Graceful fallback to compressed data URL
  }
  return dataUrl;
}
