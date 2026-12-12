import type {
  ActiveMedication,
  AksesBacaResult,
  DailyDoseRecord,
  DoseStatus,
  TimeSlot,
} from "../types/aksesbaca";
import { getTodayDateKey } from "../utils/dateUtils";

export interface ScheduledDoseItem {
  medication: ActiveMedication;
  slot: TimeSlot;
  status: DoseStatus;
  takenAt?: string;
}

export interface AdherenceSummary {
  total: number;
  taken: number;
  missed: number;
  pending: number;
  percentage: number;
  allCompleted: boolean;
}

export const SLOT_LABELS: Record<TimeSlot, { title: string; timeRange: string }> = {
  pagi: { title: "Pagi", timeRange: "06.00 – 10.00" },
  siang: { title: "Siang", timeRange: "11.00 – 15.00" },
  malam: { title: "Malam", timeRange: "18.00 – 22.00" },
};

export function buildTodaySchedule(
  medications: ActiveMedication[],
  doseLogs: DailyDoseRecord[],
  dateKey = getTodayDateKey()
): Record<TimeSlot, ScheduledDoseItem[]> {
  const grouped: Record<TimeSlot, ScheduledDoseItem[]> = {
    pagi: [],
    siang: [],
    malam: [],
  };

  for (const med of medications) {
    for (const slot of med.scheduleSlots) {
      const log = doseLogs.find(
        (d) => d.medicationId === med.id && d.dateKey === dateKey && d.slot === slot
      );
      grouped[slot].push({
        medication: med,
        slot,
        status: log ? log.status : "belum",
        takenAt: log?.takenAt,
      });
    }
  }

  return grouped;
}

export function calculateAdherenceSummary(
  schedule: Record<TimeSlot, ScheduledDoseItem[]>
): AdherenceSummary {
  const all = [...schedule.pagi, ...schedule.siang, ...schedule.malam];
  const total = all.length;
  const taken = all.filter((i) => i.status === "sudah").length;
  const missed = all.filter((i) => i.status === "terlewat").length;
  const pending = all.filter((i) => i.status === "belum").length;
  const percentage = total === 0 ? 0 : Math.round((taken / total) * 100);

  return {
    total,
    taken,
    missed,
    pending,
    percentage,
    allCompleted: total > 0 && taken === total,
  };
}

export function upsertDoseStatus(
  doseLogs: DailyDoseRecord[],
  medicationId: string,
  slot: TimeSlot,
  status: DoseStatus,
  dateKey = getTodayDateKey()
): DailyDoseRecord[] {
  const id = `${dateKey}_${medicationId}_${slot}`;
  const filtered = doseLogs.filter((d) => d.id !== id);

  const nextRecord: DailyDoseRecord = {
    id,
    medicationId,
    dateKey,
    slot,
    status,
    takenAt: status === "sudah" ? new Date().toISOString() : undefined,
  };

  return [nextRecord, ...filtered];
}

export function buildMedicationFromScan(
  scan: AksesBacaResult,
  slots: TimeSlot[],
  dosage: string,
  specialNote: string,
  confirmedByCaregiver: boolean,
  photoDataUrl?: string
): ActiveMedication {
  const nowIso = new Date().toISOString();
  return {
    id: `med-${Date.now()}`,
    name: scan.judul_utama,
    activeIngredients: scan.active_ingredients ?? [],
    dosage: dosage.trim() || scan.aturan_pakai_atau_tindakan[0] || "Sesuai aturan kemasan/resep",
    scheduleSlots: slots.length > 0 ? slots : ["pagi"],
    specialNote: specialNote.trim(),
    sourceName: scan.verified_source || "Hasil pemindaian dokumen",
    confirmedByCaregiver,
    photoDataUrl,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}
