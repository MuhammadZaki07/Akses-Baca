import type {
  ActiveMedication,
  AksesBacaResult,
  SafetyCheckReport,
} from "../types/aksesbaca";

const INGREDIENT_ALIASES: Record<string, string> = {
  acetaminophen: "paracetamol",
  parasetamol: "paracetamol",
  paracetamol: "paracetamol",
  "amlodipine besylate": "amlodipine",
  "amlodipine besilat": "amlodipine",
  amlodipin: "amlodipine",
  amlodipine: "amlodipine",
  "asam asetilsalisilat": "aspirin",
  acetylsalicylic: "aspirin",
  aspirin: "aspirin",
  amoxicillin: "amoxicillin",
  amoksisilin: "amoxicillin",
  "amoxicillin trihydrate": "amoxicillin",
  ibuprofen: "ibuprofen",
  metformin: "metformin",
  "metformin hcl": "metformin",
  simvastatin: "simvastatin",
  omeprazole: "omeprazole",
  loratadine: "loratadine",
  cetirizine: "cetirizine",
};

export function normalizeIngredientName(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/\b\d+\s*(mg|mcg|g|ml)\b/gi, "")
    .replace(/[^\w\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (INGREDIENT_ALIASES[cleaned]) {
    return INGREDIENT_ALIASES[cleaned];
  }

  for (const [alias, canonical] of Object.entries(INGREDIENT_ALIASES)) {
    if (cleaned.includes(alias)) {
      return canonical;
    }
  }

  return cleaned;
}

export function evaluateMedicationSafety(
  scan: AksesBacaResult,
  activeMedications: ActiveMedication[]
): SafetyCheckReport | null {
  if (!scan.is_valid || scan.kategori !== "Obat & Kesehatan") {
    return null;
  }

  const ingredients = Array.isArray(scan.active_ingredients)
    ? scan.active_ingredients.map((s) => s.trim()).filter(Boolean)
    : [];

  const sourceLabel =
    scan.verified_source?.trim() || "Kemasan obat / etiket resep yang dipindai";

  if (ingredients.length === 0) {
    return {
      status: "insufficient",
      medicationName: scan.judul_utama,
      activeIngredients: [],
      duplicatedWith: [],
      summaryTitle: "Informasi Belum Cukup",
      reason:
        "Kandungan zat aktif obat tidak terbaca secara jelas pada foto kemasan sehingga pemeriksaan duplikasi kandungan belum dapat dipastikan.",
      nextStep:
        "Foto ulang bagian komposisi/zat aktif pada kemasan atau tunjukkan langsung kemasan obat ke apoteker atau dokter sebelum dikonsumsi bersamaan.",
      sourceLabel,
    };
  }

  const normalizedScanned = ingredients.map((ing) => ({
    raw: ing,
    norm: normalizeIngredientName(ing),
  }));

  const duplicatedWith: SafetyCheckReport["duplicatedWith"] = [];

  for (const med of activeMedications) {
    for (const medIng of med.activeIngredients) {
      const medNorm = normalizeIngredientName(medIng);
      const match = normalizedScanned.find(
        (s) => s.norm && medNorm && (s.norm === medNorm || s.norm.includes(medNorm) || medNorm.includes(s.norm))
      );
      if (match) {
        duplicatedWith.push({
          medicationId: med.id,
          medicationName: med.name,
          matchedIngredient: match.raw,
        });
      }
    }
  }

  const combinedText = `${scan.ocr_raw_text} ${scan.peringatan_penting} ${scan.safety_notes}`.toUpperCase();
  const hasHighRiskMarker =
    combinedText.includes("SYOK") ||
    combinedText.includes("KONTRAINDIKASI") ||
    combinedText.includes("HENTIKAN SEGERA") ||
    combinedText.includes("REAKSI ALERGI BERAT");

  if (duplicatedWith.length > 0 && hasHighRiskMarker) {
    const names = duplicatedWith.map((d) => `${d.medicationName} (${d.matchedIngredient})`).join(", ");
    return {
      status: "red",
      medicationName: scan.judul_utama,
      activeIngredients: ingredients,
      duplicatedWith,
      summaryTitle: "Perhatian Keselamatan Tinggi — Potensi Duplikasi & Peringatan Khusus",
      reason: `Ditemukan potensi duplikasi zat aktif dengan obat aktif Anda: ${names}. Kemasan juga mencantumkan peringatan kontraindikasi/risiko penting yang perlu perhatian tenaga kesehatan.`,
      nextStep:
        "Jangan menggabungkan kedua obat sebelum memastikan dengan dokter atau apoteker agar terhindar dari kelebihan dosis.",
      sourceLabel,
    };
  }

  if (duplicatedWith.length > 0) {
    const names = duplicatedWith.map((d) => `${d.medicationName} (${d.matchedIngredient})`).join(", ");
    return {
      status: "amber",
      medicationName: scan.judul_utama,
      activeIngredients: ingredients,
      duplicatedWith,
      summaryTitle: "Ditemukan Potensi Duplikasi Kandungan Aktif",
      reason: `Zat aktif pada obat ini terdeteksi sama dengan obat yang sudah tersimpan di daftar Anda: ${names}. Mengonsumsi dua obat dengan zat aktif sama dapat meningkatkan risiko dosis ganda.`,
      nextStep:
        "Periksa kembali bersama keluarga, apoteker, atau dokter apakah obat ini pengganti obat lama atau memang harus diminum terpisah.",
      sourceLabel,
    };
  }

  if (combinedText.includes("OBAT KERAS") || combinedText.includes("RESEP DOKTER")) {
    return {
      status: "amber",
      medicationName: scan.judul_utama,
      activeIngredients: ingredients,
      duplicatedWith: [],
      summaryTitle: "Obat Memerlukan Pengawasan Resep Dokter",
      reason:
        "Tidak ditemukan duplikasi zat aktif dengan daftar obat aktif Anda, namun kemasan mencantumkan penanda obat keras / harus dengan resep dokter.",
      nextStep:
        "Pastikan konsumsi mengikuti aturan resep dokter dan simpan di daftar jadwal hanya setelah dikonfirmasi.",
      sourceLabel,
    };
  }

  return {
    status: "emerald",
    medicationName: scan.judul_utama,
    activeIngredients: ingredients,
    duplicatedWith: [],
    summaryTitle: "Tidak Ditemukan Duplikasi Zat Aktif Berdasarkan Data Tersedia",
    reason:
      "Kandungan zat aktif pada foto tidak tercatat sama dengan obat aktif yang tersimpan di AksesBaca saat ini.",
    nextStep:
      "Tetap patuhi aturan pakai pada kemasan dan konsultasikan dengan dokter atau apoteker apabila ragu.",
    sourceLabel,
  };
}
