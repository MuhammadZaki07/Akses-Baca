import React from "react";
import {
  CalendarCheck2,
  HeartHandshake,
  Home,
  PhoneCall,
  ScanText,
  Type,
  User,
} from "lucide-react";
import type { TextScale, UserRole } from "../types/aksesbaca";
import { Badge, Button } from "./ui/Primitives";
import { cn } from "../utils/cn";

export type AppPage = "beranda" | "jadwal";

interface TopNavProps {
  role: UserRole;
  onChangeRole: (role: UserRole) => void;
  activePage: AppPage;
  onChangePage: (page: AppPage) => void;
  scheduleProgress?: { taken: number; total: number };
  textScale: TextScale;
  onChangeTextScale: (scale: TextScale) => void;
  onOpenQuickHelp: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  role,
  onChangeRole,
  activePage,
  onChangePage,
  scheduleProgress,
  textScale,
  onChangeTextScale,
  onOpenQuickHelp,
}) => {
  const allDone =
    scheduleProgress &&
    scheduleProgress.total > 0 &&
    scheduleProgress.taken >= scheduleProgress.total;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onChangePage("beranda")}
          className="inline-flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
            <ScanText className="w-5 h-5" aria-hidden="true" />
          </span>
          <span>AksesBaca</span>
        </button>

        {/* Zone 2: Segmented Role Switcher */}
        <div
          role="group"
          aria-label="Pilih mode tampilan aplikasi"
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
        >
          <button
            type="button"
            onClick={() => onChangeRole("lansia")}
            aria-pressed={role === "lansia"}
            className={cn(
              "min-h-[38px] px-3.5 py-1.5 rounded-md text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap",
              role === "lansia"
                ? "bg-white text-indigo-700 border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <User className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Tampilan Lansia</span>
          </button>

          <button
            type="button"
            onClick={() => onChangeRole("pendamping")}
            aria-pressed={role === "pendamping"}
            className={cn(
              "min-h-[38px] px-3.5 py-1.5 rounded-md text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap",
              role === "pendamping"
                ? "bg-white text-indigo-700 border border-slate-200"
                : "text-slate-600 hover:text-slate-900"
            )}
          >
            <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Mode Pendamping (Keluarga)</span>
          </button>
        </div>

        {/* Zone 3: Global Text Size & Quick Help */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Pengaturan ukuran teks global"
            className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1"
          >
            <Type className="w-4 h-4 text-slate-500 ml-1.5 mr-0.5 shrink-0" aria-hidden="true" />
            {(
              [
                { id: "normal", label: "Normal" },
                { id: "besar", label: "Besar" },
                { id: "ekstra", label: "Ekstra" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTextScale(item.id)}
                aria-pressed={textScale === item.id}
                className={cn(
                  "min-h-[34px] px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap",
                  textScale === item.id
                    ? "bg-indigo-600 text-white"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                {item.label}
              </button>
            ))}
          </div>

          <Button
            variant="secondary"
            size="sm"
            onClick={onOpenQuickHelp}
            className="min-h-[42px]"
          >
            <PhoneCall className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Bantuan Cepat</span>
          </Button>
        </div>
      </div>

      {/* Sub-navigation: Page Tabs */}
      <nav
        aria-label="Navigasi halaman utama"
        className="border-t border-slate-200 bg-slate-50/70"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => onChangePage("beranda")}
            aria-current={activePage === "beranda" ? "page" : undefined}
            className={cn(
              "min-h-[44px] px-3.5 py-2 text-sm font-semibold inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap",
              activePage === "beranda"
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-slate-600 hover:text-slate-900"
            )}
          >
            <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Beranda</span>
          </button>

          <button
            type="button"
            onClick={() => onChangePage("jadwal")}
            aria-current={activePage === "jadwal" ? "page" : undefined}
            className={cn(
              "min-h-[44px] px-3.5 py-2 text-sm font-semibold inline-flex items-center gap-2 border-b-2 transition-colors cursor-pointer whitespace-nowrap",
              activePage === "jadwal"
                ? "border-indigo-600 text-indigo-700"
                : "border-transparent text-slate-600 hover:text-slate-900"
            )}
          >
            <CalendarCheck2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Jadwal Minum Obat Hari Ini</span>
            {scheduleProgress && scheduleProgress.total > 0 && (
              <Badge
                variant={allDone ? "emerald" : "indigo"}
                className="tabular-nums text-[11px] px-2 py-0.5"
              >
                {scheduleProgress.taken}/{scheduleProgress.total}
              </Badge>
            )}
          </button>
        </div>
      </nav>
    </header>
  );
};

