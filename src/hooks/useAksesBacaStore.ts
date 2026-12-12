import { useCallback, useEffect, useState } from "react";
import type {
  ActiveMedication,
  AksesBacaResult,
  AksesBacaStoreState,
  DoseStatus,
  FamilyContactConfig,
  SafetyCheckReport,
  SavedGuideItem,
  ScanHistoryItem,
  TextScale,
  TimeSlot,
  UserRole,
} from "../types/aksesbaca";
import {
  loadStoreState,
  saveStoreState,
  subscribeToStoreSync,
} from "../services/storageService";
import { upsertDoseStatus } from "../services/medicationService";
import { getTodayDateKey } from "../utils/dateUtils";

export function useAksesBacaStore() {
  const [state, setState] = useState<AksesBacaStoreState>(() => loadStoreState());

  useEffect(() => {
    document.documentElement.dataset.textScale = state.textScale;
  }, [state.textScale]);

  useEffect(() => {
    return subscribeToStoreSync((next) => {
      setState(next);
    });
  }, []);

  const updateState = useCallback(
    (updater: (prev: AksesBacaStoreState) => AksesBacaStoreState) => {
      setState((prev) => {
        const next = updater(prev);
        return saveStoreState(next);
      });
    },
    []
  );

  const setRole = useCallback(
    (role: UserRole) => {
      updateState((prev) => ({ ...prev, role }));
    },
    [updateState]
  );

  const setTextScale = useCallback(
    (textScale: TextScale) => {
      updateState((prev) => ({ ...prev, textScale }));
    },
    [updateState]
  );

  const setTtsVolume = useCallback(
    (ttsVolume: number) => {
      const clamped = Math.min(1, Math.max(0, ttsVolume));
      updateState((prev) => ({ ...prev, ttsVolume: clamped }));
    },
    [updateState]
  );

  const recordScan = useCallback(
    (
      sourceLabel: string,
      result: AksesBacaResult,
      safetyReport?: SafetyCheckReport | null,
      imageDataUrl?: string
    ) => {
      updateState((prev) => {
        const entry: ScanHistoryItem = {
          id: `scan-${Date.now()}`,
          scannedAt: new Date().toISOString(),
          scannedByRole: prev.role,
          sourceLabel,
          imageDataUrl,
          result,
          safetyReport: safetyReport ?? undefined,
        };
        return {
          ...prev,
          scanHistory: [entry, ...prev.scanHistory].slice(0, 20),
        };
      });
    },
    [updateState]
  );

  const addSavedGuide = useCallback(
    (scan: AksesBacaResult, caregiverNote: string) => {
      updateState((prev) => {
        const cleanNote = caregiverNote.trim();
        const spokenWithNote = cleanNote
          ? `${scan.teks_untuk_dibacakan} Catatan tambahan keluarga: ${cleanNote}`
          : scan.teks_untuk_dibacakan;

        const nextGuide: SavedGuideItem = {
          id: `guide-${Date.now()}`,
          kategori: scan.kategori,
          judul_utama: scan.judul_utama,
          kegunaan_atau_inti: scan.kegunaan_atau_inti,
          aturan_pakai_atau_tindakan: scan.aturan_pakai_atau_tindakan,
          peringatan_penting: scan.peringatan_penting,
          teks_untuk_dibacakan: spokenWithNote,
          catatan_pendamping: cleanNote,
          active_ingredients: scan.active_ingredients ?? [],
          verified_source: scan.verified_source || "Hasil pemindaian dokumen",
          updatedAt: new Date().toISOString(),
        };

        return {
          ...prev,
          savedGuides: [nextGuide, ...prev.savedGuides],
        };
      });
    },
    [updateState]
  );

  const updateGuideNote = useCallback(
    (id: string, note: string) => {
      updateState((prev) => {
        const cleanNote = note.trim();
        return {
          ...prev,
          savedGuides: prev.savedGuides.map((g) => {
            if (g.id !== id) return g;
            const baseSpeech =
              g.teks_untuk_dibacakan.split(" Catatan tambahan keluarga:")[0] ??
              g.teks_untuk_dibacakan;
            return {
              ...g,
              catatan_pendamping: cleanNote,
              teks_untuk_dibacakan: cleanNote
                ? `${baseSpeech} Catatan tambahan keluarga: ${cleanNote}`
                : baseSpeech,
              updatedAt: new Date().toISOString(),
            };
          }),
        };
      });
    },
    [updateState]
  );

  const deleteGuide = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        savedGuides: prev.savedGuides.filter((g) => g.id !== id),
      }));
    },
    [updateState]
  );

  const addActiveMedication = useCallback(
    (medication: ActiveMedication) => {
      updateState((prev) => ({
        ...prev,
        activeMedications: [medication, ...prev.activeMedications],
      }));
    },
    [updateState]
  );

  const updateActiveMedication = useCallback(
    (id: string, patch: Partial<ActiveMedication>) => {
      updateState((prev) => ({
        ...prev,
        activeMedications: prev.activeMedications.map((m) =>
          m.id === id ? { ...m, ...patch, updatedAt: new Date().toISOString() } : m
        ),
      }));
    },
    [updateState]
  );

  const deleteActiveMedication = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        activeMedications: prev.activeMedications.filter((m) => m.id !== id),
        doseLogs: prev.doseLogs.filter((d) => d.medicationId !== id),
      }));
    },
    [updateState]
  );

  const setDoseStatus = useCallback(
    (medicationId: string, slot: TimeSlot, status: DoseStatus) => {
      const todayKey = getTodayDateKey();
      updateState((prev) => ({
        ...prev,
        doseLogs: upsertDoseStatus(prev.doseLogs, medicationId, slot, status, todayKey),
      }));
    },
    [updateState]
  );

  const updateFamilyContact = useCallback(
    (contact: FamilyContactConfig) => {
      updateState((prev) => ({
        ...prev,
        familyContact: contact,
      }));
    },
    [updateState]
  );

  return {
    state,
    setRole,
    setTextScale,
    setTtsVolume,
    recordScan,
    addSavedGuide,
    updateGuideNote,
    deleteGuide,
    addActiveMedication,
    updateActiveMedication,
    deleteActiveMedication,
    setDoseStatus,
    updateFamilyContact,
  };
}
