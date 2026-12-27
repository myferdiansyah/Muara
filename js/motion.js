/**
 * Sistem Gerak Calm Motion Muara v2:
 * - Inisialisasi & toggle tema Pagi <-> Malam (simpan ke localStorage)
 * - Reveal bertahap berbasis IntersectionObserver
 * - Parallax kursor 2D ringan (khusus desktop & non-reduced-motion)
 * - Generasi kunang-kunang halus khusus mode malam
 */
(() => {
  const root = document.documentElement;
  const themeKey = window.MUARA_CONFIG?.themeKey || 'muara-theme';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. Inisialisasi Tema Pagi / Malam
  const savedTheme = localStorage.getItem(themeKey);
  if (savedTheme === 'dark') {
    root.setAttribute('data-theme', 'dark');
  }

  function updateThemeButtons() {
    const isDark = root.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-label', isDark ? 'Ganti ke Tema Pagi' : 'Ganti ke Tema Malam');
      btn.setAttribute('title', isDark ? 'Ganti ke Tema Pagi' : 'Ganti ke Tema Malam');
      const sun = btn.querySelector('.icon-sun');
      const moon = btn.querySelector('.icon-moon');
      if (sun && moon) {
        sun.style.display = isDark ? 'block' : 'none';
        moon.style.display = isDark ? 'none' : 'block';
      }
    });
  }

  updateThemeButtons();

  document.addEventListener('click', (e) => {
    const toggle = e.target.closest('[data-theme-toggle]');
    if (!toggle) return;
    const isDark = root.getAttribute('data-theme') === 'dark';
    if (isDark) {
      root.removeAttribute('data-theme');
      localStorage.setItem(themeKey, 'light');
    } else {
      root.setAttribute('data-theme', 'dark');
      localStorage.setItem(themeKey, 'dark');
    }
    updateThemeButtons();
  });

  // 2. Kunang-kunang Mode Malam (8 titik cahaya lembut)
  const fireflyWrap = document.getElementById('sceneFireflies');
  if (fireflyWrap && !reducedMotion) {
    const positions = [
      { left: '16%', top: '24%', delay: '0s', dur: '12s' },
      { left: '28%', top: '62%', delay: '2.1s', dur: '15s' },
      { left: '54%', top: '34%', delay: '4.3s', dur: '11s' },
      { left: '66%', top: '52%', delay: '1.2s', dur: '14s' },
      { left: '74%', top: '28%', delay: '3.4s', dur: '16s' },
      { left: '82%', top: '64%', delay: '0.7s', dur: '13s' },
      { left: '88%', top: '44%', delay: '5.0s', dur: '12.5s' },
      { left: '42%', top: '76%', delay: '2.8s', dur: '14.5s' },
    ];
    positions.forEach((p) => {
      const dot = document.createElement('span');
      dot.className = 'muara-firefly';
      dot.style.left = p.left;
      dot.style.top = p.top;
      dot.style.animationDelay = p.delay;
      dot.style.animationDuration = p.dur;
      fireflyWrap.appendChild(dot);
    });
  }

  // 3. Reveal on Load & Scroll
  window.MuaraMotion = {
    observeReveals(scope = document) {
      const els = scope.querySelectorAll('.muara-reveal:not(.is-visible)');
      if (reducedMotion || !('IntersectionObserver' in window)) {
        els.forEach((el) => el.classList.add('is-visible'));
        return;
      }
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          obs.unobserve(entry.target);
        });
      }, { threshold: 0.08 });
      els.forEach((el) => io.observe(el));
    },
    setTheme(theme) {
      if (theme === 'dark') {
        root.setAttribute('data-theme', 'dark');
      } else {
        root.removeAttribute('data-theme');
      }
      localStorage.setItem(themeKey, theme);
      updateThemeButtons();
    },
  };

  window.MuaraMotion.observeReveals();

  // 4. Parallax Kursor 2D Halus (Desktop saja, berhenti di perangkat sentuh)
  if (canHover && !reducedMotion) {
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    window.addEventListener('mousemove', (e) => {
      tx = ((e.clientX / window.innerWidth) - 0.5) * 14;
      ty = ((e.clientY / window.innerHeight) - 0.5) * 10;
    }, { passive: true });

    const tick = () => {
      cx += (tx - cx) * 0.1;
      cy += (ty - cy) * 0.1;
      root.style.setProperty('--px', `${cx.toFixed(2)}px`);
      root.style.setProperty('--py', `${cy.toFixed(2)}px`);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
})();
