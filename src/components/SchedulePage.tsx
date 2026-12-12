import React, { useState } from "react";
import { motion } from "motion/react";
import {
  ArrowLeft,
  CalendarCheck2,
  Camera,
  PhoneCall,
  Pill,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type {
  ActiveMedication,
  AksesBacaStoreState,
  DoseStatus,
  TimeSlot,
} from "../types/aksesbaca";
import { SLOT_LABELS } from "../services/medicationService";
import { formatTanggalLengkap } from "../utils/dateUtils";
import { MedicationScheduleCard } from "./MedicationScheduleCard";
import { Badge, Button, Card, Input } from "./ui/Primitives";
import { cn } from "../utils/cn";

interface SchedulePageProps {
  store: AksesBacaStoreState;
  onSetDoseStatus: (medId: string, slot: TimeSlot, status: DoseStatus) => void;
  onAddMedication: (med: ActiveMedication) => void;
  onDeleteMedication: (id: string) => void;
  onBackToHome: () => void;
  onTriggerScan: () => void;
  onOpenQuickHelp: () => void;
}

export const SchedulePage: React.FC<SchedulePageProps> = ({
  store,
  onSetDoseStatus,
  onAddMedication,
  onDeleteMedication,
  onBackToHome,
  onTriggerScan,
  onOpenQuickHelp,
}) => {
  const isCaregiver = store.role === "pendamping";
  const dateLabel = formatTanggalLengkap();

  const [showAddMed, setShowAddMed] = useState<boolean>(false);
  const [medName, setMedName] = useState<string>("");
  const [medIngredients, setMedIngredients] = useState<string>("");
  const [medDosage, setMedDosage] = useState<string>("");
  const [medNote, setMedNote] = useState<string>("");
  const [medSlots, setMedSlots] = useState<TimeSlot[]>(["pagi"]);

  const toggleMedSlot = (slot: TimeSlot) => {
    setMedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const handleCreateManualMed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim() || medSlots.length === 0) return;

    const now = new Date().toISOString();
    onAddMedication({
      id: `med-${Date.now()}`,
      name: medName.trim(),
      activeIngredients: medIngredients
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      dosage: medDosage.trim() || "Sesuai resep dokter",
      scheduleSlots: medSlots,
      specialNote: medNote.trim(),
      sourceName: "Ditambahkan Pendamping Keluarga",
      confirmedByCaregiver: true,
      createdAt: now,
      updatedAt: now,
    });

    setMedName("");
    setMedIngredients("");
    setMedDosage("");
    setMedNote("");
    setMedSlots(["pagi"]);
    setShowAddMed(false);
  };

  return (
    <div className="space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-600">
            <CalendarCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{dateLabel}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Jadwal Minum Obat Hari Ini
          </h1>
          <p className="text-base text-slate-600">
            {isCaregiver
              ? "Pantau kepatuhan minum obat harian dan kelola daftar obat aktif lansia."
              : "Tandai setiap obat yang sudah diminum pada waktu Pagi, Siang, dan Malam."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Button variant="outline" size="md" onClick={onBackToHome}>
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Kembali ke Beranda</span>
          </Button>

          {isCaregiver ? (
            <Button
              variant="primary"
              size="md"
              onClick={() => setShowAddMed((v) => !v)}
            >
              <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tambah Obat Aktif</span>
            </Button>
          ) : (
            <Button variant="primary" size="md" onClick={onTriggerScan}>
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Pindai Kemasan Obat</span>
            </Button>
          )}
        </div>
      </motion.section>

      {isCaregiver && showAddMed && (
        <Card className="border-indigo-200 bg-indigo-50/40 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Tambah Obat ke Daftar &amp; Jadwal Harian
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setShowAddMed(false)}>
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Tutup</span>
            </Button>
          </div>

          <form onSubmit={handleCreateManualMed} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">Nama Obat</label>
              <Input
                required
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
                placeholder="Contoh: Paracetamol 500 mg"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                Kandungan Zat Aktif (pisahkan dengan koma)
              </label>
              <Input
                value={medIngredients}
                onChange={(e) => setMedIngredients(e.target.value)}
                placeholder="Contoh: Paracetamol"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">Dosis</label>
              <Input
                value={medDosage}
                onChange={(e) => setMedDosage(e.target.value)}
                placeholder="Contoh: 1 tablet setelah makan"
              />
            </div>
            <div className="space-y-1.5">
              <span className="block text-sm font-semibold text-slate-800">Waktu Minum</span>
              <div className="flex flex-wrap gap-2">
                {(["pagi", "siang", "malam"] as TimeSlot[]).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleMedSlot(slot)}
                    className={cn(
                      "min-h-[42px] px-3.5 rounded-lg border text-sm font-semibold capitalize cursor-pointer",
                      medSlots.includes(slot)
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-slate-700 border-slate-200"
                    )}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                Catatan Khusus (Opsional)
              </label>
              <Input
                value={medNote}
                onChange={(e) => setMedNote(e.target.value)}
                placeholder="Contoh: Diminum hanya jika demam atau nyeri"
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="primary" size="md">
                Simpan Obat Aktif
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Primary Focus: Daily Medication Schedule */}
      <MedicationScheduleCard
        medications={store.activeMedications}
        doseLogs={store.doseLogs}
        onSetDoseStatus={onSetDoseStatus}
        readOnlyCaregiverView={isCaregiver}
      />

      {/* Supporting Section: Active Medications List or Senior Quick Help */}
      {isCaregiver ? (
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-indigo-600" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900">Daftar Obat Aktif</h2>
            </div>
            <Badge variant="neutral">{store.activeMedications.length} obat</Badge>
          </div>

          {store.activeMedications.length === 0 ? (
            <p className="text-sm text-slate-600">Belum ada obat aktif tercatat.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {store.activeMedications.map((med) => (
                <div
                  key={med.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <h3 className="font-bold text-slate-900">{med.name}</h3>
                    <p className="text-sm text-slate-700">{med.dosage}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {med.scheduleSlots.map((s) => (
                        <Badge key={s} variant="indigo">
                          {SLOT_LABELS[s].title}
                        </Badge>
                      ))}
                      {med.activeIngredients.map((ing, i) => (
                        <Badge key={i} variant="neutral">
                          Zat aktif: {ing}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDeleteMedication(med.id)}
                    aria-label={`Hapus obat ${med.name}`}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      ) : (
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-50">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900">
              Ragu dengan aturan minum atau ada keluhan?
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Anda dapat langsung menghubungi pendamping keluarga atau melihat ringkasan obat aktif untuk ditunjukkan ke dokter.
            </p>
          </div>
          <Button variant="secondary" size="lg" onClick={onOpenQuickHelp} className="shrink-0">
            <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Hubungi Pendamping</span>
          </Button>
        </Card>
      )}
    </div>
  );
};
