import React from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, ShieldAlert } from "lucide-react";
import type { SafetyCheckReport } from "../types/aksesbaca";
import { Badge, Card } from "./ui/Primitives";

interface SafetyCheckCardProps {
  report: SafetyCheckReport;
}

const STATUS_STYLES = {
  emerald: {
    container: "border-emerald-200 bg-emerald-50/70",
    title: "text-emerald-900",
    badge: "emerald" as const,
    label: "Aman (Berdasarkan Data Tersedia)",
    Icon: CheckCircle2,
    iconColor: "text-emerald-600",
  },
  amber: {
    container: "border-amber-200 bg-amber-50/80",
    title: "text-amber-900",
    badge: "amber" as const,
    label: "Perlu Perhatian",
    Icon: AlertTriangle,
    iconColor: "text-amber-600",
  },
  red: {
    container: "border-red-200 bg-red-50/80",
    title: "text-red-900",
    badge: "red" as const,
    label: "Peringatan Keselamatan Penting",
    Icon: ShieldAlert,
    iconColor: "text-red-600",
  },
  insufficient: {
    container: "border-slate-200 bg-slate-50",
    title: "text-slate-900",
    badge: "neutral" as const,
    label: "Informasi Belum Cukup",
    Icon: AlertCircle,
    iconColor: "text-slate-600",
  },
};

export const SafetyCheckCard: React.FC<SafetyCheckCardProps> = ({ report }) => {
  const style = STATUS_STYLES[report.status];
  const StatusIcon = style.Icon;

  return (
    <Card className={`space-y-4 ${style.container}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <StatusIcon className={`w-6 h-6 shrink-0 mt-0.5 ${style.iconColor}`} aria-hidden="true" />
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Smart Safety Check
              </span>
              <Badge variant={style.badge}>{style.label}</Badge>
            </div>
            <h3 className={`text-lg font-bold ${style.title}`}>{report.summaryTitle}</h3>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm">
        <div>
          <span className="block text-xs font-semibold text-slate-500">Nama Obat Teridentifikasi</span>
          <span className="font-bold text-slate-900">{report.medicationName}</span>
        </div>
        <div>
          <span className="block text-xs font-semibold text-slate-500">Kandungan Zat Aktif</span>
          <span className="font-bold text-slate-900">
            {report.activeIngredients.length > 0
              ? report.activeIngredients.join(", ")
              : "Tidak tercantum jelas pada foto"}
          </span>
        </div>
      </div>

      {report.duplicatedWith.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-white p-3.5 text-sm space-y-1">
          <p className="font-bold text-amber-900">Potensi Duplikasi dengan Obat Tersimpan:</p>
          <ul className="list-disc pl-5 text-slate-800 space-y-0.5">
            {report.duplicatedWith.map((dup, idx) => (
              <li key={idx}>
                <span className="font-semibold">{dup.medicationName}</span> (zat aktif sama:{" "}
                <span className="font-semibold">{dup.matchedIngredient}</span>)
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="space-y-2 text-sm sm:text-base text-slate-800">
        <p>
          <span className="font-semibold text-slate-900">Alasan: </span>
          {report.reason}
        </p>
        <p>
          <span className="font-semibold text-slate-900">Langkah Berikutnya: </span>
          {report.nextStep}
        </p>
        <p className="text-xs text-slate-600 pt-1">
          <span className="font-semibold">Sumber Informasi: </span>
          {report.sourceLabel}
        </p>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 flex items-start gap-2 text-xs text-slate-600">
        <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          Pemeriksaan ini membantu mengenali kandungan tertulis dan tidak menggantikan konsultasi dokter atau apoteker maupun menjadi diagnosis medis.
        </span>
      </div>
    </Card>
  );
};
