import React, { useEffect, useRef } from "react";
import { Loader2, Pause, Play, RotateCcw, Square, Volume2, VolumeX } from "lucide-react";
import type { AudioController, AudioStatus } from "../hooks/useAudioController";
import { Button } from "./ui/Primitives";
import { cn } from "../utils/cn";

interface AudioSpectrumCanvasProps {
  text: string;
  trackId: string;
  controller: AudioController;
  compact?: boolean;
}

export const AudioSpectrumCanvas: React.FC<AudioSpectrumCanvasProps> = ({
  text,
  trackId,
  controller,
  compact = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const smoothedBarsRef = useRef<number[]>(Array.from({ length: 32 }, () => 0));

  const isThisTrack = controller.activeTrackId === trackId;
  const effectiveStatus: AudioStatus = isThisTrack ? controller.status : "idle";
  const isPlaying = effectiveStatus === "playing";
  const isPaused = effectiveStatus === "paused";
  const isLoading = effectiveStatus === "loading";

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const barCount = 32;
    const freqData = controller.analyserNode
      ? new Uint8Array(controller.analyserNode.frequencyBinCount)
      : null;

    const resizeCanvas = () => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(container);

    const drawFrame = () => {
      const rect = container.getBoundingClientRect();
      const width = rect.width;
      const height = rect.height;
      ctx.clearRect(0, 0, width, height);

      const centerY = height / 2;

      if (!isPlaying && !isPaused) {
        // Calm idle baseline
        ctx.save();
        ctx.strokeStyle = "#CBD5E1";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, centerY);
        ctx.lineTo(Math.max(12, width - 12), centerY);
        ctx.stroke();
        ctx.restore();
        smoothedBarsRef.current.fill(0);
        return;
      }

      if (isPlaying && controller.analyserNode && freqData) {
        controller.analyserNode.getByteFrequencyData(freqData);
      }

      // Decay speechSynthesis boundary energy naturally
      if (isPlaying && controller.fallbackEnergyRef.current > 0.15) {
        controller.fallbackEnergyRef.current *= 0.94;
      }

      const paddingX = 12;
      const usableW = Math.max(40, width - paddingX * 2);
      const slotW = usableW / barCount;
      const barW = Math.max(3, Math.min(8, slotW * 0.56));
      const maxBarHeight = height * 0.78;

      const grad = ctx.createLinearGradient(0, height * 0.1, 0, height * 0.9);
      grad.addColorStop(0, "#6366F1"); // Indigo-500
      grad.addColorStop(1, "#8B5CF6"); // Violet-500

      ctx.save();
      ctx.fillStyle = isPaused ? "#94A3B8" : grad;
      if (isPlaying) {
        ctx.shadowColor = "rgba(99, 102, 241, 0.45)";
        ctx.shadowBlur = 10;
      }

      for (let i = 0; i < barCount; i++) {
        let targetNorm = 0.08;
        if (isPlaying) {
          if (controller.analyserNode && freqData) {
            const bin = Math.min(
              freqData.length - 1,
              Math.floor((i / barCount) * Math.min(freqData.length, 28))
            );
            const raw = (freqData[bin] ?? 0) / 255;
            if (raw > 0.01) {
              targetNorm = Math.max(0.1, raw);
            } else {
              // Gentle envelope if audio output has brief silence
              targetNorm = Math.max(0.08, controller.fallbackEnergyRef.current * 0.45);
            }
          } else {
            const energy = controller.fallbackEnergyRef.current;
            const envelope = 1 - Math.abs(i - barCount / 2) / (barCount * 0.62);
            targetNorm = Math.max(0.1, energy * Math.max(0.25, envelope));
          }
          smoothedBarsRef.current[i] =
            smoothedBarsRef.current[i] * 0.65 + targetNorm * 0.35;
        } else if (isPaused) {
          // Freeze smoothly at current damped amplitude
          smoothedBarsRef.current[i] = Math.max(
            0.12,
            smoothedBarsRef.current[i] * 0.96
          );
        }

        const barH = Math.max(4, smoothedBarsRef.current[i] * maxBarHeight);
        const x = paddingX + i * slotW + (slotW - barW) / 2;
        const y = centerY - barH / 2;
        const radius = Math.min(barW / 2, 4);

        ctx.beginPath();
        ctx.roundRect(x, y, barW, barH, radius);
        ctx.fill();
      }

      ctx.restore();

      if (isPlaying) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();
    if (isPlaying) {
      rafId = requestAnimationFrame(drawFrame);
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [controller.analyserNode, controller.fallbackEnergyRef, isPaused, isPlaying]);

  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3.5",
        compact && "p-3.5 space-y-3"
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {effectiveStatus === "idle" || effectiveStatus === "loading" ? (
            <Button
              variant="primary"
              size={compact ? "md" : "lg"}
              onClick={() => void controller.play(text, trackId)}
              disabled={isLoading || !text.trim()}
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin shrink-0" aria-hidden="true" />
                  <span>Menyiapkan Suara...</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>Bacakan Suara</span>
                </>
              )}
            </Button>
          ) : effectiveStatus === "playing" ? (
            <Button
              variant="outline"
              size={compact ? "md" : "lg"}
              onClick={controller.pause}
              className="border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
            >
              <Pause className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Jeda</span>
            </Button>
          ) : (
            <Button
              variant="primary"
              size={compact ? "md" : "lg"}
              onClick={() => void controller.resume()}
            >
              <Play className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>Lanjutkan</span>
            </Button>
          )}

          <Button
            variant="outline"
            size={compact ? "md" : "lg"}
            onClick={controller.stop}
            disabled={effectiveStatus === "idle"}
          >
            <Square className="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
            <span>Hentikan</span>
          </Button>

          <Button
            variant="ghost"
            size={compact ? "md" : "lg"}
            onClick={() => void controller.play(text, trackId)}
            disabled={isLoading || !text.trim()}
            aria-label="Putar ulang suara dari awal"
          >
            <RotateCcw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Ulangi</span>
          </Button>
        </div>

        {/* Volume & Status */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => controller.setVolume(controller.volume > 0 ? 0 : 1)}
            aria-label={controller.volume === 0 ? "Aktifkan suara" : "Bisukan suara"}
            className="min-h-[38px] min-w-[38px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center cursor-pointer"
          >
            {controller.volume === 0 ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.1}
            value={controller.volume}
            onChange={(e) => controller.setVolume(Number(e.target.value))}
            aria-label="Volume suara"
            className="w-24 accent-indigo-600 cursor-pointer"
          />
        </div>
      </div>

      {/* HTML5 Canvas Spectrum */}
      <div
        ref={containerRef}
        aria-label="Visualisasi spektrum audio"
        className="h-14 w-full rounded-lg border border-slate-200 bg-white overflow-hidden"
      >
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-slate-500">
        <span>
          {isPlaying
            ? `Sedang diputar · ${controller.engineLabel}`
            : isPaused
              ? "Audio dijeda · Tekan Lanjutkan untuk meneruskan"
              : isLoading
                ? "Memproses suara bahasa Indonesia..."
                : "Siap dibacakan dalam bahasa Indonesia (kecepatan ramah lansia)"}
        </span>
        {controller.errorMessage && (
          <span className="text-red-600 font-semibold">{controller.errorMessage}</span>
        )}
      </div>
    </div>
  );
};
