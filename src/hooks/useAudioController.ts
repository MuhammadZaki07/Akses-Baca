import { useCallback, useEffect, useRef, useState } from "react";
import {
  selectStrictIndonesianVoice,
  synthesizeIndonesianSpeech,
} from "../services/ttsService";

export type AudioStatus = "idle" | "loading" | "playing" | "paused";

export interface AudioController {
  status: AudioStatus;
  activeTrackId: string | null;
  engineLabel: string;
  errorMessage: string | null;
  volume: number;
  analyserNode: AnalyserNode | null;
  fallbackEnergyRef: React.MutableRefObject<number>;
  play: (text: string, trackId?: string) => Promise<void>;
  pause: () => void;
  resume: () => Promise<void>;
  stop: () => void;
  replay: () => Promise<void>;
  setVolume: (vol: number) => void;
}

export function useAudioController(
  initialVolume = 1,
  onVolumePersist?: (vol: number) => void
): AudioController {
  const [status, setStatus] = useState<AudioStatus>("idle");
  const [activeTrackId, setActiveTrackId] = useState<string | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>("Gemini TTS (Bahasa Indonesia)");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [volume, setVolumeState] = useState<number>(initialVolume);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const usingFallbackRef = useRef<boolean>(false);
  const lastTextRef = useRef<string>("");
  const lastTrackRef = useRef<string>("main");
  const requestCounterRef = useRef<number>(0);
  const fallbackEnergyRef = useRef<number>(0);

  useEffect(() => {
    setVolumeState(initialVolume);
    if (audioRef.current) {
      audioRef.current.volume = initialVolume;
    }
  }, [initialVolume]);

  const setVolume = useCallback(
    (vol: number) => {
      const clamped = Math.min(1, Math.max(0, vol));
      setVolumeState(clamped);
      if (audioRef.current) {
        audioRef.current.volume = clamped;
      }
      onVolumePersist?.(clamped);
    },
    [onVolumePersist]
  );

  const stop = useCallback(() => {
    requestCounterRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    usingFallbackRef.current = false;
    fallbackEnergyRef.current = 0;
    setStatus("idle");
    setActiveTrackId(null);
  }, []);

  const ensureAnalyserConnected = useCallback(async (audioEl: HTMLAudioElement) => {
    if (typeof window === "undefined") return;
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === "suspended") {
      await audioCtxRef.current.resume();
    }
    if (!sourceNodeRef.current) {
      sourceNodeRef.current = audioCtxRef.current.createMediaElementSource(audioEl);
      analyserRef.current = audioCtxRef.current.createAnalyser();
      analyserRef.current.fftSize = 128;
      analyserRef.current.smoothingTimeConstant = 0.78;
      sourceNodeRef.current.connect(analyserRef.current);
      analyserRef.current.connect(audioCtxRef.current.destination);
    }
  }, []);

  const speakWithFallback = useCallback(
    (text: string, trackId: string) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setErrorMessage("Perangkat ini tidak mendukung fitur pembacaan suara.");
        setStatus("idle");
        setActiveTrackId(null);
        return;
      }

      window.speechSynthesis.cancel();
      usingFallbackRef.current = true;
      setEngineLabel("Browser Speech (id-ID)");

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "id-ID";
      utterance.rate = 0.92;
      utterance.pitch = 1.0;
      utterance.volume = volume;

      const voice = selectStrictIndonesianVoice();
      if (voice) {
        utterance.voice = voice;
      }

      utterance.onstart = () => {
        fallbackEnergyRef.current = 0.7;
        setStatus("playing");
        setActiveTrackId(trackId);
      };
      utterance.onboundary = () => {
        fallbackEnergyRef.current = 0.95;
      };
      utterance.onpause = () => {
        fallbackEnergyRef.current = 0;
        setStatus("paused");
      };
      utterance.onresume = () => {
        fallbackEnergyRef.current = 0.7;
        setStatus("playing");
      };
      utterance.onend = () => {
        fallbackEnergyRef.current = 0;
        setStatus("idle");
        setActiveTrackId(null);
      };
      utterance.onerror = () => {
        fallbackEnergyRef.current = 0;
        setStatus("idle");
        setActiveTrackId(null);
      };

      setStatus("playing");
      setActiveTrackId(trackId);
      fallbackEnergyRef.current = 0.7;
      window.speechSynthesis.speak(utterance);
    },
    [volume]
  );

  const playDataUrl = useCallback(
    async (dataUrl: string, trackId: string) => {
      usingFallbackRef.current = false;
      setEngineLabel("Gemini TTS (Bahasa Indonesia)");

      if (!audioRef.current) {
        audioRef.current = new Audio();
      }
      const audio = audioRef.current;
      audio.src = dataUrl;
      audio.volume = volume;
      audio.playbackRate = 0.97;

      try {
        await ensureAnalyserConnected(audio);
      } catch {
        // Continue playback even if analyser connection is restricted
      }

      audio.onended = () => {
        setStatus("idle");
        setActiveTrackId(null);
      };
      audio.onerror = () => {
        setErrorMessage("Terjadi kesalahan saat memutar audio.");
        setStatus("idle");
        setActiveTrackId(null);
      };

      await audio.play();
      setStatus("playing");
      setActiveTrackId(trackId);
    },
    [ensureAnalyserConnected, volume]
  );

  const play = useCallback(
    async (text: string, trackId = "main") => {
      const clean = text.trim();
      if (!clean) return;

      setErrorMessage(null);
      stop();

      const reqId = ++requestCounterRef.current;
      lastTextRef.current = clean;
      lastTrackRef.current = trackId;
      setActiveTrackId(trackId);
      setStatus("loading");

      const cached = cacheRef.current.get(clean);
      if (cached) {
        try {
          await playDataUrl(cached, trackId);
          return;
        } catch {
          // Proceed to fallback below
        }
      }

      try {
        const tts = await synthesizeIndonesianSpeech(clean);
        if (reqId !== requestCounterRef.current) return;

        const dataUrl = `data:${tts.mimeType};base64,${tts.audioBase64}`;
        cacheRef.current.set(clean, dataUrl);
        await playDataUrl(dataUrl, trackId);
      } catch {
        if (reqId !== requestCounterRef.current) return;
        speakWithFallback(clean, trackId);
      }
    },
    [playDataUrl, speakWithFallback, stop]
  );

  const pause = useCallback(() => {
    if (status !== "playing") return;
    if (usingFallbackRef.current && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.pause();
    } else if (audioRef.current) {
      audioRef.current.pause();
    }
    fallbackEnergyRef.current = 0;
    setStatus("paused");
  }, [status]);

  const resume = useCallback(async () => {
    if (status !== "paused") return;
    if (usingFallbackRef.current && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.resume();
      fallbackEnergyRef.current = 0.7;
      setStatus("playing");
    } else if (audioRef.current) {
      await audioRef.current.play();
      setStatus("playing");
    }
  }, [status]);

  const replay = useCallback(async () => {
    if (!lastTextRef.current) return;
    await play(lastTextRef.current, lastTrackRef.current);
  }, [play]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    status,
    activeTrackId,
    engineLabel,
    errorMessage,
    volume,
    analyserNode: analyserRef.current,
    fallbackEnergyRef,
    play,
    pause,
    resume,
    stop,
    replay,
    setVolume,
  };
}
