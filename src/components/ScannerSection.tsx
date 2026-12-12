import React, { useRef, useState } from "react";
import { BookOpen, Camera, FileText, Pill, Trash2, Upload } from "lucide-react";
import type { DocumentTypeHint } from "../types/aksesbaca";
import {
  validateAndPrepareImage,
  type PreparedDocumentImage,
} from "../services/documentService";
import {
  generateBillLetterSampleImage,
  generateGuideBookSampleImage,
  generateMedicineSampleImage,
} from "../utils/sampleCanvas";
import { Button, Card } from "./ui/Primitives";
import { cn } from "../utils/cn";

interface ScannerSectionProps {
  selectedImage: PreparedDocumentImage | null;
  documentTypeHint: DocumentTypeHint;
  onChangeHint: (hint: DocumentTypeHint) => void;
  isLoading: boolean;
  onScanImage: (image: PreparedDocumentImage) => Promise<void>;
  onClear: () => void;
  onValidationError: (msg: string) => void;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
}

const HINT_OPTIONS: Array<{ id: DocumentTypeHint; label: string }> = [
  { id: "auto", label: "Deteksi Otomatis" },
  { id: "Obat & Kesehatan", label: "Obat" },
  { id: "Surat & Dokumen", label: "Surat" },
  { id: "Buku Panduan", label: "Buku Panduan" },
];

export const ScannerSection: React.FC<ScannerSectionProps> = ({
  selectedImage,
  documentTypeHint,
  onChangeHint,
  isLoading,
  onScanImage,
  onClear,
  onValidationError,
  fileInputRef,
}) => {
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const localInputRef = useRef<HTMLInputElement | null>(null);
  const effectiveInputRef = fileInputRef || localInputRef;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const prepared = await validateAndPrepareImage(file);
      await onScanImage(prepared);
    } catch (err) {
      onValidationError(
        err instanceof Error ? err.message : "Gambar tidak valid untuk dipindai."
      );
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={effectiveInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          void handleFile(file);
        }}
        className="sr-only"
        aria-label="Ambil foto atau unggah gambar dokumen"
      />

      <Card className="space-y-5">
        <div className="space-y-2">
          <label className="block text-sm font-semibold text-slate-700">
            Jenis Dokumen
          </label>
          <div className="flex flex-wrap gap-1.5">
            {HINT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeHint(opt.id)}
                aria-pressed={documentTypeHint === opt.id}
                className={cn(
                  "min-h-[38px] px-3 py-1.5 rounded-lg border text-sm font-semibold transition-colors cursor-pointer",
                  documentTypeHint === opt.id
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <Button
          variant="primary"
          size="lg"
          disabled={isLoading}
          onClick={() => effectiveInputRef.current?.click()}
          className="w-full min-h-[58px]"
        >
          <Camera className="w-6 h-6 shrink-0" aria-hidden="true" />
          <span>Ambil Foto / Unggah Gambar</span>
        </Button>

        <p className="text-xs sm:text-sm text-slate-500 text-center">
          Mendukung kamera ponsel serta file JPG, PNG, atau WebP (maks. 10 MB).
        </p>

        {/* Quick 1-Click Canvas Samples */}
        <div className="pt-4 border-t border-slate-200 space-y-2.5">
          <p className="text-sm font-bold text-slate-900">Coba Contoh Cepat (1 Klik):</p>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => void onScanImage(generateMedicineSampleImage())}
              className="min-h-[48px] w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-slate-900 text-sm sm:text-base font-semibold flex items-center gap-3 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span className="w-8 h-8 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0">
                <Pill className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>Contoh Kemasan Obat</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void onScanImage(generateBillLetterSampleImage())}
              className="min-h-[48px] w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-slate-900 text-sm sm:text-base font-semibold flex items-center gap-3 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span className="w-8 h-8 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>Contoh Surat Tagihan</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => void onScanImage(generateGuideBookSampleImage())}
              className="min-h-[48px] w-full px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-slate-900 text-sm sm:text-base font-semibold flex items-center gap-3 transition-colors cursor-pointer disabled:opacity-50"
            >
              <span className="w-8 h-8 rounded-md bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>Contoh Buku Panduan</span>
            </button>
          </div>
        </div>
      </Card>

      {/* Preview & Dropzone */}
      <Card
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFile(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "space-y-3 transition-colors",
          isDragging && "border-indigo-600 bg-indigo-50/40"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-bold text-slate-900">Pratinjau Gambar</span>
          {selectedImage && (
            <Button variant="ghost" size="sm" onClick={onClear}>
              <Trash2 className="w-4 h-4 text-red-600" aria-hidden="true" />
              <span className="text-red-600">Hapus</span>
            </Button>
          )}
        </div>

        {selectedImage ? (
          <div className="space-y-2">
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <img
                src={selectedImage.dataUrl}
                alt={`Pratinjau ${selectedImage.label}`}
                className="w-full h-auto max-h-[300px] object-contain mx-auto"
              />
            </div>
            <p className="text-xs sm:text-sm text-slate-500 font-medium truncate">
              {selectedImage.label}
            </p>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => effectiveInputRef.current?.click()}
            className="w-full min-h-[150px] rounded-lg border border-dashed border-slate-300 hover:border-indigo-400 hover:bg-slate-50 flex flex-col items-center justify-center gap-2 p-5 text-center transition-colors cursor-pointer"
          >
            <Upload className="w-6 h-6 text-slate-400" aria-hidden="true" />
            <span className="text-sm sm:text-base font-semibold text-slate-800">
              Belum ada foto dipilih
            </span>
            <span className="text-xs sm:text-sm text-slate-500">
              Ketuk di sini atau seret foto ke area ini
            </span>
          </button>
        )}
      </Card>
    </div>
  );
};
