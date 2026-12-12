import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  CheckCircle2,
  FileText,
  FileWarning,
  Layers,
  Maximize2,
  Pill,
  PlusCircle,
  RotateCcw,
} from "lucide-react";
import type {
  ActiveMedication,
  AksesBacaResult,
  SafetyCheckReport,
  TimeSlot,
  UserRole,
} from "../types/aksesbaca";
import type { AudioController } from "../hooks/useAudioController";
import { cleanStepPrefix } from "../services/documentService";
import { buildMedicationFromScan } from "../services/medicationService";
import { AudioSpectrumCanvas } from "./AudioSpectrumCanvas";
import { SafetyCheckCard } from "./SafetyCheckCard";
import { ContextualAssistant } from "./ContextualAssistant";
import { Badge, Button, Card, Input, Textarea } from "./ui/Primitives";
import { cn } from "../utils/cn";

interface ResultCardProps {
  result: AksesBacaResult;
  safetyReport: SafetyCheckReport | null;
  photoDataUrl?: string;
  audio: AudioController;
  userRole: UserRole;
  onRetry: () => void;
  onOpenReader: () => void;
  onSaveGuide: (result: AksesBacaResult, note: string) => void;
  onAddMedication: (med: ActiveMedication) => void;
}

function getCategoryIcon(kategori: string) {
  if (kategori === "Obat & Kesehatan") return Pill;
  if (kategori === "Surat & Dokumen") return FileText;
  if (kategori === "Buku Panduan") return BookOpen;
  return Layers;
}

