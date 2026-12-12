import type { AksesBacaResult, DocumentTypeHint } from "../types/aksesbaca";

export interface PreparedDocumentImage {
  dataUrl: string;
  mimeType: string;
  label: string;
  sizeBytes: number;
}

const VALID_UPLOAD_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function cleanStepPrefix(text: string): string {
  return text.replace(/^(?:\d+[.)]\s*|[-*•]\s*)+/, "").replace(/^[\d.\-*\s]+/, "").trim();
}

export function validateAndPrepareImage(file: File): Promise<PreparedDocumentImage> {
  return new Promise((resolve, reject) => {
    const fileType = (file.type || "").toLowerCase();
    if (fileType && !VALID_UPLOAD_TYPES.has(fileType)) {
      reject(
        new Error("Format file tidak didukung. Gunakan foto berformat JPG, PNG, atau WebP.")
      );
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      reject(
        new Error("Ukuran foto melebihi 10 MB. Pilih foto dengan ukuran yang lebih kecil.")
      );
      return;
    }

    const reader = new FileReader();
    reader.onerror = () =>
      reject(new Error("Gagal membaca file gambar dari perangkat Anda."));
    reader.onload = () => {
      const resultUrl = reader.result;
      if (typeof resultUrl !== "string") {
        reject(new Error("Data gambar tidak valid."));
        return;
      }

      const img = new Image();
      img.onerror = () =>
        reject(new Error("File tidak dapat dibuka sebagai gambar."));
      img.onload = () => {
        const maxSide = 1600;
        let width = img.naturalWidth;
        let height = img.naturalHeight;

        if (width <= maxSide && height <= maxSide && file.size < 2_500_000) {
          resolve({
            dataUrl: resultUrl,
            mimeType: fileType || "image/jpeg",
            label: file.name || "Foto Dokumen",
            sizeBytes: file.size,
          });
          return;
        }

        if (width > height && width > maxSide) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else if (height >= width && height > maxSide) {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({
            dataUrl: resultUrl,
            mimeType: fileType || "image/jpeg",
            label: file.name || "Foto Dokumen",
            sizeBytes: file.size,
          });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        resolve({
          dataUrl: canvas.toDataURL("image/jpeg", 0.9),
          mimeType: "image/jpeg",
          label: file.name || "Foto Dokumen",
          sizeBytes: file.size,
        });
      };
      img.src = resultUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function analyzeDocumentImage(
  image: PreparedDocumentImage,
  documentTypeHint: DocumentTypeHint = "auto"
): Promise<AksesBacaResult> {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      imageBase64: image.dataUrl,
      mimeType: image.mimeType,
      documentTypeHint,
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : "Terjadi kendala saat menganalisis dokumen."
    );
  }

  const parsed = data as AksesBacaResult;
  return {
    ...parsed,
    aturan_pakai_atau_tindakan: Array.isArray(parsed.aturan_pakai_atau_tindakan)
      ? parsed.aturan_pakai_atau_tindakan.map(cleanStepPrefix).filter(Boolean)
      : [],
    active_ingredients: Array.isArray(parsed.active_ingredients)
      ? parsed.active_ingredients.map((s) => String(s).trim()).filter(Boolean)
      : [],
    quick_questions: Array.isArray(parsed.quick_questions)
      ? parsed.quick_questions.map((s) => String(s).trim()).filter(Boolean).slice(0, 3)
      : [],
  };
}
