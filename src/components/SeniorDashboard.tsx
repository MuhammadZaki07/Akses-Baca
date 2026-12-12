import React from "react";
import { motion } from "motion/react";
import {
  AlertTriangle,
  Camera,
  Eye,
  HeartHandshake,
  Loader2,
  PhoneCall,
  Square,
  Type,
  Volume2,
} from "lucide-react";
import type {
  ActiveMedication,
  AksesBacaResult,
  AksesBacaStoreState,
  DocumentTypeHint,
  DoseStatus,
  SafetyCheckReport,
  TextScale,
  TimeSlot,
} from "../types/aksesbaca";
import type { PreparedDocumentImage } from "../services/documentService";
import type { AudioController } from "../hooks/useAudioController";
import { cleanStepPrefix } from "../services/documentService";
import {
  formatTanggalLengkap,
  formatWaktuIndonesia,
  getIndonesianGreeting,
} from "../utils/dateUtils";
import { ScannerSection } from "./ScannerSection";
import { SkeletonResult } from "./SkeletonResult";
import { ResultCard } from "./ResultCard";
import { MedicationScheduleCard } from "./MedicationScheduleCard";
import { Badge, Button, Card } from "./ui/Primitives";
import { cn } from "../utils/cn";

interface SeniorDashboardProps {
  store: AksesBacaStoreState;
  audio: AudioController;
  selectedImage: PreparedDocumentImage | null;
  documentTypeHint: DocumentTypeHint;
  onChangeHint: (hint: DocumentTypeHint) => void;
  isLoading: boolean;
  apiError: string | null;
  result: AksesBacaResult | null;
  safetyReport: SafetyCheckReport | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  resultSectionRef: React.RefObject<HTMLDivElement | null>;
  onScanImage: (image: PreparedDocumentImage) => Promise<void>;
  onClearScan: () => void;
  onValidationError: (msg: string) => void;
  onChangeTextScale: (scale: TextScale) => void;
  onSetDoseStatus: (medId: string, slot: TimeSlot, status: DoseStatus) => void;
  onOpenReader: () => void;
  onOpenQuickHelp: () => void;
  onAddMedication: (med: ActiveMedication) => void;
}

