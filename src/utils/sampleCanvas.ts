export interface GeneratedImagePayload {
  dataUrl: string;
  mimeType: string;
  label: string;
  sizeBytes: number;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(" ");
  let line = "";
  let currentY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line + words[i] + " ";
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && i > 0) {
      ctx.fillText(line.trim(), x, currentY);
      line = words[i] + " ";
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

export function generateMedicineSampleImage(): GeneratedImagePayload {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 680;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Browser tidak mendukung HTML5 Canvas.");
  }

  // Soft tabletop backdrop
  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Medicine box card
  const boxX = 48;
  const boxY = 44;
  const boxW = 864;
  const boxH = 592;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(boxX, boxY, boxW, boxH);
  ctx.strokeStyle = "#1E293B";
  ctx.lineWidth = 3;
  ctx.strokeRect(boxX, boxY, boxW, boxH);

  // Top clinical accent strip
  ctx.fillStyle = "#0F766E";
  ctx.fillRect(boxX, boxY, boxW, 98);

  // Brand name on strip
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("NORVAPRESS 5 mg", boxX + 36, boxY + 50);

  ctx.fillStyle = "#CCFBF1";
  ctx.font = "600 20px sans-serif";
  ctx.fillText("Amlodipine Besylate Tablet · Isi 30 Tablet", boxX + 36, boxY + 80);

  // Red "K" Obat Keras symbol
  const kX = boxX + boxW - 76;
  const kY = boxY + 49;
  ctx.beginPath();
  ctx.arc(kX, kY, 26, 0, Math.PI * 2);
  ctx.fillStyle = "#DC2626";
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#FFFFFF";
  ctx.stroke();

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 28px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("K", kX, kY + 1);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // Pharmacy Etiket Sticker Box
  const stX = boxX + 36;
  const stY = boxY + 124;
  const stW = boxW - 72;
  const stH = 175;

  ctx.fillStyle = "#EFF6FF";
  ctx.fillRect(stX, stY, stW, stH);
  ctx.strokeStyle = "#1D4ED8";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(stX, stY, stW, stH);

  ctx.fillStyle = "#1E3A8A";
  ctx.font = "bold 21px sans-serif";
  ctx.fillText("ETIKET APOTEK KELUARGA SEHAT · No. Resep: 204/XI", stX + 20, stY + 34);

  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("Pasien: Bpk. Slamet (68 Tahun)", stX + 20, stY + 70);

  ctx.font = "bold 24px sans-serif";
  ctx.fillStyle = "#1D4ED8";
  ctx.fillText("ATURAN PAKAI: 1 x 1 TABLET SEHARI (PAGI HARI)", stX + 20, stY + 110);

  ctx.fillStyle = "#1E293B";
  ctx.font = "19px sans-serif";
  ctx.fillText(
    "Diminum rutin setiap hari pada jam yang sama, sesudah atau sebelum makan.",
    stX + 20,
    stY + 146
  );

  // Medical Fine Print Section
  let curY = stY + stH + 38;
  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("INDIKASI & KETERANGAN MEDIS:", boxX + 36, curY);
  curY += 28;

  ctx.fillStyle = "#334155";
  ctx.font = "18px sans-serif";
  curY = wrapCanvasText(
    ctx,
    "Terapi lini pertama hipertensi esensial serta penatalaksanaan angina pektoris stabil kronik dan vasospastik. Kontraindikasi pada pasien dengan hipersensitivitas terhadap dihidropiridin atau syok kardiogenik.",
    boxX + 36,
    curY,
    boxW - 72,
    25
  );

  curY += 14;
  ctx.fillStyle = "#991B1B";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("PERINGATAN & EFEK SAMPING:", boxX + 36, curY);
  curY += 28;

  ctx.fillStyle = "#334155";
  ctx.font = "18px sans-serif";
  curY = wrapCanvasText(
    ctx,
    "Hati-hati risiko hipotensi simtomatik, edema perifer (bengkak pergelangan kaki), atau pusing ringan saat bangkit berdiri. Jangan menghentikan konsumsi antihipertensi secara mendadak tanpa konsultasi dokter.",
    boxX + 36,
    curY,
    boxW - 72,
    25
  );

  // Footer metadata on box
  ctx.fillStyle = "#475569";
  ctx.font = "bold 17px sans-serif";
  ctx.fillText(
    "HARUS DENGAN RESEP DOKTER  |  SIMPAN DI BAWAH 30°C  |  EXP: NOV 2027",
    boxX + 36,
    boxY + boxH - 28
  );

  const dataUrl = canvas.toDataURL("image/png");
  return {
    dataUrl,
    mimeType: "image/png",
    label: "Contoh Kemasan Obat (Amlodipine 5 mg)",
    sizeBytes: Math.round((dataUrl.length * 3) / 4),
  };
}

