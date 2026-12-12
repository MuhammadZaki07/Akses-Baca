import React, { useEffect } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  MessageCircle,
  Phone,
  Pill,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import type { ActiveMedication, FamilyContactConfig } from "../types/aksesbaca";
import { SLOT_LABELS } from "../services/medicationService";
import { Badge, Button, Card } from "./ui/Primitives";

interface QuickHelpModalProps {
  contact: FamilyContactConfig;
  medications: ActiveMedication[];
  onClose: () => void;
  onSwitchToCaregiverSetup: () => void;
}

function sanitizePhoneForTel(raw: string): string {
  return raw.replace(/[^\d+]/g, "");
}

function sanitizePhoneForWhatsApp(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  return digits;
}

export const QuickHelpModal: React.FC<QuickHelpModalProps> = ({
  contact,
  medications,
  onClose,
  onSwitchToCaregiverSetup,
}) => {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const telHref = sanitizePhoneForTel(contact.phone);
  const waDigits = sanitizePhoneForWhatsApp(contact.whatsapp || contact.phone);
  const hasValidTel = telHref.length >= 6;
  const hasValidWa = waDigits.length >= 8;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Bantuan Cepat dan Informasi Medis"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl w-full bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden my-auto"
      >
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-indigo-600" aria-hidden="true" />
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              Bantuan Cepat &amp; Kartu Ringkasan Obat
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela bantuan cepat"
            className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Contact Pendamping */}
          <Card className="bg-indigo-50/60 border-indigo-200 space-y-4">
            <div className="flex items-start gap-3">
              <UserCheck className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Hubungi Pendamping Keluarga
                </h3>
                {contact.name ? (
                  <p className="text-sm text-slate-700">
                    {contact.name}
                    {contact.relationship ? ` (${contact.relationship})` : ""}
                  </p>
                ) : (
                  <p className="text-sm text-slate-600">
                    Kontak pendamping belum diisi.
                  </p>
                )}
              </div>
            </div>

            {hasValidTel || hasValidWa ? (
              <div className="flex flex-wrap gap-3">
                {hasValidTel && (
                  <a
                    href={`tel:${telHref}`}
                    className="min-h-[48px] flex-1 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Telepon ({contact.phone})</span>
                  </a>
                )}
                {hasValidWa && (
                  <a
                    href={`https://wa.me/${waDigits}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[48px] flex-1 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center justify-center gap-2 transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Chat WhatsApp</span>
                  </a>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-amber-200 bg-white p-3.5 space-y-2.5 text-sm text-slate-700">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Nomor telepon atau WhatsApp keluarga belum diatur. Pendamping dapat menambahkannya pada Mode Pendamping.
                  </span>
                </div>
                <Button variant="outline" size="sm" onClick={onSwitchToCaregiverSetup}>
                  Atur di Mode Pendamping
                </Button>
              </div>
            )}
          </Card>

          {/* Doctor-Readable Summary Card */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base sm:text-lg font-bold text-slate-900">
                Ringkasan Obat &amp; Alergi (Untuk Ditunjukkan ke Dokter / Petugas)
              </h3>
            </div>

            {/* Allergies */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Catatan Alergi Obat / Makanan
              </span>
              {contact.allergies.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {contact.allergies.map((al, i) => (
                    <Badge key={i} variant="red">
                      {al}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-600">
                  Belum ada catatan alergi yang dimasukkan.
                </p>
              )}
            </div>

            {/* Active Medications */}
            <div className="space-y-2.5">
              <span className="block text-xs font-bold uppercase tracking-wide text-slate-500">
                Daftar Obat Aktif &amp; Jadwal Konsumsi
              </span>
              {medications.length === 0 ? (
                <p className="text-sm text-slate-600">Belum ada obat aktif tercatat.</p>
              ) : (
                <div className="space-y-2.5">
                  {medications.map((med) => (
                    <div
                      key={med.id}
                      className="rounded-lg border border-slate-200 bg-white p-4 space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 font-bold text-slate-900">
                          <Pill className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
                          <span>{med.name}</span>
                        </div>
                        <span className="text-xs font-semibold text-slate-600">
                          {med.scheduleSlots.map((s) => SLOT_LABELS[s].title).join(", ")}
                        </span>
                      </div>
                      <p className="text-sm text-slate-700">
                        <span className="font-semibold">Dosis: </span>
                        {med.dosage}
                      </p>
                      <p className="text-sm text-slate-600">
                        <span className="font-semibold">Zat Aktif: </span>
                        {med.activeIngredients.length > 0
                          ? med.activeIngredients.join(", ")
                          : "Belum tercantum"}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
