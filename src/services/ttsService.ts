export interface TtsAudioResponse {
  audioBase64: string;
  mimeType: string;
}

export async function synthesizeIndonesianSpeech(text: string): Promise<TtsAudioResponse> {
  const response = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(
      typeof err?.error === "string" ? err.error : "Layanan TTS Gemini belum tersedia."
    );
  }

  const data = (await response.json()) as Partial<TtsAudioResponse>;
  if (!data.audioBase64) {
    throw new Error("Data audio tidak ditemukan.");
  }

  return {
    audioBase64: data.audioBase64,
    mimeType: data.mimeType || "audio/wav",
  };
}

export function selectStrictIndonesianVoice(): SpeechSynthesisVoice | undefined {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return undefined;
  }
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "id-ID") ||
    voices.find((v) => v.lang.toLowerCase() === "id-id") ||
    voices.find((v) => v.name.toLowerCase().includes("indonesia"))
  );
}