export const SeniorDashboard: React.FC<SeniorDashboardProps> = ({
  store,
  audio,
  selectedImage,
  documentTypeHint,
  onChangeHint,
  isLoading,
  apiError,
  result,
  safetyReport,
  fileInputRef,
  resultSectionRef,
  onScanImage,
  onClearScan,
  onValidationError,
  onChangeTextScale,
  onSetDoseStatus,
  onOpenReader,
  onOpenQuickHelp,
  onAddMedication,
}) => {
  const greeting = getIndonesianGreeting();
  const dateLabel = formatTanggalLengkap();

  return (
    <div className="space-y-8">
      {/* Greeting & Quick Controls */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-sm font-semibold text-indigo-600">{dateLabel}</p>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              {greeting}, Selamat Datang di AksesBaca
            </h1>
            <p className="text-base text-slate-600">
              Pindai kemasan obat, surat, atau buku panduan untuk mendengar penjelasan dengan bahasa sederhana.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button
              variant="primary"
              size="lg"
              onClick={() => fileInputRef.current?.click()}
            >
              <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Pindai Sekarang</span>
            </Button>
            <Button variant="secondary" size="lg" onClick={onOpenQuickHelp}>
              <PhoneCall className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Hubungi Pendamping</span>
            </Button>
          </div>
        </div>

        {/* Accessible Text Size Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
            <Type className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <span>Ukuran Teks Halaman:</span>
          </div>
          <div
            role="group"
            aria-label="Pilih ukuran teks halaman"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1"
          >
            {(
              [
                { id: "normal", label: "Normal" },
                { id: "besar", label: "Besar" },
                { id: "ekstra", label: "Ekstra Besar" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeTextScale(opt.id)}
                aria-pressed={store.textScale === opt.id}
                className={cn(
                  "min-h-[40px] px-3.5 py-1.5 rounded-md text-sm font-semibold transition-colors cursor-pointer",
                  store.textScale === opt.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-700 hover:bg-slate-200"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Scanner & Latest Result Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <ScannerSection
            selectedImage={selectedImage}
            documentTypeHint={documentTypeHint}
            onChangeHint={onChangeHint}
            isLoading={isLoading}
            onScanImage={onScanImage}
            onClear={onClearScan}
            onValidationError={onValidationError}
            fileInputRef={fileInputRef}
          />
        </div>

        <div ref={resultSectionRef} className="lg:col-span-7 space-y-5">
          {isLoading && <SkeletonResult />}

          {!isLoading && apiError && (
            <Card aria-live="polite" className="border-red-200 space-y-4">
              <h2 className="text-xl font-bold text-red-700">
                Gagal Memproses Gambar
              </h2>
              <p className="text-base text-slate-800 bg-red-50 border border-red-200 rounded-lg p-4">
                {apiError}
              </p>
              <Button
                variant="primary"
                size="lg"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>Coba Foto Ulang</span>
              </Button>
            </Card>
          )}

          {!isLoading && !apiError && result && (
            <ResultCard
              result={result}
              safetyReport={safetyReport}
              photoDataUrl={selectedImage?.dataUrl}
              audio={audio}
              userRole="lansia"
              onRetry={() => fileInputRef.current?.click()}
              onOpenReader={onOpenReader}
              onSaveGuide={() => {}}
              onAddMedication={onAddMedication}
            />
          )}

          {!isLoading && !apiError && !result && (
            <Card className="space-y-5">
              <div className="space-y-1">
                <Badge variant="indigo">Siap Memindai</Badge>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Cara Mudah Membaca Obat &amp; Surat
                </h2>
              </div>

              <ol className="space-y-3">
                <li className="flex items-start gap-3.5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                    1
                  </span>
                  <div className="space-y-0.5">
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                      <Camera className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                      <span>Ambil Foto atau Pilih Contoh</span>
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600">
                      Foto kemasan obat, surat tagihan, atau buku panduan alat, atau tekan salah satu tombol contoh cepat.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                    2
                  </span>
                  <div className="space-y-0.5">
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                      <Eye className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                      <span>Periksa Keamanan &amp; Baca Ringkasannya</span>
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600">
                      Sistem memisahkan teks asli OCR, ringkasan sederhana, serta memeriksa potensi duplikasi zat aktif obat.
                    </p>
                  </div>
                </li>

                <li className="flex items-start gap-3.5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0 tabular-nums">
                    3
                  </span>
                  <div className="space-y-0.5">
                    <h3 className="font-bold text-slate-900 flex items-center gap-2">
                      <Volume2 className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                      <span>Dengarkan Suara &amp; Tanya Jawab</span>
                    </h3>
                    <p className="text-sm sm:text-base text-slate-600">
                      Putar suara bahasa Indonesia, aktifkan Mode Baca Fokus, atau ajukan pertanyaan seputar dokumen tersebut.
                    </p>
                  </div>
                </li>
              </ol>
            </Card>
          )}
        </div>
      </div>

      {/* Saved Family Guides */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5">
            <HeartHandshake className="w-5 h-5 text-indigo-600" aria-hidden="true" />
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
              Panduan &amp; Pengingat dari Keluarga
            </h2>
          </div>
          <span className="text-sm font-medium text-slate-500 tabular-nums">
            {store.savedGuides.length} panduan tersimpan
          </span>
        </div>

        {store.savedGuides.length === 0 ? (
          <Card className="text-center py-8 text-slate-600">
            Belum ada panduan khusus dari pendamping keluarga.
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {store.savedGuides.map((guide) => {
              const isPlaying =
                audio.activeTrackId === guide.id && audio.status === "playing";
              const isLoadingAudio =
                audio.activeTrackId === guide.id && audio.status === "loading";
              const steps = guide.aturan_pakai_atau_tindakan
                .map(cleanStepPrefix)
                .filter(Boolean);

              return (
                <Card key={guide.id} className="flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="indigo">{guide.kategori}</Badge>
                      <span className="text-xs text-slate-500 tabular-nums">
                        {formatWaktuIndonesia(guide.updatedAt)}
                      </span>
                    </div>

                    <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                      {guide.judul_utama}
                    </h3>

                    {guide.catatan_pendamping && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 space-y-1">
                        <span className="text-xs font-bold text-emerald-700">
                          Catatan Keluarga:
                        </span>
                        <p className="text-base font-semibold text-slate-900">
                          {guide.catatan_pendamping}
                        </p>
                      </div>
                    )}

                    <p className="text-base text-slate-700 leading-relaxed">
                      {guide.kegunaan_atau_inti}
                    </p>

                    {steps.length > 0 && (
                      <ol className="space-y-1.5">
                        {steps.map((step, i) => (
                          <li key={i} className="flex items-start gap-2.5 text-sm sm:text-base text-slate-800">
                            <span className="shrink-0 w-6 h-6 rounded-md bg-slate-900 text-white text-xs font-bold flex items-center justify-center tabular-nums mt-0.5">
                              {i + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}

                    {guide.peringatan_penting && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 flex items-start gap-2 text-sm text-amber-900">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{guide.peringatan_penting}</span>
                      </div>
                    )}
                  </div>

                  {isPlaying ? (
                    <Button variant="danger" size="lg" className="w-full" onClick={audio.stop}>
                      <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>Hentikan Suara</span>
                    </Button>
                  ) : (
                    <Button
                      variant="primary"
                      size="lg"
                      className="w-full"
                      disabled={isLoadingAudio}
                      onClick={() => void audio.play(guide.teks_untuk_dibacakan, guide.id)}
                    >
                      {isLoadingAudio ? (
                        <>
                          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                          <span>Menyiapkan Suara...</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-5 h-5" aria-hidden="true" />
                          <span>Bacakan Suara</span>
                        </>
                      )}
                    </Button>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Daily Medication Schedule & Adherence Progress (Bottom of Home) */}
      <MedicationScheduleCard
        medications={store.activeMedications}
        doseLogs={store.doseLogs}
        onSetDoseStatus={onSetDoseStatus}
      />
    </div>
  );
};
