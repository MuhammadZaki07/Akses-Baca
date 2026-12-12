import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ANALYZE_SYSTEM_INSTRUCTION =
  "Kamu adalah 'AksesBaca', asisten aksesibilitas visual dan literasi kesehatan digital untuk lansia Indonesia. Tugasmu menganalisis foto kemasan obat, etiket resep, surat/dokumen administratif, atau buku panduan alat. Pisahkan secara jujur: (1) ocr_raw_text berisi teks yang benar-benar terlihat di gambar, (2) ringkasan bahasa Indonesia sehari-hari yang sangat sederhana dan hangat, serta (3) active_ingredients dan verified_source berdasarkan kemasan/dokumen. Jangan pernah mengarang dosis baru, diagnosis medis, interaksi obat yang tidak tercantum, atau menyatakan kombinasi obat pasti aman. Pada aturan_pakai_atau_tindakan, tulis tiap poin langsung tanpa nomor urut atau bullet. Pada quick_questions, buat tepat 3 pertanyaan singkat berbahasa Indonesia yang relevan dengan isi dokumen tersebut. Jika gambar buram atau bukan dokumen/kemasan, set is_valid ke false dan minta foto ulang dengan ramah.";

const ASK_SYSTEM_INSTRUCTION =
  "Kamu adalah asisten dokumen 'AksesBaca' untuk lansia Indonesia. Jawablah pertanyaan pengguna HANYA berdasarkan konteks dokumen yang diberikan. Gunakan bahasa Indonesia sehari-hari yang hangat, sederhana, dan jelas tanpa istilah medis/teknis yang rumit. DILARANG mengarang informasi yang tidak ada di dokumen, dilarang memberi diagnosis medis baru, dan dilarang menyatakan kombinasi obat pasti aman. Jika informasi yang ditanyakan tidak tercantum di dokumen, akui secara jujur dan sarankan bertanya kepada dokter, apoteker, atau instansi penerbit dokumen.";

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
]);

interface AnalyzeRequestBody {
  imageBase64?: string;
  mimeType?: string;
  documentTypeHint?: string;
}

interface AskRequestBody {
  question?: string;
  documentContext?: Record<string, unknown>;
}

interface TtsRequestBody {
  text?: string;
}