export function generateBillLetterSampleImage(): GeneratedImagePayload {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 680;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Browser tidak mendukung HTML5 Canvas.");
  }

  // Background paper desk
  ctx.fillStyle = "#E2E8F0";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Official paper sheet
  const pX = 56;
  const pY = 34;
  const pW = 848;
  const pH = 612;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(pX, pY, pW, pH);
  ctx.strokeStyle = "#334155";
  ctx.lineWidth = 2;
  ctx.strokeRect(pX, pY, pW, pH);

  // Letterhead
  ctx.fillStyle = "#0F172A";
  ctx.textAlign = "center";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("PEMERINTAH KOTA NUSANTARA", pX + pW / 2, pY + 46);
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("PERUMDA AIR MINUM TIRTA MANDIRI", pX + pW / 2, pY + 78);
  ctx.font = "16px sans-serif";
  ctx.fillStyle = "#475569";
  ctx.fillText("Jl. Merdeka Barat No. 45 · Layanan Pelanggan: 1500-234", pX + pW / 2, pY + 104);

  // Letterhead double line
  ctx.strokeStyle = "#0F172A";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(pX + 40, pY + 120);
  ctx.lineTo(pX + pW - 40, pY + 120);
  ctx.stroke();

  ctx.textAlign = "left";

  // Document subject & number
  ctx.fillStyle = "#0F172A";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("Nomor   : 402/PAM-TM/XII/2026", pX + 44, pY + 158);
  ctx.fillText("Perihal : PEMBERITAHUAN TUNGGAKAN REKENING AIR", pX + 44, pY + 186);

  ctx.font = "18px sans-serif";
  ctx.fillText("Kepada Yth. Ibu Siti Aminah (No. Pelanggan: 0812-4490-112)", pX + 44, pY + 230);
  ctx.fillText("Jl. Kenanga Indah Blok C No. 14", pX + 44, pY + 256);

  // Bureaucratic Body Text
  let y = pY + 304;
  ctx.fillStyle = "#1E293B";
  ctx.font = "19px sans-serif";
  y = wrapCanvasText(
    ctx,
    "Dengan hormat, berdasarkan verifikasi sistem penagihan rekening air bersih hingga periode November 2026, tercatat adanya kewajiban pembayaran yang belum terselesaikan sebesar Rp 185.500,- (termasuk biaya administrasi keterlambatan).",
    pX + 44,
    y,
    pW - 88,
    27
  );

  y += 14;
  y = wrapCanvasText(
    ctx,
    "Sehubungan dengan hal dimaksud, kami mohon kesediaan Bapak/Ibu untuk segera melaksanakan pelunasan selambat-lambatnya tanggal 20 Desember 2026 melalui loket resmi Perumda, ATM Bank Daerah, atau aplikasi mobile banking.",
    pX + 44,
    y,
    pW - 88,
    27
  );

  y += 14;
  ctx.fillStyle = "#991B1B";
  ctx.font = "bold 19px sans-serif";
  y = wrapCanvasText(
    ctx,
    "PERHATIAN: Apabila hingga batas tanggal jatuh tempo kewajiban belum dipenuhi, kami terpaksa melakukan penutupan sementara aliran sambungan air sesuai ketentuan yang berlaku.",
    pX + 44,
    y,
    pW - 88,
    27
  );

  // Stamp and Signature
  ctx.fillStyle = "#0F172A";
  ctx.font = "18px sans-serif";
  ctx.fillText("Hormat kami,", pX + pW - 260, pY + pH - 84);
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("Kepala Bagian Penagihan", pX + pW - 260, pY + pH - 40);

  // Blue circular stamp
  ctx.save();
  ctx.strokeStyle = "rgba(29, 78, 216, 0.72)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(pX + pW - 295, pY + pH - 58, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "rgba(29, 78, 216, 0.78)";
  ctx.font = "bold 11px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("PERUMDA", pX + pW - 295, pY + pH - 61);
  ctx.fillText("LUNAS / SAH", pX + pW - 295, pY + pH - 47);
  ctx.restore();

  const dataUrl = canvas.toDataURL("image/png");
  return {
    dataUrl,
    mimeType: "image/png",
    label: "Contoh Surat Tagihan Air Resmi",
    sizeBytes: Math.round((dataUrl.length * 3) / 4),
  };
}

