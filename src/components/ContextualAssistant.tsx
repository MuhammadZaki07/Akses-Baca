import React, { useEffect, useState } from "react";
import { Loader2, MessageSquare, Send, Volume2, Square } from "lucide-react";
import type { AksesBacaResult } from "../types/aksesbaca";
import type { AudioController } from "../hooks/useAudioController";
import { askAboutDocument } from "../services/aiAssistantService";
import { Button, Card, Input } from "./ui/Primitives";

interface ContextualAssistantProps {
  documentResult: AksesBacaResult;
  audio: AudioController;
}

interface QaMessage {
  id: string;
  question: string;
  answer: string;
}

function getFallbackQuickQuestions(kategori: string): string[] {
  if (kategori === "Obat & Kesehatan") {
    return [
      "Boleh diminum sebelum makan?",
      "Apa efek samping yang perlu diperhatikan?",
      "Bagaimana aturan penyimpanannya?",
    ];
  }
  if (kategori === "Surat & Dokumen") {
    return [
      "Kapan batas waktu pembayarannya?",
      "Dokumen apa yang harus disiapkan?",
      "Apa yang harus saya lakukan selanjutnya?",
    ];
  }
  if (kategori === "Buku Panduan") {
    return [
      "Apa langkah pertama?",
      "Bagaimana cara menggunakan alat ini?",
      "Apa yang harus dihindari?",
    ];
  }
  return [
    "Apa inti utama dari dokumen ini?",
    "Langkah apa yang perlu dilakukan?",
    "Apakah ada batas waktu atau peringatan?",
  ];
}

export const ContextualAssistant: React.FC<ContextualAssistantProps> = ({
  documentResult,
  audio,
}) => {
  const [questionInput, setQuestionInput] = useState<string>("");
  const [isAsking, setIsAsking] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [qaHistory, setQaHistory] = useState<QaMessage[]>([]);

  // Reset conversation cleanly when switching to a different scanned document
  useEffect(() => {
    setQaHistory([]);
    setQuestionInput("");
    setErrorMsg(null);
  }, [documentResult.judul_utama, documentResult.ocr_raw_text]);

  const quickQuestions =
    documentResult.quick_questions && documentResult.quick_questions.length > 0
      ? documentResult.quick_questions
      : getFallbackQuickQuestions(documentResult.kategori);

  const submitQuestion = async (q: string) => {
    const clean = q.trim();
    if (!clean || isAsking) return;

    setIsAsking(true);
    setErrorMsg(null);

    try {
      const answer = await askAboutDocument(clean, documentResult);
      setQaHistory((prev) => [
        { id: `qa-${Date.now()}`, question: clean, answer },
        ...prev,
      ]);
      setQuestionInput("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Gagal memperoleh jawaban dari asisten dokumen."
      );
    } finally {
      setIsAsking(false);
    }
  };

  return (
    <Card className="space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
          <MessageSquare className="w-5 h-5" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Tanya Seputar Dokumen Ini
          </h3>
          <p className="text-sm text-slate-600">
            Pilih pertanyaan cepat atau ketik pertanyaan Anda. Jawaban hanya merujuk pada isi dokumen di atas.
          </p>
        </div>
      </div>

      {/* 3 Quick Question Buttons */}
      <div className="flex flex-wrap gap-2">
        {quickQuestions.map((q, idx) => (
          <button
            key={idx}
            type="button"
            disabled={isAsking}
            onClick={() => void submitQuestion(q)}
            className="min-h-[42px] rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 px-3.5 py-2 text-left text-sm font-medium text-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Manual Question Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuestion(questionInput);
        }}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <Input
          value={questionInput}
          onChange={(e) => setQuestionInput(e.target.value)}
          placeholder="Tulis pertanyaan Anda tentang isi dokumen ini..."
          aria-label="Pertanyaan tentang dokumen ini"
          disabled={isAsking}
        />
        <Button type="submit" disabled={isAsking || !questionInput.trim()} size="md">
          {isAsking ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              <span>Menjawab...</span>
            </>
          ) : (
            <>
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Tanyakan</span>
            </>
          )}
        </Button>
      </form>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
        >
          {errorMsg}
        </div>
      )}

      {/* Answers Feed */}
      {qaHistory.length > 0 && (
        <div className="space-y-3 pt-2 border-t border-slate-200">
          {qaHistory.map((item) => {
            const trackId = `qa-audio-${item.id}`;
            const isPlaying =
              audio.activeTrackId === trackId && audio.status === "playing";
            const isLoadingAudio =
              audio.activeTrackId === trackId && audio.status === "loading";

            return (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5"
              >
                <p className="text-sm font-bold text-indigo-700">
                  Pertanyaan: {item.question}
                </p>
                <p className="text-base leading-relaxed text-slate-800">
                  {item.answer}
                </p>
                <div>
                  {isPlaying ? (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={audio.stop}
                    >
                      <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                      <span>Hentikan Suara</span>
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={isLoadingAudio}
                      onClick={() => void audio.play(item.answer, trackId)}
                    >
                      {isLoadingAudio ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-4 h-4" aria-hidden="true" />
                      )}
                      <span>Bacakan Jawaban</span>
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
};
