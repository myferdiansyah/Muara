/**
 * Muara v2 — Logika Aplikasi Dunia Utama (Vanilla JS, tanpa dependensi eksternal)
 */
(() => {
  const cfg = window.MUARA_CONFIG;
  const store = window.MuaraStore;

  let state = store.load();
  let currentView = 'dermaga';
  let topicFilter = 'Semua';
  let ideaFilter = 'Semua';
  let selectedTopicId = state.topics[0]?.id || null;
  let lastCreatedIdeaId = null;
  let editingTopicId = null;

  // Timer Fokus Tenang state
  const timer = {
    totalSeconds: (state.settings.timerMinutes || 25) * 60,
    remainingSeconds: (state.settings.timerMinutes || 25) * 60,
    running: false,
    intervalId: null,
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatTime(totalSec) {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }

  function formatDateShort(iso) {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
      }).format(new Date(iso));
    } catch {
      return '';
    }
  }

  function getGreetingText() {
    const hour = new Date().getHours();
    if (hour < 11) return `Selamat pagi, ${cfg.ownerName}`;
    if (hour < 15) return `Selamat siang, ${cfg.ownerName}`;
    if (hour < 18) return `Selamat sore, ${cfg.ownerName}`;
    return `Selamat malam, ${cfg.ownerName}`;
  }

  function getTodayDateString() {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return 'Hari ini';
    }
  }

  function todaySessionsCount() {
    const today = new Date().toISOString().slice(0, 10);
    return state.focusSessions.filter((s) => (s.completedAt || '').slice(0, 10) === today).length;
  }

  function toast(message) {
    const wrap = document.getElementById('toastWrap');
    if (!wrap) return;
    const el = document.createElement('div');
    el.className = 'muara-toast muara-toast-enter';
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 280ms ease';
      setTimeout(() => el.remove(), 300);
    }, 2400);
  }

  function persist() {
    store.save(state);
  }

  // Gentle synthesized chime via Web Audio API (no external audio files)
  function playGentleChime() {
    if (!state.settings.timerSound) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [528, 660];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const start = ctx.currentTime + idx * 0.28;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.09, start + 0.08);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.45);
      });
    } catch {
      // Abaikan jika browser membatasi autoplay audio
    }
  }

  // Safe image loader (graceful fallback without broken icons)
  function bindOptionalAssets() {
    const lightImg = document.getElementById('scenePhotoLight');
    const darkImg = document.getElementById('scenePhotoDark');
    const lightLayer = document.getElementById('sceneLayerLight');
    const darkLayer = document.getElementById('sceneLayerDark');
    const logoImg = document.getElementById('brandLogoImg');
    const studyBannerImg = document.getElementById('studyBannerImg');
    const mascotImg = document.getElementById('mascotDockImg');

    if (lightImg) {
      lightImg.src = cfg.assets.lakeLight;
      lightImg.onload = () => {
        lightImg.classList.add('is-loaded');
        lightLayer?.classList.add('has-photo');
      };
      lightImg.onerror = () => lightImg.remove();
    }

    if (darkImg) {
      darkImg.src = cfg.assets.lakeDark;
      darkImg.onload = () => {
        darkImg.classList.add('is-loaded');
        darkLayer?.classList.add('has-photo');
      };
      darkImg.onerror = () => darkImg.remove();
    }

    if (logoImg) {
      logoImg.src = cfg.assets.logoIcon;
      logoImg.onload = () => logoImg.classList.add('is-loaded');
      logoImg.onerror = () => logoImg.remove();
    }

    if (studyBannerImg) {
      studyBannerImg.src = cfg.assets.studyBanner;
      studyBannerImg.onload = () => studyBannerImg.classList.add('is-loaded');
      studyBannerImg.onerror = () => studyBannerImg.remove();
    }

    if (mascotImg) {
      mascotImg.src = cfg.assets.mascot2D;
      mascotImg.onload = () => updateMascotVisibility();
      mascotImg.onerror = () => {
        const dock = document.getElementById('mascotDock');
        dock?.classList.remove('is-enabled');
        mascotImg.style.display = 'none';
      };
    }

    updateMascotVisibility();
  }

  function updateMascotVisibility() {
    const dock = document.getElementById('mascotDock');
    const img = document.getElementById('mascotDockImg');
    if (!dock || !img) return;
    if (state.settings.separateMascot && img.complete && img.naturalWidth > 0) {
      dock.classList.add('is-enabled');
    } else if (!state.settings.separateMascot) {
      dock.classList.remove('is-enabled');
    }
  }

  // Navigation
  function navigate(view) {
    const allowed = ['dermaga', 'belajar', 'ide', 'arsip'];
    currentView = allowed.includes(view) ? view : 'dermaga';
    document.body.dataset.activeView = currentView;
    if (location.hash !== `#${currentView}`) {
      history.replaceState(null, '', `#${currentView}`);
    }
    document.querySelectorAll('.view-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.view === currentView);
    });
    document.querySelectorAll('.nav-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.nav === currentView);
    });
    renderAll();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Timer functions
  function updateTimerUI() {
    const display = document.getElementById('timerDisplay');
    const pillTime = document.getElementById('timerPillTime');
    const toggleBtn = document.getElementById('timerToggleBtn');
    const card = document.getElementById('timerCard');
    const pill = document.getElementById('timerPillBtn');
    const sub = document.getElementById('timerSub');

    const formatted = formatTime(timer.remainingSeconds);
    if (display) display.textContent = formatted;
    if (pillTime) pillTime.textContent = formatted;
    if (toggleBtn) toggleBtn.textContent = timer.running ? 'Jeda' : (timer.remainingSeconds < timer.totalSeconds ? 'Lanjut' : 'Mulai');
    if (card) card.classList.toggle('muara-timer-active', timer.running);
    if (pill) pill.classList.toggle('muara-timer-active', timer.running);
    if (sub) {
      const count = todaySessionsCount();
      sub.textContent = count > 0
        ? `${count} sesi fokus selesai hari ini`
        : 'Belum ada sesi hari ini • santai saja';
    }

    document.querySelectorAll('.preset-btn').forEach((btn) => {
      const mins = Number(btn.dataset.mins);
      btn.classList.toggle('is-active', mins * 60 === timer.totalSeconds);
    });
  }

  function startTimer() {
    if (timer.running) return;
    timer.running = true;
    timer.intervalId = setInterval(() => {
      if (timer.remainingSeconds > 0) {
        timer.remainingSeconds -= 1;
        updateTimerUI();
      } else {
        pauseTimer();
        const mins = Math.round(timer.totalSeconds / 60);
        state.focusSessions.unshift({
          id: store.uid('ses'),
          minutes: mins,
          completedAt: new Date().toISOString(),
        });
        state.focusSessions = state.focusSessions.slice(0, 30);
        persist();
        timer.remainingSeconds = timer.totalSeconds;
        updateTimerUI();
        playGentleChime();
        toast(`Sesi fokus ${mins} menit selesai. Istirahat sebentar.`);
        renderArchive();
      }
    }, 1000);
    updateTimerUI();
  }

  function pauseTimer() {
    timer.running = false;
    if (timer.intervalId) {
      clearInterval(timer.intervalId);
      timer.intervalId = null;
    }
    updateTimerUI();
  }

  function resetTimer() {
    pauseTimer();
    timer.remainingSeconds = timer.totalSeconds;
    updateTimerUI();
  }

  function setTimerMinutes(mins) {
    pauseTimer();
    state.settings.timerMinutes = mins;
    timer.totalSeconds = mins * 60;
    timer.remainingSeconds = mins * 60;
    persist();
    updateTimerUI();
  }

  // Renderers
  function renderHero() {
    const titleEl = document.getElementById('heroGreeting');
    const dateEl = document.getElementById('heroDate');
    const focusEl = document.getElementById('heroFocusText');
    if (titleEl) titleEl.textContent = getGreetingText();
    if (dateEl) dateEl.textContent = getTodayDateString();
    if (focusEl) focusEl.textContent = state.dailyFocus || 'Ketuk untuk menulis fokus kecil hari ini...';
  }

  function renderStageBar(topic) {
    const stageNames = cfg.learningStages;
    const current = Math.max(1, Math.min(4, Number(topic.stage) || 1));
    const bars = stageNames.map((name, i) => {
      const idx = i + 1;
      const cls = idx < current ? 'is-done' : idx === current ? 'is-current' : '';
      return `<button type="button" class="stage-step ${cls}" data-action="set-stage" data-id="${escapeHtml(topic.id)}" data-stage="${idx}" title="Langkah ${idx}: ${escapeHtml(name)}" aria-label="Atur tahap ${escapeHtml(name)}"></button>`;
    }).join('');
    return `
      <div class="stage-bar" role="group" aria-label="Progres 4 langkah belajar">${bars}</div>
      <div class="stage-label-row">
        <span>Tahap ${current}/4: ${escapeHtml(stageNames[current - 1])}</span>
        <span>${Math.round((current / 4) * 100)}%</span>
      </div>
    `;
  }

  function renderHomeTopics() {
    const grid = document.getElementById('homeTopicsGrid');
    if (!grid) return;
    const list = state.topics.filter((t) => topicFilter === 'Semua' || t.status === topicFilter);

    if (list.length === 0) {
      grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;">Belum ada topik pada filter "${escapeHtml(topicFilter)}". Tambahkan topik baru untuk mulai mengalir.</div>`;
      return;
    }

    grid.innerHTML = list.map((topic, idx) => {
      const doneSteps = (topic.steps || []).filter((s) => s.done).length;
      const totalSteps = (topic.steps || []).length;
      const badgeCls = topic.status === 'Berjalan' ? 'chip' : 'chip chip--gold';
      return `
        <article class="topic-card muara-card muara-card-interactive muara-reveal is-visible delay-${Math.min(4, idx + 1)}">
          <div class="topic-card-top">
            <span class="${badgeCls}">${escapeHtml(topic.status)}</span>
            <span class="topic-meta-count">${escapeHtml(topic.source || 'Mandiri')}</span>
          </div>
          <h3 class="topic-title">${escapeHtml(topic.title)}</h3>
          ${renderStageBar(topic)}
          <p class="topic-next"><strong>Berikutnya:</strong> ${escapeHtml(topic.nextStep || 'Belum ditetapkan.')}</p>
          <div class="topic-card-foot">
            <span class="topic-meta-count">${doneSteps}/${totalSteps} ceklis</span>
            <button type="button" class="btn btn-secondary btn-sm" data-action="open-topic" data-id="${escapeHtml(topic.id)}">Buka Ruang →</button>
          </div>
        </article>
      `;
    }).join('');
  }

  function renderIdeaRow(idea) {
    const rippleClass = idea.id === lastCreatedIdeaId ? 'muara-idea-new' : '';
    const tagClass = idea.tag === 'Proyek' ? 'chip chip--river' : idea.tag === 'Catatan' ? 'chip chip--gold' : 'chip';
    return `
      <div class="idea-item ${rippleClass}">
        <div class="idea-item-body">
          <p class="idea-text">${escapeHtml(idea.text)}</p>
          <div class="idea-meta">
            <span class="${tagClass}">${escapeHtml(idea.tag || 'Topik')}</span>
            <span>${formatDateShort(idea.createdAt)}</span>
          </div>
        </div>
        <div class="idea-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="promote-idea" data-id="${escapeHtml(idea.id)}" title="Jadikan Topik Belajar">+ Topik</button>
          <button type="button" class="btn btn-ghost btn-sm" data-action="archive-idea" data-id="${escapeHtml(idea.id)}" title="Simpan ke Arsip">Arsip</button>
        </div>
      </div>
    `;
  }

  function renderHomeIdeas() {
    const listEl = document.getElementById('homeIdeasList');
    if (!listEl) return;
    const activeIdeas = state.ideas.filter((i) => !i.archived).slice(0, 3);
    if (activeIdeas.length === 0) {
      listEl.innerHTML = `<div class="empty-state">Kolam ide sedang tenang. Tulis satu gagasan singkat di atas.</div>`;
      return;
    }
    listEl.innerHTML = activeIdeas.map(renderIdeaRow).join('');
  }

  function renderHomeArchive() {
    const listEl = document.getElementById('homeArchiveList');
    if (!listEl) return;
    const items = [];
    state.archivedTopics.slice(0, 2).forEach((t) => {
      items.push(`
        <div class="archive-item">
          <div class="idea-item-body">
            <p class="idea-text">${escapeHtml(t.title)}</p>
            <div class="idea-meta">
              <span class="chip">Topik selesai</span>
              <span>${formatDateShort(t.completedAt)}</span>
            </div>
          </div>
        </div>
      `);
    });
    state.focusSessions.slice(0, 2).forEach((s) => {
      items.push(`
        <div class="archive-item">
          <div class="idea-item-body">
            <p class="idea-text">Sesi fokus tenang ${escapeHtml(s.minutes)} menit</p>
            <div class="idea-meta">
              <span class="chip chip--gold">Fokus</span>
              <span>${formatDateShort(s.completedAt)}</span>
            </div>
          </div>
        </div>
      `);
    });
    if (items.length === 0) {
      listEl.innerHTML = `<div class="empty-state">Belum ada jejak baru. Selesaikan 1 sesi fokus atau arsipkan topik nanti.</div>`;
      return;
    }
    listEl.innerHTML = items.join('');
  }

  function renderStudyView() {
    const sidebar = document.getElementById('studySidebar');
    const detail = document.getElementById('studyDetail');
    if (!sidebar || !detail) return;

    if (state.topics.length === 0) {
      sidebar.innerHTML = `<div class="empty-state">Belum ada topik aktif.</div>`;
      detail.innerHTML = `<div class="empty-state">Tambahkan topik baru untuk membuka Ruang Belajar.</div>`;
      return;
    }

    if (!state.topics.some((t) => t.id === selectedTopicId)) {
      selectedTopicId = state.topics[0].id;
    }

    sidebar.innerHTML = state.topics.map((t) => `
      <button type="button" class="sidebar-topic-btn ${t.id === selectedTopicId ? 'is-active' : ''}" data-action="select-topic" data-id="${escapeHtml(t.id)}">
        <span class="sidebar-topic-title">${escapeHtml(t.title)}</span>
        <span class="sidebar-topic-meta">${escapeHtml(t.status)} • Tahap ${t.stage || 1}/4</span>
      </button>
    `).join('');

    const topic = state.topics.find((t) => t.id === selectedTopicId);
    if (!topic) return;

    const stepsHtml = (topic.steps || []).length
      ? topic.steps.map((s) => `
          <div class="checklist-item">
            <label class="checklist-label ${s.done ? 'is-checked' : ''}">
              <input type="checkbox" ${s.done ? 'checked' : ''} data-action="toggle-step" data-topic="${escapeHtml(topic.id)}" data-step="${escapeHtml(s.id)}">
              <span>${escapeHtml(s.text)}</span>
            </label>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-action="del-step" data-topic="${escapeHtml(topic.id)}" data-step="${escapeHtml(s.id)}" aria-label="Hapus langkah">×</button>
          </div>
        `).join('')
      : `<div class="empty-state" style="padding:0.75rem;">Belum ada langkah kecil.</div>`;

    const resHtml = (topic.resources || []).length
      ? topic.resources.map((r) => `
          <div class="resource-link">
            <a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(r.label)} ↗</a>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-action="del-resource" data-topic="${escapeHtml(topic.id)}" data-res="${escapeHtml(r.id)}" aria-label="Hapus tautan">×</button>
          </div>
        `).join('')
      : `<div class="empty-state" style="padding:0.75rem;">Tambahkan link YouTube, artikel, atau TradingView.</div>`;

    const driveHtml = (topic.driveLinks || []).length
      ? topic.driveLinks.map((d) => `
          <div class="resource-link">
            <a href="${escapeHtml(d.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(d.label)} ↗</a>
            <button type="button" class="btn btn-danger-ghost btn-sm" data-action="del-drive" data-topic="${escapeHtml(topic.id)}" data-drive="${escapeHtml(d.id)}" aria-label="Hapus tautan arsip">×</button>
          </div>
        `).join('')
      : `<div class="empty-state" style="padding:0.75rem;">Simpan tautan Drive / AppFlowy / dokumen terkait.</div>`;

    const stageBtns = cfg.learningStages.map((name, i) => `
      <button type="button" class="stage-chip-btn ${(topic.stage || 1) === i + 1 ? 'is-active' : ''}" data-action="set-stage" data-id="${escapeHtml(topic.id)}" data-stage="${i + 1}">
        ${i + 1}. ${escapeHtml(name)}
      </button>
    `).join('');

    detail.innerHTML = `
      <div class="workspace-header-top">
        <div>
          <span class="${topic.status === 'Berjalan' ? 'chip' : 'chip chip--gold'}">${escapeHtml(topic.status)} • ${escapeHtml(topic.source || 'Mandiri')}</span>
          <h2>${escapeHtml(topic.title)}</h2>
          <p class="topic-next"><strong>Langkah berikutnya:</strong> ${escapeHtml(topic.nextStep || 'Belum ditetapkan.')}</p>
        </div>
        <div class="workspace-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-action="edit-topic" data-id="${escapeHtml(topic.id)}">Edit</button>
          <button type="button" class="btn btn-secondary btn-sm" data-action="complete-topic" data-id="${escapeHtml(topic.id)}">Selesai → Arsip</button>
          <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-topic" data-id="${escapeHtml(topic.id)}">Hapus</button>
        </div>
      </div>

      <div>
        <div style="font-size:0.78rem; color:var(--muara-text-muted); margin-bottom:0.45rem; font-weight:600;">Posisi Aliran Belajar (4 Langkah)</div>
        <div class="stage-chips-inline">${stageBtns}</div>
      </div>

      <div class="workspace-subgrid">
        <section class="sub-pillar">
          <h3>Peta Topik &amp; Checklist</h3>
          <div id="stepsList">${stepsHtml}</div>
          <form class="inline-add-form" data-form="add-step" data-topic="${escapeHtml(topic.id)}">
            <input class="field-input" name="text" placeholder="Tambah langkah kecil..." required>
            <button type="submit" class="btn btn-primary btn-sm">+</button>
          </form>
        </section>

        <section class="sub-pillar">
          <h3>Katalog Riset &amp; Tautan</h3>
          <div>${resHtml}</div>
          <form class="inline-add-form" data-form="add-resource" data-topic="${escapeHtml(topic.id)}">
            <input class="field-input" name="label" placeholder="Judul sumber" required>
            <input class="field-input" name="url" placeholder="https://..." required>
            <button type="submit" class="btn btn-primary btn-sm">+</button>
          </form>
        </section>

        <section class="sub-pillar">
          <h3>Arsip Drive / Dokumen</h3>
          <div>${driveHtml}</div>
          <form class="inline-add-form" data-form="add-drive" data-topic="${escapeHtml(topic.id)}">
            <input class="field-input" name="label" placeholder="Nama dokumen" required>
            <input class="field-input" name="url" placeholder="Link Drive / AppFlowy" required>
            <button type="submit" class="btn btn-primary btn-sm">+</button>
          </form>
        </section>

        <section class="sub-pillar">
          <h3>Catatan &amp; Evaluasi Santai</h3>
          <textarea class="field-textarea" data-action="save-notes" data-topic="${escapeHtml(topic.id)}" placeholder="Tulis ringkasan singkat atau refleksi santai di sini (tersimpan otomatis)...">${escapeHtml(topic.notes || '')}</textarea>
        </section>
      </div>
    `;
  }

  function renderFullIdeas() {
    const listEl = document.getElementById('fullIdeasList');
    if (!listEl) return;
    const filtered = state.ideas
      .filter((i) => !i.archived)
      .filter((i) => ideaFilter === 'Semua' || i.tag === ideaFilter);

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="empty-state">Tidak ada ide pada kategori "${escapeHtml(ideaFilter)}".</div>`;
      return;
    }
    listEl.innerHTML = filtered.map(renderIdeaRow).join('');
  }

  function renderArchive() {
    const topicsEl = document.getElementById('archiveTopicsList');
    const ideasEl = document.getElementById('archiveIdeasList');
    const sessionsEl = document.getElementById('archiveSessionsList');
    const separateToggle = document.getElementById('settingSeparateMascot');
    const soundToggle = document.getElementById('settingTimerSound');

    if (separateToggle) separateToggle.checked = Boolean(state.settings.separateMascot);
    if (soundToggle) soundToggle.checked = Boolean(state.settings.timerSound);

    if (topicsEl) {
      topicsEl.innerHTML = state.archivedTopics.length
        ? state.archivedTopics.map((t) => `
            <div class="archive-item">
              <div class="idea-item-body">
                <p class="idea-text"><strong>${escapeHtml(t.title)}</strong></p>
                <div class="idea-meta">
                  <span class="chip">${escapeHtml(t.source || 'Mandiri')}</span>
                  <span>Selesai ${formatDateShort(t.completedAt)}</span>
                </div>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" data-action="restore-topic" data-id="${escapeHtml(t.id)}">Pulihkan</button>
            </div>
          `).join('')
        : `<div class="empty-state">Belum ada topik yang diselesaikan.</div>`;
    }

    if (ideasEl) {
      const archivedIdeas = state.ideas.filter((i) => i.archived);
      ideasEl.innerHTML = archivedIdeas.length
        ? archivedIdeas.map((i) => `
            <div class="archive-item">
              <div class="idea-item-body">
                <p class="idea-text">${escapeHtml(i.text)}</p>
                <div class="idea-meta">
                  <span class="chip chip--river">${escapeHtml(i.tag || 'Topik')}</span>
                  <span>${formatDateShort(i.createdAt)}</span>
                </div>
              </div>
              <div class="idea-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-action="unarchive-idea" data-id="${escapeHtml(i.id)}">Aktifkan</button>
                <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete-idea" data-id="${escapeHtml(i.id)}">×</button>
              </div>
            </div>
          `).join('')
        : `<div class="empty-state">Belum ada ide di arsip.</div>`;
    }

    if (sessionsEl) {
      sessionsEl.innerHTML = state.focusSessions.length
        ? state.focusSessions.slice(0, 12).map((s) => `
            <div class="archive-item">
              <div class="idea-item-body">
                <p class="idea-text">Fokus tenang ${escapeHtml(s.minutes)} menit</p>
                <div class="idea-meta">
                  <span class="chip chip--gold">Selesai</span>
                  <span>${formatDateShort(s.completedAt)}</span>
                </div>
              </div>
            </div>
          `).join('')
        : `<div class="empty-state">Riwayat sesi fokus akan muncul otomatis setelah timer selesai.</div>`;
    }
  }

  function renderAll() {
    renderHero();
    updateTimerUI();
    renderHomeTopics();
    renderHomeIdeas();
    renderHomeArchive();
    if (currentView === 'belajar') renderStudyView();
    if (currentView === 'ide') renderFullIdeas();
    if (currentView === 'arsip') renderArchive();
  }

  // Modals
  function openTopicModal(topic = null) {
    editingTopicId = topic ? topic.id : null;
    const modal = document.getElementById('topicModal');
    const title = document.getElementById('topicModalTitle');
    const form = document.getElementById('topicForm');
    if (!modal || !form) return;
    if (title) title.textContent = topic ? 'Edit Topik Belajar' : 'Tambah Topik Belajar';
    form.title.value = topic?.title || '';
    form.source.value = topic?.source || '';
    form.status.value = topic?.status || 'Berjalan';
    form.nextStep.value = topic?.nextStep || '';
    modal.classList.add('is-open');
    setTimeout(() => form.title.focus(), 50);
  }

  function closeModals() {
    document.querySelectorAll('.modal-backdrop.is-open').forEach((m) => m.classList.remove('is-open'));
  }

  function openSearchModal() {
    const modal = document.getElementById('searchModal');
    const input = document.getElementById('searchInput');
    if (!modal || !input) return;
    modal.classList.add('is-open');
    input.value = '';
    renderSearchResults('');
    setTimeout(() => input.focus(), 50);
  }

  function renderSearchResults(query) {
    const wrap = document.getElementById('searchResults');
    if (!wrap) return;
    const q = query.trim().toLowerCase();
    const hits = [];

    state.topics.forEach((t) => {
      const hay = `${t.title} ${t.source} ${t.nextStep} ${t.notes}`.toLowerCase();
      if (!q || hay.includes(q)) {
        hits.push({
          type: 'Topik',
          label: t.title,
          sub: t.source || t.status,
          target: 'topic',
          id: t.id,
        });
      }
    });

    state.ideas.filter((i) => !i.archived).forEach((i) => {
      if (!q || `${i.text} ${i.tag}`.toLowerCase().includes(q)) {
        hits.push({
          type: 'Ide',
          label: i.text,
          sub: i.tag || 'Kolam Ide',
          target: 'ide',
          id: i.id,
        });
      }
    });

    state.archivedTopics.forEach((t) => {
      if (q && t.title.toLowerCase().includes(q)) {
        hits.push({
          type: 'Arsip',
          label: t.title,
          sub: 'Topik selesai',
          target: 'arsip',
          id: t.id,
        });
      }
    });

    if (hits.length === 0) {
      wrap.innerHTML = `<div class="empty-state">Tidak ditemukan hasil untuk "${escapeHtml(query)}".</div>`;
      return;
    }

    wrap.innerHTML = hits.slice(0, 12).map((h) => `
      <button type="button" class="search-result-btn" data-search-target="${h.target}" data-id="${escapeHtml(h.id)}">
        <div style="min-width:0;">
          <div style="font-size:0.88rem; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(h.label)}</div>
          <div style="font-size:0.76rem; color:var(--muara-text-muted);">${escapeHtml(h.sub)}</div>
        </div>
        <span class="chip">${h.type}</span>
      </button>
    `).join('');
  }

  // Idea addition helper
  function addIdea(text, tag) {
    const clean = text.trim();
    if (!clean) return;
    const idea = {
      id: store.uid('ide'),
      text: clean,
      tag: tag || 'Topik',
      archived: false,
      createdAt: new Date().toISOString(),
    };
    state.ideas.unshift(idea);
    lastCreatedIdeaId = idea.id;
    persist();
    renderHomeIdeas();
    if (currentView === 'ide') renderFullIdeas();
    toast('Ide baru masuk ke Kolam Ide.');
    setTimeout(() => { lastCreatedIdeaId = null; }, 650);
  }

  // Event Delegation
  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      navigate(navBtn.dataset.nav);
      return;
    }

    const filterBtn = e.target.closest('[data-topic-filter]');
    if (filterBtn) {
      topicFilter = filterBtn.dataset.topicFilter;
      document.querySelectorAll('[data-topic-filter]').forEach((b) => b.classList.toggle('is-active', b === filterBtn));
      renderHomeTopics();
      return;
    }

    const ideaFilterBtn = e.target.closest('[data-idea-filter]');
    if (ideaFilterBtn) {
      ideaFilter = ideaFilterBtn.dataset.ideaFilter;
      document.querySelectorAll('[data-idea-filter]').forEach((b) => b.classList.toggle('is-active', b === ideaFilterBtn));
      renderFullIdeas();
      return;
    }

    const presetBtn = e.target.closest('.preset-btn');
    if (presetBtn) {
      setTimerMinutes(Number(presetBtn.dataset.mins));
      return;
    }

    const searchRes = e.target.closest('.search-result-btn');
    if (searchRes) {
      const target = searchRes.dataset.searchTarget;
      closeModals();
      if (target === 'topic') {
        selectedTopicId = searchRes.dataset.id;
        navigate('belajar');
      } else {
        navigate(target);
      }
      return;
    }

    const actBtn = e.target.closest('[data-action]');
    if (!actBtn) {
      if (e.target.classList.contains('modal-backdrop')) closeModals();
      return;
    }

    const action = actBtn.dataset.action;
    const id = actBtn.dataset.id;

    if (action === 'open-topic') {
      selectedTopicId = id;
      navigate('belajar');
    } else if (action === 'select-topic') {
      selectedTopicId = id;
      renderStudyView();
    } else if (action === 'set-stage') {
      const topic = state.topics.find((t) => t.id === id);
      if (topic) {
        topic.stage = Number(actBtn.dataset.stage);
        topic.updatedAt = new Date().toISOString();
        persist();
        renderHomeTopics();
        if (currentView === 'belajar') renderStudyView();
      }
    } else if (action === 'edit-topic') {
      const topic = state.topics.find((t) => t.id === id);
      if (topic) openTopicModal(topic);
    } else if (action === 'complete-topic') {
      const idx = state.topics.findIndex((t) => t.id === id);
      if (idx >= 0) {
        const [done] = state.topics.splice(idx, 1);
        state.archivedTopics.unshift({
          id: store.uid('arc'),
          title: done.title,
          source: done.source,
          notes: done.notes,
          completedAt: new Date().toISOString(),
        });
        persist();
        selectedTopicId = state.topics[0]?.id || null;
        renderAll();
        toast('Topik dipindahkan ke Arsip / Jejak Santai.');
      }
    } else if (action === 'delete-topic') {
      if (!confirm('Hapus topik ini dari daftar belajar?')) return;
      state.topics = state.topics.filter((t) => t.id !== id);
      selectedTopicId = state.topics[0]?.id || null;
      persist();
      renderAll();
      toast('Topik dihapus.');
    } else if (action === 'restore-topic') {
      const idx = state.archivedTopics.findIndex((t) => t.id === id);
      if (idx >= 0) {
        const [arc] = state.archivedTopics.splice(idx, 1);
        state.topics.unshift({
          id: store.uid('topik'),
          title: arc.title,
          source: arc.source || 'Mandiri',
          status: 'Berjalan',
          stage: 2,
          nextStep: 'Tentukan langkah lanjutan topik ini.',
          steps: [],
          resources: [],
          driveLinks: [],
          notes: arc.notes || '',
          updatedAt: new Date().toISOString(),
        });
        persist();
        renderAll();
        toast('Topik dipulihkan ke Aliran Topik Belajar.');
      }
    } else if (action === 'promote-idea') {
      const idea = state.ideas.find((i) => i.id === id);
      if (idea) {
        idea.archived = true;
        const newTopic = {
          id: store.uid('topik'),
          title: idea.text.slice(0, 72),
          source: 'Dari Kolam Ide',
          status: 'Berjalan',
          stage: 1,
          nextStep: 'Tulis pertanyaan awal atau sumber pertama.',
          steps: [],
          resources: [],
          driveLinks: [],
          notes: idea.text,
          updatedAt: new Date().toISOString(),
        };
        state.topics.unshift(newTopic);
        selectedTopicId = newTopic.id;
        persist();
        renderAll();
        toast('Ide diangkat jadi Topik Belajar baru.');
      }
    } else if (action === 'archive-idea') {
      const idea = state.ideas.find((i) => i.id === id);
      if (idea) {
        idea.archived = true;
        persist();
        renderAll();
        toast('Ide disimpan ke Arsip.');
      }
    } else if (action === 'unarchive-idea') {
      const idea = state.ideas.find((i) => i.id === id);
      if (idea) {
        idea.archived = false;
        persist();
        renderAll();
      }
    } else if (action === 'delete-idea') {
      state.ideas = state.ideas.filter((i) => i.id !== id);
      persist();
      renderAll();
    } else if (action === 'del-step') {
      const t = state.topics.find((x) => x.id === actBtn.dataset.topic);
      if (t) {
        t.steps = (t.steps || []).filter((s) => s.id !== actBtn.dataset.step);
        persist();
        renderStudyView();
      }
    } else if (action === 'del-resource') {
      const t = state.topics.find((x) => x.id === actBtn.dataset.topic);
      if (t) {
        t.resources = (t.resources || []).filter((r) => r.id !== actBtn.dataset.res);
        persist();
        renderStudyView();
      }
    } else if (action === 'del-drive') {
      const t = state.topics.find((x) => x.id === actBtn.dataset.topic);
      if (t) {
        t.driveLinks = (t.driveLinks || []).filter((d) => d.id !== actBtn.dataset.drive);
        persist();
        renderStudyView();
      }
    } else if (action === 'close-modal') {
      closeModals();
    }
  });

  // Checkbox toggle in study checklist
  document.addEventListener('change', (e) => {
    const cb = e.target.closest('[data-action="toggle-step"]');
    if (cb) {
      const t = state.topics.find((x) => x.id === cb.dataset.topic);
      const step = t?.steps?.find((s) => s.id === cb.dataset.step);
      if (step) {
        step.done = cb.checked;
        persist();
        renderHomeTopics();
        renderStudyView();
      }
      return;
    }

    if (e.target.id === 'settingSeparateMascot') {
      state.settings.separateMascot = e.target.checked;
      persist();
      updateMascotVisibility();
      if (e.target.checked) {
        const img = document.getElementById('mascotDockImg');
        if (!img || !img.naturalWidth) {
          toast('Salin 01_Maskot_Final_Ferdiansyah.png ke assets/images/ untuk menampilkan layer terpisah.');
        }
      }
    }

    if (e.target.id === 'settingTimerSound') {
      state.settings.timerSound = e.target.checked;
      persist();
    }
  });

  // Autosave notes textarea
  let notesTimer = null;
  document.addEventListener('input', (e) => {
    if (e.target.matches('[data-action="save-notes"]')) {
      const topicId = e.target.dataset.topic;
      const val = e.target.value;
      clearTimeout(notesTimer);
      notesTimer = setTimeout(() => {
        const t = state.topics.find((x) => x.id === topicId);
        if (t) {
          t.notes = val;
          t.updatedAt = new Date().toISOString();
          persist();
        }
      }, 250);
    }

    if (e.target.id === 'searchInput') {
      renderSearchResults(e.target.value);
    }
  });

  // Form submissions
  document.addEventListener('submit', (e) => {
    const form = e.target;
    if (form.id === 'homeIdeaForm' || form.id === 'fullIdeaForm') {
      e.preventDefault();
      addIdea(form.ideaText.value, form.ideaTag.value);
      form.ideaText.value = '';
      return;
    }

    if (form.id === 'topicForm') {
      e.preventDefault();
      const payload = {
        title: form.title.value.trim(),
        source: form.source.value.trim() || 'Mandiri',
        status: form.status.value,
        nextStep: form.nextStep.value.trim(),
      };
      if (!payload.title) return;
      if (editingTopicId) {
        const target = state.topics.find((t) => t.id === editingTopicId);
        if (target) Object.assign(target, payload, { updatedAt: new Date().toISOString() });
        toast('Topik diperbarui.');
      } else {
        const newTopic = {
          id: store.uid('topik'),
          ...payload,
          stage: 1,
          steps: [],
          resources: [],
          driveLinks: [],
          notes: '',
          updatedAt: new Date().toISOString(),
        };
        state.topics.unshift(newTopic);
        selectedTopicId = newTopic.id;
        toast('Topik belajar baru ditambahkan.');
      }
      persist();
      closeModals();
      renderAll();
      return;
    }

    const formType = form.dataset.form;
    if (formType === 'add-step') {
      e.preventDefault();
      const t = state.topics.find((x) => x.id === form.dataset.topic);
      const val = form.text.value.trim();
      if (t && val) {
        t.steps = t.steps || [];
        t.steps.push({ id: store.uid('stp'), text: val, done: false });
        persist();
        renderHomeTopics();
        renderStudyView();
      }
    } else if (formType === 'add-resource' || formType === 'add-drive') {
      e.preventDefault();
      const t = state.topics.find((x) => x.id === form.dataset.topic);
      const label = form.label.value.trim();
      const url = store.sanitizeUrl(form.url.value);
      if (!url) {
        toast('Masukkan URL http/https yang valid.');
        return;
      }
      if (t && label) {
        const key = formType === 'add-resource' ? 'resources' : 'driveLinks';
        t[key] = t[key] || [];
        t[key].push({ id: store.uid(formType === 'add-resource' ? 'res' : 'drv'), label, url });
        persist();
        renderStudyView();
      }
    }
  });

  // Static button bindings
  document.getElementById('timerToggleBtn')?.addEventListener('click', () => {
    timer.running ? pauseTimer() : startTimer();
  });
  document.getElementById('timerResetBtn')?.addEventListener('click', resetTimer);
  document.getElementById('timerPillBtn')?.addEventListener('click', () => {
    navigate('dermaga');
    document.getElementById('timerCard')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  document.getElementById('heroFocusBtn')?.addEventListener('click', () => {
    const next = prompt('Fokus utama hari ini:', state.dailyFocus);
    if (next !== null) {
      state.dailyFocus = next.trim();
      persist();
      renderHero();
    }
  });

  document.getElementById('addTopicBtnHome')?.addEventListener('click', () => openTopicModal());
  document.getElementById('addTopicBtnStudy')?.addEventListener('click', () => openTopicModal());
  document.getElementById('searchOpenBtn')?.addEventListener('click', openSearchModal);

  document.getElementById('exportDataBtn')?.addEventListener('click', () => {
    store.exportJson(state);
    toast('Backup JSON diunduh. Simpan ke Drive 04 - Backup Data.');
  });

  document.getElementById('importDataBtn')?.addEventListener('click', () => {
    document.getElementById('importFileInput')?.click();
  });

  document.getElementById('importFileInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        state = store.parseImportedJson(String(reader.result));
        persist();
        selectedTopicId = state.topics[0]?.id || null;
        renderAll();
        updateMascotVisibility();
        toast('Backup berhasil dipulihkan.');
      } catch (err) {
        toast(err.message || 'Gagal membaca file backup.');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  document.getElementById('resetDataBtn')?.addEventListener('click', () => {
    if (!confirm('Kembalikan data ke contoh awal? Pastikan sudah Ekspor JSON bila perlu.')) return;
    state = store.reset();
    persist();
    selectedTopicId = state.topics[0]?.id || null;
    resetTimer();
    renderAll();
    updateMascotVisibility();
    toast('Data dikembalikan ke contoh awal.');
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName);
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearchModal();
    } else if (e.key === '/' && !typing) {
      e.preventDefault();
      openSearchModal();
    } else if (e.key === 'Escape') {
      closeModals();
    }
  });

  // Boot
  bindOptionalAssets();
  const initialHash = location.hash.replace('#', '');
  navigate(['dermaga', 'belajar', 'ide', 'arsip'].includes(initialHash) ? initialHash : 'dermaga');
})();
