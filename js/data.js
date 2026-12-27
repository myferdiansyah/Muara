/**
 * Penyimpanan lokal (localStorage), data contoh awal, serta ekspor/impor JSON.
 * Seluruh data tersimpan di browser pengguna dan dapat dicadangkan ke folder
 * Google Drive "Muara / 04 - Backup Data".
 */
window.MuaraStore = (() => {
  const { storageKey } = window.MUARA_CONFIG;

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function createDefaultState() {
    const now = new Date().toISOString();
    return {
      dailyFocus: 'Tuntaskan 1 sesi fokus ICT Liquidity & rapikan catatan minggu ini',
      settings: {
        separateMascot: false,
        timerSound: true,
        timerMinutes: 25,
      },
      topics: [
        {
          id: uid('topik'),
          title: 'Forex ICT — Market Structure & Liquidity',
          source: '@innercircletrader • TradingView',
          status: 'Berjalan',
          stage: 3, // 1..4 (Praktik)
          nextStep: 'Tandai 3 contoh sweep liquidity pada chart sesi London di TradingView.',
          steps: [
            { id: uid('stp'), text: 'Pahami BOS vs MSS pada timeframe HTF', done: true },
            { id: uid('stp'), text: 'Latihan identifikasi FVG di replay TradingView', done: true },
            { id: uid('stp'), text: 'Catat 3 contoh liquidity sweep sesi London', done: false },
          ],
          resources: [
            { id: uid('res'), label: 'Channel The Inner Circle Trader', url: 'https://www.youtube.com/@innercircletrader' },
            { id: uid('res'), label: 'TradingView Chart', url: 'https://www.tradingview.com/' },
          ],
          driveLinks: [],
          notes: 'Fokus menjaga disiplin menunggu konfirmasi di area liquidity sebelum masuk setup. Tidak perlu terburu-buru.',
          updatedAt: now,
        },
        {
          id: uid('topik'),
          title: 'Modul Praktis SkillPedia',
          source: 'SkillPedia',
          status: 'Berjalan',
          stage: 2, // Eksplorasi
          nextStep: 'Lanjutkan 1 sub-modul dari akun SkillPedia baru dan buat ringkasan 3 poin.',
          steps: [
            { id: uid('stp'), text: 'Pilih jalur prioritas dari akun baru', done: true },
            { id: uid('stp'), text: 'Ringkas poin penting modul aktif', done: false },
          ],
          resources: [],
          driveLinks: [],
          notes: 'Fokus langsung pada penerapan nyata, bukan sekadar daftar isi panjang.',
          updatedAt: now,
        },
        {
          id: uid('topik'),
          title: 'Sistem Belajar Mandiri di AppFlowy',
          source: 'AppFlowy',
          status: 'Jeda',
          stage: 2,
          nextStep: 'Rapikan halaman topik utama agar selaras dengan Aliran Topik Muara.',
          steps: [
            { id: uid('stp'), text: 'Pindahkan catatan penting ke halaman berbasis topik', done: true },
            { id: uid('stp'), text: 'Tautkan catatan ringkas ke masing-masing topik Muara', done: false },
          ],
          resources: [
            { id: uid('res'), label: 'Situs Resmi AppFlowy', url: 'https://appflowy.io/' },
          ],
          driveLinks: [],
          notes: 'Ruang kerja berbasis topik terasa lebih ringan dan cocok untuk belajar mandiri.',
          updatedAt: now,
        },
      ],
      ideas: [
        {
          id: uid('ide'),
          text: 'Buat jurnal singkat evaluasi emosi sebelum & sesudah sesi chart malam',
          tag: 'Topik',
          archived: false,
          createdAt: now,
        },
        {
          id: uid('ide'),
          text: 'Kompres aset gambar danau pagi & malam ke WebP di bawah 250 KB sebelum deploy',
          tag: 'Proyek',
          archived: false,
          createdAt: now,
        },
        {
          id: uid('ide'),
          text: 'Siapkan template ringkasan 3 poin agar catatan dari video panjang tidak menumpuk',
          tag: 'Catatan',
          archived: false,
          createdAt: now,
        },
      ],
      archivedTopics: [
        {
          id: uid('arc'),
          title: 'Penataan Folder & Identitas Visual Muara v2',
          source: 'Proyek Muara',
          completedAt: now,
          notes: 'Fokus ke visual 2D dual tema, hapus beban 3D, dan rapikan struktur folder Drive.',
        },
      ],
      focusSessions: [],
    };
  }

  function sanitizeUrl(raw) {
    if (!raw || typeof raw !== 'string') return '';
    const trimmed = raw.trim();
    if (!trimmed) return '';
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    try {
      const parsed = new URL(withProto);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
      return '';
    } catch {
      return '';
    }
  }

  function load() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const base = createDefaultState();
      return {
        dailyFocus: typeof parsed.dailyFocus === 'string' ? parsed.dailyFocus : base.dailyFocus,
        settings: { ...base.settings, ...(parsed.settings || {}) },
        topics: Array.isArray(parsed.topics) ? parsed.topics : base.topics,
        ideas: Array.isArray(parsed.ideas) ? parsed.ideas : base.ideas,
        archivedTopics: Array.isArray(parsed.archivedTopics) ? parsed.archivedTopics : base.archivedTopics,
        focusSessions: Array.isArray(parsed.focusSessions) ? parsed.focusSessions : [],
      };
    } catch {
      return createDefaultState();
    }
  }

  function save(state) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  function exportJson(state) {
    const payload = {
      app: 'Muara v2',
      exportedAt: new Date().toISOString(),
      data: state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10);
    const a = document.createElement('a');
    a.href = url;
    a.download = `muara-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function parseImportedJson(text) {
    const parsed = JSON.parse(text);
    const candidate = parsed && parsed.data ? parsed.data : parsed;
    if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.topics)) {
      throw new Error('Format berkas backup Muara tidak valid.');
    }
    const base = createDefaultState();
    return {
      dailyFocus: typeof candidate.dailyFocus === 'string' ? candidate.dailyFocus : base.dailyFocus,
      settings: { ...base.settings, ...(candidate.settings || {}) },
      topics: candidate.topics,
      ideas: Array.isArray(candidate.ideas) ? candidate.ideas : [],
      archivedTopics: Array.isArray(candidate.archivedTopics) ? candidate.archivedTopics : [],
      focusSessions: Array.isArray(candidate.focusSessions) ? candidate.focusSessions : [],
    };
  }

  return {
    uid,
    load,
    save,
    reset: createDefaultState,
    exportJson,
    parseImportedJson,
    sanitizeUrl,
  };
})();
