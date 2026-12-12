import type {
  AksesBacaStoreState,
  ActiveMedication,
  DailyDoseRecord,
  FamilyContactConfig,
  SavedGuideItem,
  ScanHistoryItem,
  TextScale,
  UserRole,
} from "../types/aksesbaca";

const STORE_KEY = "aksesbaca_store_v2";
const LEGACY_GUIDES_KEY = "aksesbaca_saved_guides_v1";
const LEGACY_HISTORY_KEY = "aksesbaca_scan_history_v1";
export const STORE_SYNC_EVENT = "aksesbaca-store-sync";

function getDefaultState(): AksesBacaStoreState {
  const nowIso = new Date().toISOString();
  const defaultMeds: ActiveMedication[] = [
    {
      id: "med-amlodipine-5",
      name: "Amlodipine Besylate 5 mg",
      activeIngredients: ["Amlodipine"],
      dosage: "1 tablet (5 mg) sesuai resep dokter",
      scheduleSlots: ["pagi"],
      specialNote: "Minum setelah sarapan pada jam yang sama setiap hari.",
      sourceName: "Etiket Apotek Keluarga Sehat",
      confirmedByCaregiver: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: "med-paracetamol-500",
      name: "Paracetamol 500 mg",
      activeIngredients: ["Paracetamol"],
      dosage: "1 kaplet (500 mg) bila demam atau nyeri",
      scheduleSlots: ["siang"],
      specialNote: "Dikonsumsi setelah makan jika diperlukan.",
      sourceName: "Kemasan Obat Resmi",
      confirmedByCaregiver: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];

  const defaultGuides: SavedGuideItem[] = [
    {
      id: "guide-default-amlodipine",
      kategori: "Obat & Kesehatan",
      judul_utama: "Amlodipine Besylate 5 mg (Obat Tekanan Darah)",
      kegunaan_atau_inti:
        "Obat harian untuk menjaga tekanan darah tetap stabil dan meringankan kerja jantung.",
      aturan_pakai_atau_tindakan: [
        "Minum 1 tablet setiap pagi setelah sarapan.",
        "Usahakan diminum pada jam yang sama setiap hari.",
        "Jangan menghentikan pemakaian obat tanpa berkonsultasi ke dokter.",
      ],
      peringatan_penting:
        "Bila terasa pusing saat bangun dari duduk atau tidur, berdirilah perlahan.",
      teks_untuk_dibacakan:
        "Ini adalah panduan obat Amlodipine 5 miligram untuk menjaga tekanan darah tetap stabil. Minum satu tablet setiap pagi setelah sarapan.",
      catatan_pendamping:
        "Minum 1 tablet setelah makan pagi. Gelas air hangat sudah disiapkan di meja makan.",
      active_ingredients: ["Amlodipine"],
      verified_source: "Etiket Apotek Keluarga Sehat",
      updatedAt: nowIso,
    },
  ];

  return {
    version: 2,
    role: "lansia",
    textScale: "normal",
    ttsVolume: 1,
    activeMedications: defaultMeds,
    doseLogs: [],
    savedGuides: defaultGuides,
    scanHistory: [],
    familyContact: {
      name: "",
      relationship: "",
      phone: "",
      whatsapp: "",
      allergies: [],
    },
  };
}

function isValidRole(val: unknown): val is UserRole {
  return val === "lansia" || val === "pendamping";
}

function isValidTextScale(val: unknown): val is TextScale {
  return val === "normal" || val === "besar" || val === "ekstra";
}

function validateAndSanitizeState(raw: unknown): AksesBacaStoreState {
  const fallback = getDefaultState();
  if (!raw || typeof raw !== "object") return fallback;
  const obj = raw as Partial<AksesBacaStoreState>;

  const activeMedications: ActiveMedication[] = Array.isArray(obj.activeMedications)
    ? obj.activeMedications.filter(
        (m): m is ActiveMedication =>
          Boolean(m && typeof m.id === "string" && typeof m.name === "string")
      )
    : fallback.activeMedications;

  const doseLogs: DailyDoseRecord[] = Array.isArray(obj.doseLogs)
    ? obj.doseLogs.filter(
        (d): d is DailyDoseRecord =>
          Boolean(d && typeof d.id === "string" && typeof d.medicationId === "string" && typeof d.dateKey === "string")
      )
    : [];

  const savedGuides: SavedGuideItem[] = Array.isArray(obj.savedGuides)
    ? obj.savedGuides.filter(
        (g): g is SavedGuideItem =>
          Boolean(g && typeof g.id === "string" && typeof g.judul_utama === "string")
      )
    : fallback.savedGuides;

  const scanHistory: ScanHistoryItem[] = Array.isArray(obj.scanHistory)
    ? obj.scanHistory.filter(
        (h): h is ScanHistoryItem =>
          Boolean(h && typeof h.id === "string" && h.result && typeof h.result.judul_utama === "string")
      )
    : [];

  const fc = obj.familyContact as Partial<FamilyContactConfig> | undefined;
  const familyContact: FamilyContactConfig = {
    name: typeof fc?.name === "string" ? fc.name : "",
    relationship: typeof fc?.relationship === "string" ? fc.relationship : "",
    phone: typeof fc?.phone === "string" ? fc.phone : "",
    whatsapp: typeof fc?.whatsapp === "string" ? fc.whatsapp : "",
    allergies: Array.isArray(fc?.allergies)
      ? fc.allergies.filter((a): a is string => typeof a === "string" && a.trim().length > 0)
      : [],
  };

  return {
    version: 2,
    role: isValidRole(obj.role) ? obj.role : fallback.role,
    textScale: isValidTextScale(obj.textScale) ? obj.textScale : fallback.textScale,
    ttsVolume:
      typeof obj.ttsVolume === "number" && obj.ttsVolume >= 0 && obj.ttsVolume <= 1
        ? obj.ttsVolume
        : 1,
    activeMedications,
    doseLogs,
    savedGuides,
    scanHistory,
    familyContact,
  };
}

function migrateLegacyV1(): AksesBacaStoreState | null {
  try {
    const legacyGuidesRaw = localStorage.getItem(LEGACY_GUIDES_KEY);
    const legacyHistoryRaw = localStorage.getItem(LEGACY_HISTORY_KEY);
    if (!legacyGuidesRaw && !legacyHistoryRaw) return null;

    const base = getDefaultState();
    if (legacyGuidesRaw) {
      const parsedGuides = JSON.parse(legacyGuidesRaw);
      if (Array.isArray(parsedGuides) && parsedGuides.length > 0) {
        base.savedGuides = parsedGuides.map((g) => ({
          ...g,
          active_ingredients: Array.isArray(g.active_ingredients) ? g.active_ingredients : [],
          verified_source: typeof g.verified_source === "string" ? g.verified_source : "Catatan Tersimpan",
        }));
      }
    }
    if (legacyHistoryRaw) {
      const parsedHistory = JSON.parse(legacyHistoryRaw);
      if (Array.isArray(parsedHistory)) {
        base.scanHistory = parsedHistory;
      }
    }
    return validateAndSanitizeState(base);
  } catch {
    return null;
  }
}

export function loadStoreState(): AksesBacaStoreState {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const migrated = migrateLegacyV1() ?? getDefaultState();
      localStorage.setItem(STORE_KEY, JSON.stringify(migrated));
      return migrated;
    }
    const parsed = JSON.parse(raw);
    return validateAndSanitizeState(parsed);
  } catch {
    const recovered = getDefaultState();
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(recovered));
    } catch {
      // Ignore storage quota error
    }
    return recovered;
  }
}

export function saveStoreState(next: AksesBacaStoreState): AksesBacaStoreState {
  const sanitized = validateAndSanitizeState(next);
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(sanitized));
    window.dispatchEvent(new CustomEvent(STORE_SYNC_EVENT, { detail: sanitized }));
  } catch {
    // Ignore storage quota errors cleanly
  }
  return sanitized;
}

export function subscribeToStoreSync(
  onChange: (nextState: AksesBacaStoreState) => void
): () => void {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORE_KEY && event.newValue) {
      try {
        onChange(validateAndSanitizeState(JSON.parse(event.newValue)));
      } catch {
        onChange(loadStoreState());
      }
    }
  };

  const handleLocalSync = (event: Event) => {
    const custom = event as CustomEvent<AksesBacaStoreState>;
    if (custom.detail) {
      onChange(custom.detail);
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORE_SYNC_EVENT, handleLocalSync);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORE_SYNC_EVENT, handleLocalSync);
  };
}