export const ResultCard: React.FC<ResultCardProps> = ({
  result,
  safetyReport,
  photoDataUrl,
  audio,
  userRole,
  onRetry,
  onOpenReader,
  onSaveGuide,
  onAddMedication,
}) => {
  const [activeTab, setActiveTab] = useState<"ai" | "ocr">("ai");
  const [caregiverNote, setCaregiverNote] = useState<string>("");
  const [savedGuideDone, setSavedGuideDone] = useState<boolean>(false);

  // Schedule addition state
  const [showMedForm, setShowMedForm] = useState<boolean>(false);
  const [medSlots, setMedSlots] = useState<TimeSlot[]>(["pagi"]);
  const [medDosage, setMedDosage] = useState<string>("");
  const [medConfirmed, setMedConfirmed] = useState<boolean>(userRole === "pendamping");
  const [medAddedDone, setMedAddedDone] = useState<boolean>(false);

  useEffect(() => {
    setActiveTab("ai");
    setCaregiverNote("");
    setSavedGuideDone(false);
    setShowMedForm(false);
    setMedSlots(["pagi"]);
    setMedDosage(result.aturan_pakai_atau_tindakan?.[0] || "");
    setMedConfirmed(userRole === "pendamping");
    setMedAddedDone(false);
  }, [result, userRole]);

  if (!result.is_valid) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
      >
        <Card aria-live="polite" className="border-red-200 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-lg bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
              <FileWarning className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <Badge variant="red">Foto Perlu Diambil Ulang</Badge>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Tulisan Belum Terbaca Jelas
              </h2>
            </div>
          </div>

          <p className="text-base sm:text-lg leading-relaxed text-slate-800 bg-red-50/70 border border-red-200 rounded-lg p-4">
            {result.error_message ||
              "Gambar terlihat buram atau tidak memuat kemasan obat, surat, maupun buku panduan. Silakan foto ulang di ruangan yang terang."}
          </p>

          {result.error_message && (
            <AudioSpectrumCanvas
              text={result.error_message}
              trackId="error-result"
              controller={audio}
              compact
            />
          )}

          <Button variant="primary" size="lg" onClick={onRetry}>
            <RotateCcw className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Ambil Foto Ulang</span>
          </Button>
        </Card>
      </motion.div>
    );
  }

  const CategoryIcon = getCategoryIcon(result.kategori);
  const steps = result.aturan_pakai_atau_tindakan.map(cleanStepPrefix).filter(Boolean);

  const toggleSlot = (slot: TimeSlot) => {
    setMedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const handleSaveMedication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medConfirmed) return;
    const med = buildMedicationFromScan(
      result,
      medSlots,
      medDosage,
      caregiverNote,
      userRole === "pendamping" || medConfirmed,
      photoDataUrl
    );
    onAddMedication(med);
    setMedAddedDone(true);
    setShowMedForm(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-5"
    >
      {/* Smart Safety Check (for Medication category) */}
      {safetyReport && <SafetyCheckCard report={safetyReport} />}

      <Card aria-live="polite" className="space-y-6">
        {/* Top Action Bar: Reader Mode & OCR/AI Separation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div
            role="tablist"
            aria-label="Sumber informasi hasil pindai"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "ai"}
              onClick={() => setActiveTab("ai")}
              className={cn(
                "min-h-[36px] px-3 py-1 rounded-md text-sm font-semibold transition-colors cursor-pointer",
                activeTab === "ai"
                  ? "bg-white text-indigo-700 border border-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              Ringkasan AI (Sederhana)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "ocr"}
              onClick={() => setActiveTab("ocr")}
              className={cn(
                "min-h-[36px] px-3 py-1 rounded-md text-sm font-semibold transition-colors cursor-pointer",
                activeTab === "ocr"
                  ? "bg-white text-indigo-700 border border-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              )}
            >
              Teks OCR Mentah
            </button>
          </div>

          <Button variant="secondary" size="sm" onClick={onOpenReader}>
            <Maximize2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Mode Baca Fokus</span>
          </Button>
        </div>

        {/* Audio Spectrum Canvas Player */}
        <AudioSpectrumCanvas
          text={result.teks_untuk_dibacakan}
          trackId="main-result"
          controller={audio}
        />

        {activeTab === "ocr" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Hasil Ekstraksi Teks OCR (Apa Adanya dari Gambar)
              </h3>
              <Badge variant="neutral">OCR Mentah</Badge>
            </div>
            <pre className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:text-base leading-relaxed text-slate-800 font-sans">
              {result.ocr_raw_text || "Teks mentah tidak tersedia."}
            </pre>
            <p className="text-xs text-slate-500">
              Sumber terdeteksi: {result.verified_source || "Dokumen yang dipindai"}
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Category & Title */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="indigo">
                  <CategoryIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{result.kategori}</span>
                </Badge>
                {result.verified_source && (
                  <span className="text-xs font-medium text-slate-500">
                    Sumber: {result.verified_source}
                  </span>
                )}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 text-balance leading-tight">
                {result.judul_utama}
              </h2>
            </div>

            {/* Summary */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Kegunaan / Inti Informasi
              </h3>
              <p className="text-base sm:text-lg leading-relaxed text-slate-700">
                {result.kegunaan_atau_inti}
              </p>
            </div>

            {/* Action Steps */}
            {steps.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Aturan Pakai / Langkah yang Perlu Dilakukan</span>
                </h3>
                <ol className="space-y-2.5">
                  {steps.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-3.5 rounded-lg border border-slate-200 bg-white p-3.5 sm:p-4"
                    >
                      <span className="shrink-0 w-7 h-7 rounded-md bg-indigo-600 text-white font-bold text-sm flex items-center justify-center tabular-nums mt-0.5">
                        {i + 1}
                      </span>
                      <span className="text-base sm:text-lg leading-relaxed text-slate-800 font-medium">
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {/* Warning */}
            {result.peringatan_penting && (
              <div
                role="note"
                className="rounded-xl border border-amber-200 bg-amber-50 p-4 sm:p-5 space-y-2"
              >
                <div className="flex items-center gap-2 text-amber-900">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
                  <h3 className="text-base sm:text-lg font-bold">Peringatan Penting</h3>
                </div>
                <p className="text-base leading-relaxed text-amber-950">
                  {result.peringatan_penting}
                </p>
              </div>
            )}

            {/* Add Medication to Daily Schedule (Confirmation required) */}
            {result.kategori === "Obat & Kesehatan" && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Jadwalkan Obat Ini ke Rutinitas Harian
                    </h3>
                    <p className="text-sm text-slate-600">
                      Pastikan aturan pakai sudah sesuai resep atau anjuran dokter sebelum menambahkan jadwal.
                    </p>
                  </div>
                  {!medAddedDone ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowMedForm((v) => !v)}
                    >
                      <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{showMedForm ? "Tutup Form" : "Atur Jadwal Obat"}</span>
                    </Button>
                  ) : (
                    <Badge variant="emerald">Ditambahkan ke Jadwal Harian</Badge>
                  )}
                </div>

                {showMedForm && !medAddedDone && (
                  <form onSubmit={handleSaveMedication} className="space-y-4 pt-3 border-t border-slate-200">
                    <div className="space-y-2">
                      <label className="block text-sm font-semibold text-slate-800">
                        Dosis Sesuai Resep / Kemasan
                      </label>
                      <Input
                        value={medDosage}
                        onChange={(e) => setMedDosage(e.target.value)}
                        placeholder="Contoh: 1 tablet setelah makan"
                      />
                    </div>

                    <div className="space-y-2">
                      <span className="block text-sm font-semibold text-slate-800">
                        Pilih Waktu Konsumsi
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {(["pagi", "siang", "malam"] as TimeSlot[]).map((slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => toggleSlot(slot)}
                            className={cn(
                              "min-h-[40px] px-4 py-1.5 rounded-lg border text-sm font-semibold capitalize cursor-pointer",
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

                    <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={medConfirmed}
                        onChange={(e) => setMedConfirmed(e.target.checked)}
                        className="mt-1 h-4 w-4 accent-indigo-600"
                      />
                      <span>
                        Saya memastikan dosis dan jadwal di atas sesuai resep dokter, etiket apotek, atau anjuran tenaga kesehatan.
                      </span>
                    </label>

                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={!medConfirmed || medSlots.length === 0}
                    >
                      Simpan ke Jadwal Harian
                    </Button>
                  </form>
                )}
              </div>
            )}

            {/* Save to Family Guides (Available in Pendamping Mode, or quick save) */}
            {userRole === "pendamping" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveGuide(result, caregiverNote);
                  setSavedGuideDone(true);
                }}
                className="rounded-xl border border-indigo-200 bg-indigo-50/60 p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center gap-2.5">
                  <BookmarkPlus className="w-5 h-5 text-indigo-600 shrink-0" aria-hidden="true" />
                  <h3 className="text-base font-bold text-slate-900">
                    Simpan ke Daftar Panduan Lansia
                  </h3>
                </div>
                <Textarea
                  rows={2}
                  value={caregiverNote}
                  onChange={(e) => {
                    setCaregiverNote(e.target.value);
                    if (savedGuideDone) setSavedGuideDone(false);
                  }}
                  placeholder="Tambahkan catatan khusus untuk lansia (misal: Minum 1 tablet setelah makan pagi)"
                  aria-label="Catatan tambahan untuk lansia"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="submit" variant="primary" size="md">
                    {savedGuideDone ? (
                      <>
                        <BookmarkCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Tersimpan ke Daftar Lansia</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Simpan Panduan</span>
                      </>
                    )}
                  </Button>
                  {savedGuideDone && (
                    <span className="text-sm font-semibold text-emerald-700">
                      Langsung tersinkron ke Tampilan Lansia.
                    </span>
                  )}
                </div>
              </form>
            )}
          </div>
        )}
      </Card>

      {/* Contextual AI Assistant ("Tanya Seputar Dokumen Ini") */}
      <ContextualAssistant documentResult={result} audio={audio} />
    </motion.div>
  );
};
