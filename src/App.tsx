import React, { useRef, useState } from "react";
import { AnimatePresence, MotionConfig } from "motion/react";
import type {
  AksesBacaResult,
  DocumentTypeHint,
  SafetyCheckReport,
  ScanHistoryItem,
} from "./types/aksesbaca";
import {
  analyzeDocumentImage,
  type PreparedDocumentImage,
} from "./services/documentService";
import { evaluateMedicationSafety } from "./services/safetyService";
import {
  buildTodaySchedule,
  calculateAdherenceSummary,
} from "./services/medicationService";
import { useAksesBacaStore } from "./hooks/useAksesBacaStore";
import { useAudioController } from "./hooks/useAudioController";
import { TopNav, type AppPage } from "./components/TopNav";
import { SeniorDashboard } from "./components/SeniorDashboard";
import { CaregiverDashboard } from "./components/CaregiverDashboard";
import { SchedulePage } from "./components/SchedulePage";
import { DistractionFreeReader } from "./components/DistractionFreeReader";
import { QuickHelpModal } from "./components/QuickHelpModal";

export default function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const {
    state: store,
    setRole,
    setTextScale,
    setTtsVolume,
    recordScan,
    addSavedGuide,
    updateGuideNote,
    deleteGuide,
    addActiveMedication,
    deleteActiveMedication,
    setDoseStatus,
    updateFamilyContact,
  } = useAksesBacaStore();

  const audio = useAudioController(store.ttsVolume, setTtsVolume);

  const [activePage, setActivePage] = useState<AppPage>("beranda");
  const [selectedImage, setSelectedImage] = useState<PreparedDocumentImage | null>(null);
  const [documentTypeHint, setDocumentTypeHint] = useState<DocumentTypeHint>("auto");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<AksesBacaResult | null>(null);
  const [safetyReport, setSafetyReport] = useState<SafetyCheckReport | null>(null);
  const [isReaderOpen, setIsReaderOpen] = useState<boolean>(false);
  const [isQuickHelpOpen, setIsQuickHelpOpen] = useState<boolean>(false);

  const scheduleStats = calculateAdherenceSummary(
    buildTodaySchedule(store.activeMedications, store.doseLogs)
  );

  const handleChangePage = (page: AppPage) => {
    setActivePage(page);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleScanImage = async (image: PreparedDocumentImage) => {
    audio.stop();
    setSelectedImage(image);
    setResult(null);
    setSafetyReport(null);
    setApiError(null);
    setIsLoading(true);

    try {
      const parsed = await analyzeDocumentImage(image, documentTypeHint);
      const report = evaluateMedicationSafety(parsed, store.activeMedications);
      setResult(parsed);
      setSafetyReport(report);

      if (parsed.is_valid) {
        recordScan(image.label, parsed, report, image.dataUrl);
      }
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Tidak dapat terhubung ke layanan pemindaian. Silakan coba lagi."
      );
    } finally {
      setIsLoading(false);
      if (window.innerWidth < 1024 && resultSectionRef.current) {
        resultSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  const handleClearScan = () => {
    audio.stop();
    setSelectedImage(null);
    setResult(null);
    setSafetyReport(null);
    setApiError(null);
  };

  const handleLoadHistoryItem = (item: ScanHistoryItem) => {
    audio.stop();
    setSelectedImage(
      item.imageDataUrl
        ? {
            dataUrl: item.imageDataUrl,
            mimeType: "image/png",
            label: item.sourceLabel,
            sizeBytes: 0,
          }
        : null
    );
    setApiError(null);
    setResult(item.result);
    setSafetyReport(
      item.safetyReport ??
        evaluateMedicationSafety(item.result, store.activeMedications)
    );
    resultSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <MotionConfig reducedMotion="user">
      <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <TopNav
          role={store.role}
          onChangeRole={(nextRole) => {
            audio.stop();
            setRole(nextRole);
          }}
          activePage={activePage}
          onChangePage={handleChangePage}
          scheduleProgress={{ taken: scheduleStats.taken, total: scheduleStats.total }}
          textScale={store.textScale}
          onChangeTextScale={setTextScale}
          onOpenQuickHelp={() => setIsQuickHelpOpen(true)}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {activePage === "jadwal" ? (
            <SchedulePage
              store={store}
              onSetDoseStatus={setDoseStatus}
              onAddMedication={addActiveMedication}
              onDeleteMedication={deleteActiveMedication}
              onBackToHome={() => handleChangePage("beranda")}
              onTriggerScan={() => {
                handleChangePage("beranda");
                setTimeout(() => fileInputRef.current?.click(), 120);
              }}
              onOpenQuickHelp={() => setIsQuickHelpOpen(true)}
            />
          ) : store.role === "lansia" ? (
            <SeniorDashboard
              store={store}
              audio={audio}
              selectedImage={selectedImage}
              documentTypeHint={documentTypeHint}
              onChangeHint={setDocumentTypeHint}
              isLoading={isLoading}
              apiError={apiError}
              result={result}
              safetyReport={safetyReport}
              fileInputRef={fileInputRef}
              resultSectionRef={resultSectionRef}
              onScanImage={handleScanImage}
              onClearScan={handleClearScan}
              onValidationError={(msg) => setApiError(msg)}
              onChangeTextScale={setTextScale}
              onSetDoseStatus={setDoseStatus}
              onOpenReader={() => setIsReaderOpen(true)}
              onOpenQuickHelp={() => setIsQuickHelpOpen(true)}
              onAddMedication={addActiveMedication}
            />
          ) : (
            <CaregiverDashboard
              store={store}
              audio={audio}
              selectedImage={selectedImage}
              documentTypeHint={documentTypeHint}
              onChangeHint={setDocumentTypeHint}
              isLoading={isLoading}
              apiError={apiError}
              result={result}
              safetyReport={safetyReport}
              fileInputRef={fileInputRef}
              resultSectionRef={resultSectionRef}
              onScanImage={handleScanImage}
              onClearScan={handleClearScan}
              onValidationError={(msg) => setApiError(msg)}
              onSaveGuide={addSavedGuide}
              onUpdateGuideNote={updateGuideNote}
              onDeleteGuide={deleteGuide}
              onAddMedication={addActiveMedication}
              onDeleteMedication={deleteActiveMedication}
              onSetDoseStatus={setDoseStatus}
              onUpdateFamilyContact={updateFamilyContact}
              onOpenReader={() => setIsReaderOpen(true)}
              onLoadHistoryItem={handleLoadHistoryItem}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white mt-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs sm:text-sm text-slate-500">
            <p className="font-semibold text-slate-800">
              AksesBaca · Platform Aksesibilitas &amp; Literasi Kesehatan Lansia
            </p>
            <p className="max-w-2xl leading-relaxed">
              Catatan: Data tersimpan lokal pada browser perangkat ini (bukan penyimpanan medis terenkripsi antar-perangkat). Informasi hasil AI bersifat bantu baca dan tidak menggantikan nasihat dokter atau apoteker.
            </p>
          </div>
        </footer>

        <AnimatePresence>
          {isReaderOpen && result && result.is_valid && (
            <DistractionFreeReader
              result={result}
              audio={audio}
              onClose={() => setIsReaderOpen(false)}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {isQuickHelpOpen && (
            <QuickHelpModal
              contact={store.familyContact}
              medications={store.activeMedications}
              onClose={() => setIsQuickHelpOpen(false)}
              onSwitchToCaregiverSetup={() => {
                setIsQuickHelpOpen(false);
                setRole("pendamping");
              }}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
