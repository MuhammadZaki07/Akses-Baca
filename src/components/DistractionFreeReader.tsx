import React, { useEffect } from "react";
import { motion } from "motion/react";
import { ArrowLeft, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { AksesBacaResult } from "../types/aksesbaca";
import type { AudioController } from "../hooks/useAudioController";
import { cleanStepPrefix } from "../services/documentService";
import { AudioSpectrumCanvas } from "./AudioSpectrumCanvas";
import { Button } from "./ui/Primitives";

interface DistractionFreeReaderProps {
  result: AksesBacaResult;
  audio: AudioController;
  onClose: () => void;
}

export const DistractionFreeReader: React.FC<DistractionFreeReaderProps> = ({
  result,
  audio,
  onClose,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const steps = result.aturan_pakai_atau_tindakan.map(cleanStepPrefix).filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Mode Baca Fokus"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 text-slate-900"
    >
      <div className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Button variant="outline" size="md" onClick={onClose}>
            <ArrowLeft className="w-5 h-5 shrink-0" aria-hidden="true" />
            <span>Kembali ke Workspace</span>
          </Button>
          <span className="text-sm font-semibold text-slate-600 hidden sm:inline">
            Mode Baca Fokus Bebas Gangguan
          </span>
        </div>
      </div>

      <article className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-8">
        <div className="space-y-3">
          <p className="text-base font-bold text-indigo-600">{result.kategori}</p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight">
            {result.judul_utama}
          </h1>
        </div>

        <AudioSpectrumCanvas
          text={result.teks_untuk_dibacakan}
          trackId="reader-view-audio"
          controller={audio}
        />

        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-3">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Penjelasan Utama
          </h2>
          <p className="text-xl sm:text-2xl leading-[1.75] text-slate-800">
            {result.kegunaan_atau_inti}
          </p>
        </section>

        {steps.length > 0 && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Langkah / Aturan Pakai</span>
            </h2>
            <ol className="space-y-4">
              {steps.map((step, i) => (
                <li
                  key={i}
                  className="flex items-start gap-4 border-b border-slate-100 last:border-b-0 pb-4 last:pb-0"
                >
                  <span className="shrink-0 w-9 h-9 rounded-lg bg-indigo-600 text-white font-bold text-lg flex items-center justify-center tabular-nums mt-1">
                    {i + 1}
                  </span>
                  <span className="text-xl sm:text-2xl leading-[1.7] text-slate-900 font-medium">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {result.peringatan_penting && (
          <section className="rounded-xl border border-amber-300 bg-amber-50 p-6 sm:p-8 space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold text-amber-900 flex items-center gap-2.5">
              <AlertTriangle className="w-6 h-6 text-amber-600 shrink-0" aria-hidden="true" />
              <span>Peringatan Penting</span>
            </h2>
            <p className="text-xl sm:text-2xl leading-[1.7] text-amber-950 font-medium">
              {result.peringatan_penting}
            </p>
          </section>
        )}
      </article>
    </motion.div>
  );
};
