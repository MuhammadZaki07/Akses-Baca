import type { AksesBacaResult } from "../types/aksesbaca";

export async function askAboutDocument(
  question: string,
  documentContext: AksesBacaResult
): Promise<string> {
  const cleanQuestion = question.trim();
  if (!cleanQuestion) {
    throw new Error("Silakan tuliskan pertanyaan terlebih dahulu.");
  }

  const response = await fetch("/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      question: cleanQuestion,
      documentContext: {
        kategori: documentContext.kategori,
        judul_utama: documentContext.judul_utama,
        ocr_raw_text: documentContext.ocr_raw_text,
        kegunaan_atau_inti: documentContext.kegunaan_atau_inti,
        aturan_pakai_atau_tindakan: documentContext.aturan_pakai_atau_tindakan,
        peringatan_penting: documentContext.peringatan_penting,
        active_ingredients: documentContext.active_ingredients,
        verified_source: documentContext.verified_source,
      },
    }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : "Maaf, asisten belum dapat menjawab pertanyaan saat ini."
    );
  }

  if (typeof data?.answer !== "string" || !data.answer.trim()) {
    throw new Error("Jawaban belum diterima dari layanan AI.");
  }

  return data.answer.trim();
}
