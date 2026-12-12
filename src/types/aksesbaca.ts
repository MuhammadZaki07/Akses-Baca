export type KategoriDokumen =
  | "Obat & Kesehatan"
  | "Surat & Dokumen"
  | "Buku Panduan"
  | "Lainnya"
  | string;

export type DocumentTypeHint =
  | "auto"
  | "Obat & Kesehatan"
  | "Surat & Dokumen"
  | "Buku Panduan"
  | "Lainnya";

export type UserRole = "lansia" | "pendamping";

export type TextScale = "normal" | "besar" | "ekstra";

export type TimeSlot = "pagi" | "siang" | "malam";

export type DoseStatus = "belum" | "sudah" | "terlewat";

export type SafetyStatus = "emerald" | "amber" | "red" | "insufficient";

export interface AksesBacaResult {
  is_valid: boolean;
  error_message: string;
  kategori: KategoriDokumen;
  judul_utama: string;
  ocr_raw_text: string;
  kegunaan_atau_inti: string;
  aturan_pakai_atau_tindakan: string[];
  peringatan_penting: string;
  teks_untuk_dibacakan: string;
  active_ingredients: string[];
  verified_source: string;
  safety_notes: string;
  quick_questions: string[];
}

export interface SafetyCheckReport {
  status: SafetyStatus;
  medicationName: string;
  activeIngredients: string[];
  duplicatedWith: Array<{
    medicationId: string;
    medicationName: string;
    matchedIngredient: string;
  }>;
  summaryTitle: string;
  reason: string;
  nextStep: string;
  sourceLabel: string;
}

export interface ActiveMedication {
  id: string;
  name: string;
  activeIngredients: string[];
  dosage: string;
  scheduleSlots: TimeSlot[];
  specialNote: string;
  sourceName: string;
  confirmedByCaregiver: boolean;
  photoDataUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DailyDoseRecord {
  id: string;
  medicationId: string;
  dateKey: string; // YYYY-MM-DD
  slot: TimeSlot;
  status: DoseStatus;
  takenAt?: string;
}

export interface SavedGuideItem {
  id: string;
  kategori: KategoriDokumen;
  judul_utama: string;
  kegunaan_atau_inti: string;
  aturan_pakai_atau_tindakan: string[];
  peringatan_penting: string;
  teks_untuk_dibacakan: string;
  catatan_pendamping: string;
  active_ingredients: string[];
  verified_source: string;
  updatedAt: string;
}

export interface ScanHistoryItem {
  id: string;
  scannedAt: string;
  scannedByRole: UserRole;
  sourceLabel: string;
  imageDataUrl?: string;
  result: AksesBacaResult;
  safetyReport?: SafetyCheckReport;
}

export interface FamilyContactConfig {
  name: string;
  relationship: string;
  phone: string;
  whatsapp: string;
  allergies: string[];
}

export interface AksesBacaStoreState {
  version: number;
  role: UserRole;
  textScale: TextScale;
  ttsVolume: number;
  activeMedications: ActiveMedication[];
  doseLogs: DailyDoseRecord[];
  savedGuides: SavedGuideItem[];
  scanHistory: ScanHistoryItem[];
  familyContact: FamilyContactConfig;
}
