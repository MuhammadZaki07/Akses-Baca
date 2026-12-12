import React from "react";
import { Loader2 } from "lucide-react";
import { Card } from "./ui/Primitives";

export const SkeletonResult: React.FC = () => {
  return (
    <Card aria-live="polite" className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 flex items-center justify-center shrink-0">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Memproses Pemindaian &amp; OCR
          </h3>
          <p className="text-sm text-slate-600">
            Membaca teks gambar, menyederhanakan istilah, dan memeriksa keamanan kandungan...
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
        <div className="flex gap-2.5">
          <div className="h-11 w-40 rounded-lg skeleton-shimmer" />
          <div className="h-11 w-28 rounded-lg skeleton-shimmer" />
        </div>
        <div className="h-14 w-full rounded-lg skeleton-shimmer" />
      </div>

      <div className="space-y-2.5">
        <div className="h-4 w-36 rounded-md skeleton-shimmer" />
        <div className="h-8 w-3/4 rounded-lg skeleton-shimmer" />
      </div>

      <div className="rounded-xl border border-slate-200 p-4 space-y-2.5">
        <div className="h-4 w-44 rounded-md skeleton-shimmer" />
        <div className="h-4 w-full rounded-md skeleton-shimmer" />
        <div className="h-4 w-10/12 rounded-md skeleton-shimmer" />
      </div>

      <div className="space-y-2.5">
        <div className="h-14 w-full rounded-lg skeleton-shimmer" />
        <div className="h-14 w-full rounded-lg skeleton-shimmer" />
      </div>
    </Card>
  );
};
