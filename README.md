# Muara — Dunia Utama (v2)

Ruang belajar dan tumbuh digital pribadi yang tenang, lapang, dan fokus pada topik nyata.
Versi v2 ini adalah **proyek baru yang berdiri sendiri** — sepenuhnya berbasis visual **2D dual tema (Pagi & Malam)** tanpa model 3D maupun dependensi eksternal berat.

## Struktur Folder

```text
muara-v2-dunia-utama/
├── .nojekyll               # Mencegah Jekyll mengabaikan file di GitHub Pages
├── index.html              # Halaman utama SPA (Dermaga, Ruang Belajar, Kolam Ide, Arsip)
├── README.md
├── css/
│   ├── styles.css          # Tata letak responsif, glass card, token warna dual tema
│   └── motion.css          # Sistem animasi Calm Motion (8 animasi + prefers-reduced-motion)
├── js/
│   ├── config.js           # Konfigurasi modular dunia utama & jalur aset
│   ├── data.js             # Penyimpanan lokal (localStorage), data awal, ekspor/impor JSON
│   ├── motion.js           # Toggle tema, scroll reveal, parallax 2D khusus desktop
│   └── app.js              # Logika navigasi, timer fokus + chime, topik, ide, pencarian
└── assets/
    └── images/
        └── README.md       # Panduan menyalin 6 aset dari Drive (02 - Aset Visual)
```

## Memasang Aset Visual dari Google Drive

Dashboard sudah langsung berfungsi meskipun folder `assets/images/` masih kosong (menggunakan latar danau & logo SVG bawaan). Untuk mengaktifkan ilustrasi finalmu, unduh lalu salin 6 berkas berikut dari Google Drive `Muara / 02 - Aset Visual/` ke `assets/images/`:

1. `01_Logo_Ikon_Muara.png` (dari `01 - Logo/`)
2. `02_Logo_Wordmark_Muara.png` (dari `01 - Logo/`)
3. `01_Latar_Danau_Maskot_Terang.jpg` (dari `02 - Latar Utama (Danau)/`)
4. `02_Latar_Danau_Maskot_Gelap.jpg` (dari `02 - Latar Utama (Danau)/`)
5. `01_Maskot_Final_Ferdiansyah.png` (dari `03 - Maskot & Ilustrasi/` — opsional, aktifkan lewat **Arsip → Pengaturan Visual → Layer Maskot 2D Terpisah** jika latar danau belum memuat maskot)
6. `02_Ilustrasi_Ruang_Belajar.jpg` (dari `03 - Maskot & Ilustrasi/`)

> **Tip Performa:** Kompres gambar latar danau ke JPG/WebP ringan (< 250 KB per file) supaya transisi tema Pagi ↔ Malam terasa instan. Jangan pernah mengunggah foto wajah asli atau isi folder `99 - Arsip Nonaktif & Draf Lama`.

## Cara Deploy ke GitHub Pages Baru

1. Buat repositori GitHub baru khusus `muara` (terpisah dari repo proyek lama).
2. Ekstrak seluruh isi ZIP ini (bukan foldernya saja — pastikan `index.html` berada tepat di root repo) lalu unggah ke branch `main`.
3. Buka **Settings → Pages → Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` / `/ (root)` → klik **Save**.
4. Tunggu ~1 menit hingga tautan GitHub Pages aktif.

## Fitur Utama

- **Dermaga (Beranda):** Sapaan personal adaptif waktu, fokus harian yang dapat diedit, Timer Fokus Tenang (`tabular-nums` + chime Web Audio lembut), Aliran Topik Belajar 4 langkah, pratinjau Kolam Ide (3 terbaru), dan Jejak Santai / Arsip.
- **Ruang Belajar:** Detail topik mandiri berisi 4 fungsi pendukung (*Peta Topik & Checklist*, *Katalog Riset & Tautan*, *Tautan Arsip / Drive*, dan *Catatan & Evaluasi Santai*).
- **Kolam Ide:** Input cepat satu baris, filter kategori, dan konversi satu klik dari ide menjadi topik belajar aktif.
- **Arsip & Backup Data:** Topik selesai, ide terarsip, riwayat sesi fokus, ekspor/impor JSON (siap disimpan ke folder Drive `04 - Backup Data`), serta pengaturan visual.
- **Pencarian Cepat:** Tekan `Ctrl+K` (atau `/` saat tidak sedang mengetik) untuk mencari topik, ide, atau referensi secara instan.
- **Arsitektur Siap Berkembang:** Daftar dunia di `js/config.js` sudah modular — nanti saat dunia mandiri baru siap dibangun, cukup tambahkan satu entri di konfigurasi tanpa membongkar tampilan dermaga utama.

## Catatan Penyimpanan Data

Semua data (topik, ide, catatan, sesi fokus, tema) disimpan secara lokal di browser (`localStorage`). Lakukan **Ekspor JSON** secara berkala lewat menu **Arsip → Data & Backup Lokal** dan simpan berkasnya ke Google Drive `Muara / 04 - Backup Data/`.
