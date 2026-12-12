import React, { useState } from "react";
import {
  Check,
  Clock,
  Eye,
  HeartHandshake,
  History,
  Pencil,
  Phone,
  Pill,
  Plus,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import type {
  ActiveMedication,
  AksesBacaResult,
  AksesBacaStoreState,
  DocumentTypeHint,
  DoseStatus,
  FamilyContactConfig,
  SafetyCheckReport,
  ScanHistoryItem,
  TimeSlot,
} from "../types/aksesbaca";
import type { PreparedDocumentImage } from "../services/documentService";
import type { AudioController } from "../hooks/useAudioController";
import { SLOT_LABELS } from "../services/medicationService";
import { formatWaktuIndonesia } from "../utils/dateUtils";
import { ScannerSection } from "./ScannerSection";
import { SkeletonResult } from "./SkeletonResult";
import { ResultCard } from "./ResultCard";
import { MedicationScheduleCard } from "./MedicationScheduleCard";
import { Badge, Button, Card, Input, Textarea } from "./ui/Primitives";
import { cn } from "../utils/cn";

interface CaregiverDashboardProps {
  store: AksesBacaStoreState;
  audio: AudioController;
  selectedImage: PreparedDocumentImage | null;
  documentTypeHint: DocumentTypeHint;
  onChangeHint: (hint: DocumentTypeHint) => void;
  isLoading: boolean;
  apiError: string | null;
  result: AksesBacaResult | null;
  safetyReport: SafetyCheckReport | null;
  fileInputRef: React.RefObject<HTMLInputElement | null>;
  resultSectionRef: React.RefObject<HTMLDivElement | null>;
  onScanImage: (image: PreparedDocumentImage) => Promise<void>;
  onClearScan: () => void;
  onValidationError: (msg: string) => void;
  onSaveGuide: (scan: AksesBacaResult, note: string) => void;
  onUpdateGuideNote: (id: string, note: string) => void;
  onDeleteGuide: (id: string) => void;
  onAddMedication: (med: ActiveMedication) => void;
  onDeleteMedication: (id: string) => void;
  onSetDoseStatus: (medId: string, slot: TimeSlot, status: DoseStatus) => void;
  onUpdateFamilyContact: (contact: FamilyContactConfig) => void;
  onOpenReader: () => void;
  onLoadHistoryItem: (item: ScanHistoryItem) => void;
}

export const CaregiverDashboard: React.FC<CaregiverDashboardProps> = ({
  store,
  audio,
  selectedImage,
  documentTypeHint,
  onChangeHint,
  isLoading,
  apiError,
  result,
  safetyReport,
  fileInputRef,
  resultSectionRef,
  onScanImage,
  onClearScan,
  onValidationError,
  onSaveGuide,
  onUpdateGuideNote,
  onDeleteGuide,
  onAddMedication,
  onDeleteMedication,
  onSetDoseStatus,
  onUpdateFamilyContact,
  onOpenReader,
  onLoadHistoryItem,
}) => {
  // Manual medication form state
  const [showAddMed, setShowAddMed] = useState<boolean>(false);
  const [medName, setMedName] = useState<string>("");
  const [medIngredients, setMedIngredients] = useState<string>("");
  const [medDosage, setMedDosage] = useState<string>("");
  const [medNote, setMedNote] = useState<string>("");
  const [medSlots, setMedSlots] = useState<TimeSlot[]>(["pagi"]);

  // Guide note inline edit
  const [editingGuideId, setEditingGuideId] = useState<string | null>(null);
  const [draftGuideNote, setDraftGuideNote] = useState<string>("");

  // Family contact & allergy form
  const [contactName, setContactName] = useState<string>(store.familyContact.name);
  const [contactRel, setContactRel] = useState<string>(store.familyContact.relationship);
  const [contactPhone, setContactPhone] = useState<string>(store.familyContact.phone);
  const [contactWa, setContactWa] = useState<string>(store.familyContact.whatsapp);
  const [allergyText, setAllergyText] = useState<string>(
    store.familyContact.allergies.join(", ")
  );
  const [contactSaved, setContactSaved] = useState<boolean>(false);

  const toggleMedSlot = (slot: TimeSlot) => {
    setMedSlots((prev) =>
      prev.includes(slot) ? prev.filter((s) => s !== slot) : [...prev, slot]
    );
  };

  const handleCreateManualMed = (e: React.FormEvent) => {
    e.preventDefault();
    if (!medName.trim() || medSlots.length === 0) return;

    const now = new Date().toISOString();
    onAddMedication({
      id: `med-${Date.now()}`,
      name: medName.trim(),
      activeIngredients: medIngredients
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      dosage: medDosage.trim() || "Sesuai resep dokter",
      scheduleSlots: medSlots,
      specialNote: medNote.trim(),
      sourceName: "Ditambahkan Pendamping Keluarga",
      confirmedByCaregiver: true,
      createdAt: now,
      updatedAt: now,
    });

    setMedName("");
    setMedIngredients("");
    setMedDosage("");
    setMedNote("");
    setMedSlots(["pagi"]);
    setShowAddMed(false);
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateFamilyContact({
      name: contactName.trim(),
      relationship: contactRel.trim(),
      phone: contactPhone.trim(),
      whatsapp: contactWa.trim(),
      allergies: allergyText
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
    });
    setContactSaved(true);
    setTimeout(() => setContactSaved(false), 3000);
  };

  return (
    <div className="space-y-8">
      {/* Mode Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-semibold text-indigo-600">
            <HeartHandshake className="w-4 h-4" aria-hidden="true" />
            <span>Mode Pendamping (Keluarga)</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Pemantauan Obat, Keamanan, &amp; Panduan Lansia
          </h1>
          <p className="text-base text-slate-600">
            Seluruh perubahan jadwal, obat aktif, catatan keluarga, dan kontak darurat langsung tersinkronisasi ke Tampilan Lansia.
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          onClick={() => setShowAddMed((v) => !v)}
          className="shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Tambah Obat Aktif</span>
        </Button>
      </section>

      {/* Add Active Medication Form */}
      {showAddMed && (
        <Card className="border-indigo-200 bg-indigo-50/40 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Tambah Obat ke Daftar &amp; Jadwal Harian
            </h2>
            <Button variant="ghost" size="sm" onClick={() => setShowAddMed(false)}>
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Tutup</span>
            </Button>
          </div>
          <form onSubmit={handleCreateManualMed} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">Nama Obat</label>
              <Input
                required
                value={medName}
                onChange={(e) => setMedName(e.target.value)}
                placeholder="Contoh: Paracetamol 500 mg"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                Kandungan Zat Aktif (pisahkan dengan koma)
              </label>
              <Input
                value={medIngredients}
                onChange={(e) => setMedIngredients(e.target.value)}
                placeholder="Contoh: Paracetamol"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">Dosis</label>
              <Input
                value={medDosage}
                onChange={(e) => setMedDosage(e.target.value)}
                placeholder="Contoh: 1 tablet setelah makan"
              />
            </div>
            <div className="space-y-1.5">
              <span className="block text-sm font-semibold text-slate-800">Waktu Minum</span>
              <div className="flex flex-wrap gap-2">
                {(["pagi", "siang", "malam"] as TimeSlot[]).map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => toggleMedSlot(slot)}
                    className={cn(
                      "min-h-[42px] px-3.5 rounded-lg border text-sm font-semibold capitalize cursor-pointer",
                      medSlots.includes(slot)
                        ? "bg-indigo-600 text-white border-indigo-600"
                        : "bg-white text-slate-700 border-slate-200"
                    )}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block text-sm font-semibold text-slate-800">
                Catatan Khusus (Opsional)
              </label>
              <Input
                value={medNote}
                onChange={(e) => setMedNote(e.target.value)}
                placeholder="Contoh: Diminum hanya jika demam atau nyeri"
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" variant="primary" size="md">
                Simpan Obat Aktif
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Scanner & Smart Safety Check */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5">
          <ScannerSection
            selectedImage={selectedImage}
            documentTypeHint={documentTypeHint}
            onChangeHint={onChangeHint}
            isLoading={isLoading}
            onScanImage={onScanImage}
            onClear={onClearScan}
            onValidationError={onValidationError}
            fileInputRef={fileInputRef}
          />
        </div>

        <div ref={resultSectionRef} className="lg:col-span-7 space-y-5">
          {isLoading && <SkeletonResult />}

          {!isLoading && apiError && (
            <Card className="border-red-200 space-y-3">
              <h2 className="text-lg font-bold text-red-700">Gagal Memproses Gambar</h2>
              <p className="text-base text-slate-800 bg-red-50 border border-red-200 rounded-lg p-3.5">
                {apiError}
              </p>
            </Card>
          )}

          {!isLoading && !apiError && result && (
            <ResultCard
              result={result}
              safetyReport={safetyReport}
              photoDataUrl={selectedImage?.dataUrl}
              audio={audio}
              userRole="pendamping"
              onRetry={() => fileInputRef.current?.click()}
              onOpenReader={onOpenReader}
              onSaveGuide={onSaveGuide}
              onAddMedication={onAddMedication}
            />
          )}

          {!isLoading && !apiError && !result && (
            <Card className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">
                Pemindai &amp; Pemeriksaan Keamanan Obat
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Unggah foto kemasan obat atau gunakan tombol contoh di sebelah kiri. Sistem akan memisahkan teks OCR mentah, ringkasan bahasa Indonesia sederhana, memeriksa potensi duplikasi zat aktif dengan daftar obat aktif di bawah, serta memungkinkan Anda menyimpan catatan ke Tampilan Lansia.
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* Active Medications & Saved Guides & History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Active Medications List */}
        <Card className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Pill className="w-5 h-5 text-indigo-600" aria-hidden="true" />
              <h2 className="text-lg font-bold text-slate-900">Daftar Obat Aktif</h2>
            </div>
            <Badge variant="neutral">{store.activeMedications.length} obat</Badge>
          </div>

          {store.activeMedications.length === 0 ? (
            <p className="text-sm text-slate-600">Belum ada obat aktif tercatat.</p>
          ) : (
            <div className="space-y-3">
              {store.activeMedications.map((med) => (
                <div
                  key={med.id}
                  className="rounded-lg border border-slate-200 bg-slate-50 p-4 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1">
                    <h3 className="font-bold text-slate-900">{med.name}</h3>
                    <p className="text-sm text-slate-700">{med.dosage}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {med.scheduleSlots.map((s) => (
                        <Badge key={s} variant="indigo">
                          {SLOT_LABELS[s].title}
                        </Badge>
                      ))}
                      {med.activeIngredients.map((ing, i) => (
                        <Badge key={i} variant="neutral">
                          Zat aktif: {ing}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDeleteMedication(med.id)}
                    aria-label={`Hapus obat ${med.name}`}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" aria-hidden="true" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Family Guides Management */}
        <Card className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              Panduan Tersimpan untuk Lansia
            </h2>
            <Badge variant="neutral">{store.savedGuides.length} item</Badge>
          </div>

          {store.savedGuides.length === 0 ? (
            <p className="text-sm text-slate-600">
              Belum ada panduan tersimpan.
            </p>
          ) : (
            <div className="space-y-3">
              {store.savedGuides.map((guide) => {
                const isEditing = editingGuideId === guide.id;
                return (
                  <div
                    key={guide.id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge variant="indigo">{guide.kategori}</Badge>
                        <h3 className="font-bold text-slate-900 mt-1">
                          {guide.judul_utama}
                        </h3>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            void audio.play(guide.teks_untuk_dibacakan, `cg-${guide.id}`)
                          }
                          aria-label={`Dengarkan panduan ${guide.judul_utama}`}
                        >
                          <Volume2 className="w-4 h-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingGuideId(guide.id);
                            setDraftGuideNote(guide.catatan_pendamping);
                          }}
                          aria-label="Edit catatan panduan"
                        >
                          <Pencil className="w-4 h-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onDeleteGuide(guide.id)}
                          aria-label="Hapus panduan"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="space-y-2">
                        <Textarea
                          rows={2}
                          value={draftGuideNote}
                          onChange={(e) => setDraftGuideNote(e.target.value)}
                          placeholder="Tulis catatan untuk lansia..."
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => {
                              onUpdateGuideNote(guide.id, draftGuideNote);
                              setEditingGuideId(null);
                            }}
                          >
                            <Check className="w-4 h-4" aria-hidden="true" />
                            <span>Simpan</span>
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingGuideId(null)}
                          >
                            Batal
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-slate-700 bg-white border border-slate-200 rounded-md px-3 py-2">
                        <span className="font-semibold text-slate-900">Catatan: </span>
                        {guide.catatan_pendamping || "Belum ada catatan tambahan."}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      {/* Scan History & Family Contact Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2">
            <History className="w-5 h-5 text-slate-700" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">Riwayat Pemindaian</h2>
          </div>

          {store.scanHistory.length === 0 ? (
            <p className="text-sm text-slate-600">
              Belum ada pemindaian yang tercatat pada perangkat ini.
            </p>
          ) : (
            <div className="divide-y divide-slate-200">
              {store.scanHistory.map((item) => (
                <div key={item.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-semibold text-indigo-600">
                        {item.result.kategori}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {formatWaktuIndonesia(item.scannedAt)}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {item.result.judul_utama}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onLoadHistoryItem(item)}
                  >
                    <Eye className="w-4 h-4" aria-hidden="true" />
                    <span>Buka</span>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2">
            <Phone className="w-5 h-5 text-indigo-600" aria-hidden="true" />
            <h2 className="text-lg font-bold text-slate-900">
              Pengaturan Kontak Keluarga &amp; Alergi
            </h2>
          </div>
          <p className="text-sm text-slate-600">
            Informasi ini digunakan oleh tombol “Bantuan Cepat / Hubungi Pendamping” dan Kartu Ringkasan Obat untuk dokter.
          </p>

          <form onSubmit={handleSaveContact} className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-slate-800">
                  Nama Pendamping
                </label>
                <Input
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Nama anggota keluarga"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-slate-800">
                  Hubungan Keluarga
                </label>
                <Input
                  value={contactRel}
                  onChange={(e) => setContactRel(e.target.value)}
                  placeholder="Contoh: Anak / Menantu"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-slate-800">
                  Nomor Telepon (untuk tombol Telepon)
                </label>
                <Input
                  type="tel"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-sm font-semibold text-slate-800">
                  Nomor WhatsApp (opsional)
                </label>
                <Input
                  type="tel"
                  value={contactWa}
                  onChange={(e) => setContactWa(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-sm font-semibold text-slate-800">
                Catatan Alergi Obat/Makanan (pisahkan dengan koma)
              </label>
              <Input
                value={allergyText}
                onChange={(e) => setAllergyText(e.target.value)}
                placeholder="Contoh: Penisilin, Udang"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button type="submit" variant="primary" size="md">
                Simpan Pengaturan Kontak
              </Button>
              {contactSaved && (
                <span className="text-sm font-semibold text-emerald-700">
                  Kontak &amp; alergi berhasil disimpan.
                </span>
              )}
            </div>
          </form>
        </Card>
      </div>

      {/* Caregiver Monitoring: Today's Medication Schedule & Adherence (Bottom of Home) */}
      <MedicationScheduleCard
        medications={store.activeMedications}
        doseLogs={store.doseLogs}
        onSetDoseStatus={onSetDoseStatus}
        readOnlyCaregiverView
      />
    </div>
  );
};