export function generateGuideBookSampleImage(): GeneratedImagePayload {
  const canvas = document.createElement("canvas");
  canvas.width = 960;
  canvas.height = 680;
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Browser tidak mendukung HTML5 Canvas.");
  }

  // Desk backdrop
  ctx.fillStyle = "#E4E4E7";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Manual page card
  const mX = 52;
  const mY = 38;
  const mW = 856;
  const mH = 604;

  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(mX, mY, mW, mH);
  ctx.strokeStyle = "#27272A";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(mX, mY, mW, mH);

  // Top manual banner
  ctx.fillStyle = "#18181B";
  ctx.fillRect(mX, mY, mW, 88);

  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 28px sans-serif";
  ctx.fillText("BUKU PANDUAN PENGGUNAAN ALAT", mX + 34, mY + 42);

  ctx.fillStyle = "#A1A1AA";
  ctx.font = "600 18px sans-serif";
  ctx.fillText("Penanak Nasi Digital (Magic Com) Seri KSN-180 · Halaman 4", mX + 34, mY + 70);

  // Control Panel Diagram Strip
  const dX = mX + 34;
  const dY = mY + 114;
  const dW = mW - 68;
  const dH = 112;

  ctx.fillStyle = "#F4F4F5";
  ctx.fillRect(dX, dY, dW, dH);
  ctx.strokeStyle = "#D4D4D8";
  ctx.lineWidth = 2;
  ctx.strokeRect(dX, dY, dW, dH);

  ctx.fillStyle = "#18181B";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("PANEL TOMBOL UTAMA:", dX + 18, dY + 32);

  const buttons = [
    { label: "COOK / MASAK", desc: "Memasak nasi putih", color: "#059669" },
    { label: "WARM / HANGAT", desc: "Menjaga nasi hangat", color: "#D97706" },
    { label: "CANCEL / BATAL", desc: "Menghentikan mode", color: "#DC2626" },
  ];

  buttons.forEach((btn, idx) => {
    const bx = dX + 18 + idx * 256;
    const by = dY + 48;
    ctx.fillStyle = btn.color;
    ctx.fillRect(bx, by, 236, 46);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 15px sans-serif";
    ctx.fillText(btn.label, bx + 14, by + 20);
    ctx.font = "13px sans-serif";
    ctx.fillText(btn.desc, bx + 14, by + 38);
  });

  // Operating procedure steps
  let y = dY + dH + 38;
  ctx.fillStyle = "#18181B";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("PROSEDUR OPERASIONAL MEMASAK NASI:", mX + 34, y);
  y += 30;

  ctx.fillStyle = "#27272A";
  ctx.font = "18px sans-serif";
  const manualLines = [
    "1. Bilas beras bersih, lalu tuangkan air sesuai indikator garis skala di inner pot.",
    "2. Lap bagian luar panci inner pot hingga benar-benar kering sebelum dimasukkan ke elemen pemanas.",
    "3. Tutup penutup atas hingga terdengar bunyi klik pengunci, lalu hubungkan kabel ke stopkontak.",
    "4. Tekan tombol MENU sampai lampu indikator COOK menyala, proses otomatis beralih ke WARM saat matang.",
  ];

  for (const line of manualLines) {
    y = wrapCanvasText(ctx, line, mX + 34, y, mW - 68, 25);
    y += 6;
  }

  // Safety Warning Box
  y += 8;
  ctx.fillStyle = "#FEF3C7";
  ctx.fillRect(mX + 34, y, mW - 68, 92);
  ctx.strokeStyle = "#D97706";
  ctx.lineWidth = 2;
  ctx.strokeRect(mX + 34, y, mW - 68, 92);

  ctx.fillStyle = "#92400E";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("PERINGATAN KESELAMATAN:", mX + 52, y + 28);

  ctx.fillStyle = "#78350F";
  ctx.font = "17px sans-serif";
  wrapCanvasText(
    ctx,
    "Jangan menyentuh katup ventilasi uap panas saat proses pemanasan berlangsung. Cabut steker listrik dari stopkontak apabila unit tidak digunakan.",
    mX + 52,
    y + 54,
    mW - 104,
    24
  );

  const dataUrl = canvas.toDataURL("image/png");
  return {
    dataUrl,
    mimeType: "image/png",
    label: "Contoh Buku Panduan Penanak Nasi Digital",
    sizeBytes: Math.round((dataUrl.length * 3) / 4),
  };
}

export function prepareUploadedImage(file: File): Promise<GeneratedImagePayload> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar dari perangkat Anda."));
    reader.onload = () => {
      const resultUrl = reader.result;
      if (typeof resultUrl !== "string") {
        reject(new Error("Format file gambar tidak valid."));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error("File yang dipilih tidak dapat dimuat sebagai gambar."));
      img.onload = () => {
        const maxSide = 1600;
        let width = img.naturalWidth;
        let height = img.naturalHeight;

        if (width <= maxSide && height <= maxSide && file.size < 2_500_000) {
          resolve({
            dataUrl: resultUrl,
            mimeType: file.type || "image/jpeg",
            label: file.name || "Foto Dokumen",
            sizeBytes: file.size,
          });
          return;
        }

        if (width > height && width > maxSide) {
          height = Math.round((height * maxSide) / width);
          width = maxSide;
        } else if (height >= width && height > maxSide) {
          width = Math.round((width * maxSide) / height);
          height = maxSide;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve({
            dataUrl: resultUrl,
            mimeType: file.type || "image/jpeg",
            label: file.name || "Foto Dokumen",
            sizeBytes: file.size,
          });
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        const compressedUrl = canvas.toDataURL("image/jpeg", 0.9);
        resolve({
          dataUrl: compressedUrl,
          mimeType: "image/jpeg",
          label: file.name || "Foto Dokumen",
          sizeBytes: Math.round((compressedUrl.length * 3) / 4),
        });
      };
      img.src = resultUrl;
    };
    reader.readAsDataURL(file);
  });
}