interface AksesBacaResult {
  is_valid: boolean;
  error_message: string;
  kategori: string;
  judul_utama: string;
  ocr_raw_text: string;
  kegunaan_atau_inti: string;
  aturan_pakai_atau_tindakan: string[];
  peringatan_penting: string;
  teks_untuk_dibacakan: string;
  active_ingredients: string[];
  verified_source: string;
  safety_notes: string;
  quick_questions: string[];
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum tersedia di konfigurasi server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function getTtsGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY belum tersedia di konfigurasi server.");
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function sanitizeStepText(step: string): string {
  return step.replace(/^(?:\d+[.)]\s*|[-*•]\s*)+/, "").replace(/^[\d.\-*\s]+/, "").trim();
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "15mb" }));

  app.post("/api/analyze", async (req, res) => {
    try {
      const body = req.body as AnalyzeRequestBody;
      const rawImage = typeof body?.imageBase64 === "string" ? body.imageBase64.trim() : "";
      const rawMime =
        typeof body?.mimeType === "string" ? body.mimeType.trim().toLowerCase() : "image/jpeg";
      const typeHint =
        typeof body?.documentTypeHint === "string" && body.documentTypeHint !== "auto"
          ? body.documentTypeHint
          : "";

      if (!rawImage) {
        res.status(400).json({
          error: "Gambar belum diterima. Silakan pilih atau ambil foto terlebih dahulu.",
        });
        return;
      }

      const normalizedMime = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
      if (!ALLOWED_MIME_TYPES.has(normalizedMime)) {
        res.status(400).json({
          error: "Format gambar belum didukung. Gunakan foto JPG, PNG, atau WebP.",
        });
        return;
      }

      const base64Data = rawImage.includes(",") ? rawImage.split(",")[1] ?? "" : rawImage;
      if (!base64Data) {
        res.status(400).json({
          error: "Data gambar tidak valid. Mohon unggah ulang foto Anda.",
        });
        return;
      }

      const ai = getGeminiClient();
      const promptHint = typeHint
        ? `Pengguna memilih jenis dokumen "${typeHint}". `
        : "";

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: normalizedMime,
                data: base64Data,
              },
            },
            {
              text: `${promptHint}Ekstrak teks OCR yang terlihat secara apa adanya, lalu jelaskan isi gambar ini dengan bahasa Indonesia yang hangat, sederhana, dan mudah dipahami lansia.`,
            },
          ],
        },
        config: {
          systemInstruction: ANALYZE_SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              is_valid: {
                type: Type.BOOLEAN,
                description:
                  "Bernilai true jika gambar jelas dan memuat kemasan obat, etiket resep, surat/dokumen, atau buku panduan; bernilai false jika gambar buram, terlalu gelap, atau tidak memuat informasi teks.",
              },
              error_message: {
                type: Type.STRING,
                description:
                  "Pesan ramah bahasa Indonesia meminta foto ulang jika is_valid false. Kosongkan jika true.",
              },
              kategori: {
                type: Type.STRING,
                description:
                  'Pilih persis satu: "Obat & Kesehatan", "Surat & Dokumen", "Buku Panduan", atau "Lainnya".',
                enum: ["Obat & Kesehatan", "Surat & Dokumen", "Buku Panduan", "Lainnya"],
              },
              judul_utama: {
                type: Type.STRING,
                description: "Nama obat, judul surat, atau nama perangkat buku panduan.",
              },
              ocr_raw_text: {
                type: Type.STRING,
                description:
                  "Transkripsi teks mentah yang terbaca di gambar secara faktual tanpa ditambahkan tafsiran.",
              },
              kegunaan_atau_inti: {
                type: Type.STRING,
                description:
                  "Penjelasan sederhana bahasa Indonesia sehari-hari tentang kegunaan obat, inti surat, atau fungsi utama alat.",
              },
              aturan_pakai_atau_tindakan: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  "Daftar langkah praktis yang perlu dilakukan tanpa diawali angka atau bullet.",
              },
              peringatan_penting: {
                type: Type.STRING,
                description:
                  "Peringatan keselamatan, efek samping yang tertulis, tenggat waktu, atau pantangan penting dari dokumen.",
              },
              teks_untuk_dibacakan: {
                type: Type.STRING,
                description:
                  "Naskah utuh yang hangat, tenang, dan enak didengar saat dibacakan untuk orang tua.",
              },
              active_ingredients: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  "Daftar zat aktif obat yang tertera pada kemasan/etiket (misal ['Paracetamol']). Kosongkan [] jika bukan obat atau zat aktif tidak tercantum.",
              },
              verified_source: {
                type: Type.STRING,
                description:
                  "Sumber informasi yang tercantum pada gambar (misal 'Etiket Apotek Keluarga Sehat', 'Kemasan Obat Resmi', atau 'Surat Perumda Tirta Mandiri').",
              },
              safety_notes: {
                type: Type.STRING,
                description:
                  "Catatan keselamatan atau penyimpanan faktual yang tertulis langsung pada kemasan/dokumen.",
              },
              quick_questions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  "Tepat 3 pertanyaan singkat yang relevan bagi lansia seputar dokumen ini.",
              },
            },
            required: [
              "is_valid",
              "error_message",
              "kategori",
              "judul_utama",
              "ocr_raw_text",
              "kegunaan_atau_inti",
              "aturan_pakai_atau_tindakan",
              "peringatan_penting",
              "teks_untuk_dibacakan",
              "active_ingredients",
              "verified_source",
              "safety_notes",
              "quick_questions",
            ],
          },
        },
      });

      const jsonStr = (response.text ?? "").trim();
      if (!jsonStr) {
        res.status(502).json({
          error: "Asisten tidak menerima hasil pembacaan dari layanan AI. Silakan coba lagi.",
        });
        return;
      }

      const parsed = JSON.parse(jsonStr) as AksesBacaResult;
      if (Array.isArray(parsed.aturan_pakai_atau_tindakan)) {
        parsed.aturan_pakai_atau_tindakan = parsed.aturan_pakai_atau_tindakan
          .map((item) => sanitizeStepText(String(item ?? "")))
          .filter(Boolean);
      } else {
        parsed.aturan_pakai_atau_tindakan = [];
      }

      parsed.active_ingredients = Array.isArray(parsed.active_ingredients)
        ? parsed.active_ingredients.map((s) => String(s ?? "").trim()).filter(Boolean)
        : [];
      parsed.quick_questions = Array.isArray(parsed.quick_questions)
        ? parsed.quick_questions.map((s) => String(s ?? "").trim()).filter(Boolean).slice(0, 3)
        : [];

      res.json(parsed);
    } catch (error) {
      console.error("Error /api/analyze:", error);
      const message =
        error instanceof Error ? error.message : "Terjadi kesalahan saat menganalisis gambar.";
      const status =
        message.includes("PERMISSION_DENIED") || message.includes("API_KEY_INVALID")
          ? 403
          : message.includes("RESOURCE_EXHAUSTED")
            ? 429
            : 500;
      res.status(status).json({
        error: `Maaf, gambar belum dapat diproses saat ini. (${message})`,
      });
    }
  });

  app.post("/api/ask", async (req, res) => {
    try {
      const body = req.body as AskRequestBody;
      const question = typeof body?.question === "string" ? body.question.trim() : "";
      const docContext = body?.documentContext;

      if (!question) {
        res.status(400).json({ error: "Pertanyaan tidak boleh kosong." });
        return;
      }
      if (!docContext || typeof docContext !== "object") {
        res.status(400).json({ error: "Konteks dokumen tidak tersedia." });
        return;
      }

      const ai = getGeminiClient();
      const contextText = JSON.stringify(docContext, null, 2);

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Konteks dokumen yang sedang dibaca:\n${contextText}\n\nPertanyaan pengguna:\n"${question}"\n\nBerikan jawaban singkat, hangat, dan mudah dipahami lansia dalam bahasa Indonesia. Jika informasi tidak ada dalam konteks dokumen di atas, katakan dengan jujur bahwa informasi tersebut tidak tercantum pada dokumen.`,
        config: {
          systemInstruction: ASK_SYSTEM_INSTRUCTION,
        },
      });

      const answer = (response.text ?? "").trim();
      if (!answer) {
        res.status(502).json({ error: "Asisten tidak mengembalikan jawaban." });
        return;
      }

      res.json({ answer });
    } catch (error) {
      console.error("Error /api/ask:", error);
      const message =
        error instanceof Error ? error.message : "Gagal menjawab pertanyaan dokumen.";
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/tts", async (req, res) => {
    try {
      const body = req.body as TtsRequestBody;
      const rawText = typeof body?.text === "string" ? body.text.trim() : "";

      if (!rawText) {
        res.status(400).json({ error: "Teks yang akan dibacakan tidak boleh kosong." });
        return;
      }

      const boundedText = rawText.slice(0, 1800);
      const ttsAi = getTtsGeminiClient();

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: boundedText,
                speechMetadata: {
                  style:
                    "Bacakan dalam bahasa Indonesia yang fasih, hangat, tenang, pelan, dan sangat jelas untuk pendengar lansia",
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        res.status(502).json({
          error: "Layanan suara Gemini tidak mengembalikan data audio.",
        });
        return;
      }

      res.json({
        audioBase64: base64Audio,
        mimeType: "audio/wav",
      });
    } catch (error) {
      console.error("Error /api/tts:", error);
      const message =
        error instanceof Error ? error.message : "Gagal membuat suara bahasa Indonesia.";
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AksesBaca server running on http://localhost:${PORT}`);
  });
}

startServer();
