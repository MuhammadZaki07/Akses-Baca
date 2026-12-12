import React, { useEffect, useRef } from "react";
import confetti from "canvas-confetti";
import {
  CheckCircle2,
  Clock,
  Moon,
  Pill,
  RotateCcw,
  Sun,
  Sunrise,
  XCircle,
} from "lucide-react";
import type { ActiveMedication, DailyDoseRecord, DoseStatus, TimeSlot } from "../types/aksesbaca";
import {
  SLOT_LABELS,
  buildTodaySchedule,
  calculateAdherenceSummary,
} from "../services/medicationService";
import { formatJamPendek } from "../utils/dateUtils";
import { Badge, Button, Card } from "./ui/Primitives";

interface MedicationScheduleCardProps {
  medications: ActiveMedication[];
  doseLogs: DailyDoseRecord[];
  onSetDoseStatus: (medicationId: string, slot: TimeSlot, status: DoseStatus) => void;
  readOnlyCaregiverView?: boolean;
}

const SLOT_ICONS: Record<TimeSlot, React.ComponentType<{ className?: string }>> = {
  pagi: Sunrise,
  siang: Sun,
  malam: Moon,
};

export const MedicationScheduleCard: React.FC<MedicationScheduleCardProps> = ({
  medications,
  doseLogs,
  onSetDoseStatus,
  readOnlyCaregiverView = false,
}) => {
  const schedule = buildTodaySchedule(medications, doseLogs);
  const stats = calculateAdherenceSummary(schedule);
  const celebratedRef = useRef<boolean>(stats.allCompleted);

  useEffect(() => {
    if (stats.allCompleted && !celebratedRef.current && !readOnlyCaregiverView) {
      celebratedRef.current = true;
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!reducedMotion) {
        void confetti({
          particleCount: 55,
          spread: 60,
          origin: { y: 0.7 },
          colors: ["#4F46E5", "#059669", "#8B5CF6"],
        });
      }
    } else if (!stats.allCompleted) {
      celebratedRef.current = false;
    }
  }, [readOnlyCaregiverView, stats.allCompleted]);

  return (
    <Card className="space-y-5">
      {/* Header & Adherence Progress */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-900">
            Jadwal Minum Obat Hari Ini
          </h2>
          <p className="text-sm text-slate-600">
            {stats.total === 0
              ? "Belum ada jadwal obat harian yang dikonfirmasi."
              : `${stats.taken} dari ${stats.total} jadwal sudah diminum hari ini`}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <span className="block text-xs font-semibold text-slate-500">
              Kepatuhan Hari Ini
            </span>
            <span className="text-xl font-bold text-indigo-600 tabular-nums">
              {stats.percentage}%
            </span>
          </div>
          {stats.allCompleted && (
            <Badge variant="emerald">Selesai Semua</Badge>
          )}
        </div>
      </div>

      {/* Progress Bar */}
      {stats.total > 0 && (
        <div className="space-y-1.5">
          <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden border border-slate-200">
            <div
              className={`h-full transition-all duration-300 ${
                stats.allCompleted ? "bg-emerald-600" : "bg-indigo-600"
              }`}
              style={{ width: `${stats.percentage}%` }}
            />
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-slate-600 tabular-nums">
            <span>Sudah diminum: {stats.taken}</span>
            <span>Belum diminum: {stats.pending}</span>
            <span>Terlewat: {stats.missed}</span>
          </div>
        </div>
      )}

      {/* Time Slots: Pagi / Siang / Malam */}
      {stats.total === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-slate-600">
          Jadwal hanya ditampilkan untuk obat yang sudah dikonfirmasi resep atau penggunanya.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(["pagi", "siang", "malam"] as TimeSlot[]).map((slot) => {
            const SlotIcon = SLOT_ICONS[slot];
            const items = schedule[slot];
            const slotMeta = SLOT_LABELS[slot];

            return (
              <div
                key={slot}
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                  <div className="flex items-center gap-2">
                    <SlotIcon className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
                    <span className="font-bold text-slate-900">{slotMeta.title}</span>
                  </div>
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {slotMeta.timeRange}
                  </span>
                </div>

                {items.length === 0 ? (
                  <p className="text-sm text-slate-500 py-2">
                    Tidak ada obat di waktu {slotMeta.title.toLowerCase()}.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {items.map((item) => {
                      const med = item.medication;
                      const isDone = item.status === "sudah";
                      const isMissed = item.status === "terlewat";

                      return (
                        <div
                          key={`${med.id}-${slot}`}
                          className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3"
                        >
                          <div className="flex items-start gap-2.5">
                            {med.photoDataUrl ? (
                              <img
                                src={med.photoDataUrl}
                                alt={med.name}
                                className="w-11 h-11 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
                                <Pill className="w-5 h-5" aria-hidden="true" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1 space-y-1">
                              <h3 className="text-sm sm:text-base font-bold text-slate-900 leading-snug">
                                {med.name}
                              </h3>
                              <p className="text-xs sm:text-sm text-slate-600">
                                {med.dosage}
                              </p>
                            </div>
                          </div>

                          {med.specialNote && (
                            <p className="text-xs sm:text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-md px-2.5 py-2">
                              {med.specialNote}
                            </p>
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            {isDone ? (
                              <Badge variant="emerald">
                                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>
                                  Sudah Diminum
                                  {item.takenAt ? ` · ${formatJamPendek(item.takenAt)}` : ""}
                                </span>
                              </Badge>
                            ) : isMissed ? (
                              <Badge variant="red">
                                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Terlewat</span>
                              </Badge>
                            ) : (
                              <Badge variant="neutral">
                                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Belum Diminum</span>
                              </Badge>
                            )}

                            {!med.confirmedByCaregiver && (
                              <Badge variant="amber">Menunggu Konfirmasi Resep</Badge>
                            )}
                          </div>

                          {!readOnlyCaregiverView && (
                            <div className="flex flex-wrap gap-2 pt-1">
                              {!isDone ? (
                                <Button
                                  variant="success"
                                  size="md"
                                  className="w-full"
                                  onClick={() => onSetDoseStatus(med.id, slot, "sudah")}
                                >
                                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                                  <span>Sudah Diminum</span>
                                </Button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="w-full"
                                  onClick={() => onSetDoseStatus(med.id, slot, "belum")}
                                >
                                  <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                                  <span>Batalkan Tanda</span>
                                </Button>
                              )}

                              {!isDone && !isMissed && (
                                <button
                                  type="button"
                                  onClick={() => onSetDoseStatus(med.id, slot, "terlewat")}
                                  className="w-full text-xs font-semibold text-slate-500 hover:text-red-600 py-1 cursor-pointer"
                                >
                                  Tandai Terlewat
                                </button>
                              )}
                            </div>
                          )}

                          {readOnlyCaregiverView && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              <Button
                                variant={isDone ? "success" : "outline"}
                                size="sm"
                                onClick={() => onSetDoseStatus(med.id, slot, "sudah")}
                              >
                                Sudah
                              </Button>
                              <Button
                                variant={!isDone && !isMissed ? "secondary" : "outline"}
                                size="sm"
                                onClick={() => onSetDoseStatus(med.id, slot, "belum")}
                              >
                                Belum
                              </Button>
                              <Button
                                variant={isMissed ? "danger" : "outline"}
                                size="sm"
                                onClick={() => onSetDoseStatus(med.id, slot, "terlewat")}
                              >
                                Terlewat
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
