/**
 * Konfigurasi Modular Proyek Muara (v2 — Dunia Utama 2D)
 *
 * Arsitektur navigasi dipisahkan dari tampilan agar nanti saat dunia mandiri
 * baru sudah siap dibuat, cukup tambahkan satu entri baru ke array `worlds`
 * tanpa perlu membongkar kode dermaga utama.
 */
window.MUARA_CONFIG = {
  appName: 'Muara',
  version: '2.0.0',
  ownerName: 'Ferdiansyah',
  storageKey: 'muara_v2_state',
  themeKey: 'muara-theme',

  assets: {
    logoIcon: 'assets/images/01_Logo_Ikon_Muara.png',
    lakeLight: 'assets/images/01_Latar_Danau_Maskot_Terang.jpg',
    lakeDark: 'assets/images/02_Latar_Danau_Maskot_Gelap.jpg',
    mascot2D: 'assets/images/01_Maskot_Final_Ferdiansyah.png',
    studyBanner: 'assets/images/02_Ilustrasi_Ruang_Belajar.jpg',
  },

  // 4 langkah aliran topik belajar pribadi
  learningStages: [
    'Penasaran',
    'Eksplorasi',
    'Praktik',
    'Refleksi',
  ],

  // Registri dunia (saat ini hanya Dunia Utama yang aktif)
  worlds: [
    {
      id: 'dermaga-utama',
      title: 'Dermaga Utama',
      status: 'active',
      route: '#dermaga',
    },
    /*
    Contoh pendaftaran dunia mandiri di masa depan:
    {
      id: 'nama-dunia-baru',
      title: 'Judul Dunia Baru',
      status: 'active',
      route: 'dunia/nama-dunia-baru/index.html',
    }
    */
  ],
};
