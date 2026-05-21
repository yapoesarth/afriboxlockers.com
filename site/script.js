/* ─────────────────────────────────────────────────────────
   Afribox — Landing page v3
   Animations :
     - Tilt 3D du phone selon la souris
     - Cycle des écrans (6 frames) à l'intérieur du phone
     - Reveal on scroll (IntersectionObserver)
     - Split text mot par mot (hero title)
     - Magnetic cursor + magnetic buttons
     - Compteurs animés au scroll
     - Tilt 3D au hover sur les cards (.tilt-card)
     - Carrousel testimonials avec drag + auto-scroll
     - Locker grid background dynamique
     - Parallax doux sur le hero au scroll
   ───────────────────────────────────────────────────────── */
(function () {
  'use strict';

  const prefersReducedMotion =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Année dynamique
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // ═════════════════════════════════════════════════════════
  //  1. Locker grid background
  // ═════════════════════════════════════════════════════════
  (function buildBgLockers() {
    const g = document.getElementById('bgLockers');
    if (!g) return;
    const cols = 14, rows = 8;
    const stepX = 1600 / cols;
    const stepY = 900 / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Stagger : laisse un trou central (où sera le contenu)
        const cx = c + 0.5;
        const cy = r + 0.5;
        const distFromCenter = Math.hypot(cx - cols/2, cy - rows/2);
        if (distFromCenter < 2.5) continue; // hole au centre
        const x = (r % 2 === 0 ? c * stepX : c * stepX + stepX / 2);
        const y = r * stepY + 30;
        const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
        use.setAttribute('href', '#bg-locker');
        use.setAttribute('x', x);
        use.setAttribute('y', y);
        use.setAttribute('width', 40);
        use.setAttribute('height', 40);
        use.classList.add('bg-locker-cell');
        if (Math.random() < 0.15) {
          use.classList.add('pulsing');
          use.style.animationDelay = (Math.random() * 4) + 's';
        }
        g.appendChild(use);
      }
    }
  })();

  // ═════════════════════════════════════════════════════════
  //  2. Magnetic cursor + magnetic buttons
  // ═════════════════════════════════════════════════════════
  (function () {
    if (prefersReducedMotion) return;
    if (window.matchMedia('(hover: none)').matches) return;

    const ring = document.getElementById('cursorRing');
    if (!ring) return;

    let targetX = 0, targetY = 0;
    let curX = 0, curY = 0;
    let rafId = null;

    window.addEventListener('mousemove', (e) => {
      targetX = e.clientX;
      targetY = e.clientY;
      ring.classList.add('is-active');
      if (!rafId) rafId = requestAnimationFrame(animate);
    });

    function animate() {
      curX += (targetX - curX) * 0.18;
      curY += (targetY - curY) * 0.18;
      ring.style.transform = `translate(${curX}px, ${curY}px) translate(-50%, -50%)`;
      if (Math.abs(targetX - curX) > 0.1 || Math.abs(targetY - curY) > 0.1) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    }

    document.querySelectorAll('a, button, .magnetic, .voice, .step, .usecase, .hero-bullet')
      .forEach((el) => {
        el.addEventListener('mouseenter', () => ring.classList.add('is-hover'));
        el.addEventListener('mouseleave', () => ring.classList.remove('is-hover'));
      });

    // Magnetic effect (boutons qui suivent légèrement le curseur)
    document.querySelectorAll('.magnetic').forEach((el) => {
      const strength = parseFloat(el.dataset.magnet || '0.3');
      el.addEventListener('mousemove', (e) => {
        const rect = el.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const dx = (e.clientX - cx) * strength;
        const dy = (e.clientY - cy) * strength;
        el.style.transform = `translate(${dx}px, ${dy}px)`;
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = '';
      });
    });
  })();

  // ═════════════════════════════════════════════════════════
  //  3. Tilt 3D du téléphone
  // ═════════════════════════════════════════════════════════
  (function () {
    const phoneStage = document.getElementById('phoneStage');
    const phone = document.getElementById('phone');
    if (!phone || !phoneStage || prefersReducedMotion) return;

    let targetRX = 0, targetRY = -8;
    let curRX = 0, curRY = -8;
    let rafId = null;

    function onMove(e) {
      const rect = phoneStage.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const px = (e.clientX - cx) / (rect.width / 2);
      const py = (e.clientY - cy) / (rect.height / 2);
      targetRY = Math.max(-1, Math.min(1, px)) * 14 - 8;
      targetRX = Math.max(-1, Math.min(1, py)) * -10;
      if (!rafId) rafId = requestAnimationFrame(animate);
    }
    function onLeave() {
      targetRX = 0; targetRY = -8;
      if (!rafId) rafId = requestAnimationFrame(animate);
    }
    function animate() {
      curRX += (targetRX - curRX) * 0.08;
      curRY += (targetRY - curRY) * 0.08;
      phone.style.setProperty('--rx', curRX.toFixed(2) + 'deg');
      phone.style.setProperty('--ry', curRY.toFixed(2) + 'deg');
      if (Math.abs(targetRX - curRX) > 0.05 || Math.abs(targetRY - curRY) > 0.05) {
        rafId = requestAnimationFrame(animate);
      } else {
        rafId = null;
      }
    }

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
  })();

  // ═════════════════════════════════════════════════════════
  //  3b. Villes en orbite autour du phone (+ fly-in périodique)
  // ═════════════════════════════════════════════════════════
  (function () {
    const orbit = document.getElementById('cityOrbit');
    if (!orbit) return;
    if (window.matchMedia('(max-width: 980px)').matches) return; // off mobile

    const tokens = Array.from(orbit.querySelectorAll('.city-token'));
    if (tokens.length === 0) return;

    // Rayons par orbite (px). On les ré-évalue si la fenêtre est resize.
    let radiusInner, radiusOuter;
    function computeRadii() {
      const isLg = window.matchMedia('(min-width: 1100px)').matches;
      radiusInner = isLg ? 260 : 230;
      radiusOuter = isLg ? 360 : 310;
    }
    computeRadii();
    window.addEventListener('resize', computeRadii, { passive: true });

    let baseAngle = 0;
    let lastTs = 0;
    const speedDegPerSec = prefersReducedMotion ? 0 : 4; // tour complet ~90s

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = (ts - lastTs) / 1000;
      lastTs = ts;
      baseAngle = (baseAngle + speedDegPerSec * dt) % 360;

      tokens.forEach((t) => {
        if (t.classList.contains('is-flying')) return; // ne déplace pas pendant fly-in
        const orbitType = t.dataset.orbit || 'inner';
        const startAngle = parseFloat(t.dataset.angle || '0');
        const r = orbitType === 'inner' ? radiusInner : radiusOuter;
        // Sens inverse pour l'orbite extérieure pour donner du mouvement
        const sign = orbitType === 'outer' ? -1 : 1;
        const a = (startAngle + baseAngle * sign) * Math.PI / 180;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        t.style.transform = `translate(calc(${x}px - 50%), calc(${y}px - 50%))`;
      });

      requestAnimationFrame(tick);
    }

    // Reveal staggered au chargement, puis lance l'orbite
    tokens.forEach((t, i) => {
      setTimeout(() => t.classList.add('is-visible'), 800 + i * 90);
    });
    requestAnimationFrame(tick);

    // Fly-in périodique : une ville zoome vers le phone et revient
    if (!prefersReducedMotion) {
      setInterval(() => {
        // Choisit un token non déjà en fly-in et pas le main (qu'on garde stable)
        const candidates = tokens.filter((t) =>
          !t.classList.contains('is-flying') &&
          !t.classList.contains('city-token--main')
        );
        if (candidates.length === 0) return;
        const target = candidates[Math.floor(Math.random() * candidates.length)];
        target.classList.add('is-flying');
        // Revient à sa position après 1.2s
        setTimeout(() => target.classList.remove('is-flying'), 1200);
      }, 5000);
    }
  })();

  // ═════════════════════════════════════════════════════════
  //  4. Cycle des écrans du phone
  // ═════════════════════════════════════════════════════════
  (function () {
    const frames = document.querySelectorAll('.phone__screen .frame');
    if (frames.length === 0) return;
    let index = 0;
    const intervalMs = 3500;
    setInterval(() => {
      frames[index].classList.remove('is-active');
      index = (index + 1) % frames.length;
      frames[index].classList.add('is-active');
    }, intervalMs);
  })();

  // ═════════════════════════════════════════════════════════
  //  5. Reveal on scroll
  // ═════════════════════════════════════════════════════════
  (function () {
    const revealEls = document.querySelectorAll('.reveal');
    if (revealEls.length === 0) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -10% 0px' });
    revealEls.forEach((el) => io.observe(el));
  })();

  // ═════════════════════════════════════════════════════════
  //  6. Split text (hero title — mot par mot reveal)
  // ═════════════════════════════════════════════════════════
  (function () {
    const splits = document.querySelectorAll('.split-text');
    splits.forEach((el) => {
      const words = el.textContent.trim().split(/\s+/);
      el.innerHTML = words.map((w, i) =>
        `<span class="split-word" style="transition-delay:${i * 90}ms">${w}</span>`
      ).join(' ');
    });
    // Reveal au load
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.querySelectorAll('.split-word').forEach((w, i) => {
          setTimeout(() => w.classList.add('is-visible'), i * 60);
        });
      });
    });
  })();

  // ═════════════════════════════════════════════════════════
  //  7. Compteurs animés au scroll
  // ═════════════════════════════════════════════════════════
  (function () {
    const counters = document.querySelectorAll('.counter');
    if (counters.length === 0) return;

    function animateCounter(el) {
      const target = parseInt(el.dataset.countTo || '0', 10);
      const suffix = el.dataset.countSuffix || '';
      const duration = 1800;
      const start = performance.now();
      const easeOut = (t) => 1 - Math.pow(1 - t, 3);

      function step(now) {
        const elapsed = now - start;
        const t = Math.min(1, elapsed / duration);
        const value = Math.round(target * easeOut(t));
        el.textContent = value + suffix;
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCounter(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.4 });
    counters.forEach((el) => io.observe(el));
  })();

  // ═════════════════════════════════════════════════════════
  //  8. Tilt 3D au hover sur les cards (.tilt-card)
  // ═════════════════════════════════════════════════════════
  (function () {
    if (prefersReducedMotion) return;
    const cards = document.querySelectorAll('.tilt-card');
    cards.forEach((card) => {
      let raf = null;
      let tx = 0, ty = 0, cx = 0, cy = 0;

      card.addEventListener('mousemove', (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        tx = (py - 0.5) * -8;
        ty = (px - 0.5) * 8;
        if (!raf) raf = requestAnimationFrame(animate);
      });
      card.addEventListener('mouseleave', () => {
        tx = 0; ty = 0;
        if (!raf) raf = requestAnimationFrame(animate);
      });
      function animate() {
        cx += (tx - cx) * 0.18;
        cy += (ty - cy) * 0.18;
        card.style.transform = `perspective(1000px) rotateX(${cx.toFixed(2)}deg) rotateY(${cy.toFixed(2)}deg)`;
        if (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) {
          raf = requestAnimationFrame(animate);
        } else {
          raf = null;
        }
      }
    });
  })();

  // ═════════════════════════════════════════════════════════
  //  9. Carrousel testimonials avec auto-scroll discret
  // ═════════════════════════════════════════════════════════
  (function () {
    const track = document.getElementById('voicesTrack');
    if (!track) return;
    let paused = false;
    let direction = 1;

    track.addEventListener('mouseenter', () => { paused = true; });
    track.addEventListener('mouseleave', () => { paused = false; });
    track.addEventListener('touchstart', () => { paused = true; }, { passive: true });
    track.addEventListener('scroll', () => {
      if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 4) direction = -1;
      if (track.scrollLeft <= 4) direction = 1;
    }, { passive: true });

    setInterval(() => {
      if (paused) return;
      const step = 1;
      track.scrollLeft += step * direction;
    }, 30);
  })();

  // ═════════════════════════════════════════════════════════
  //  10. Parallax doux sur le hero (selon scroll)
  // ═════════════════════════════════════════════════════════
  (function () {
    if (prefersReducedMotion) return;
    const halo = document.querySelector('.phone-halo');
    const orbits = document.querySelectorAll('.phone-orbit');
    if (!halo) return;

    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        halo.style.transform = `translateY(${y * 0.12}px) scale(${1 + Math.min(0.05, y / 4000)})`;
        orbits.forEach((o, i) => {
          o.style.transform = `translateY(${y * (0.05 + i * 0.02)}px)`;
        });
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
  })();

  // ═════════════════════════════════════════════════════════
  //  11. Signup form (localStorage, idem v1)
  // ═════════════════════════════════════════════════════════
  (function () {
    const form = document.getElementById('signupForm');
    if (!form) return;
    const input    = form.querySelector('.signup__input');
    const btn      = form.querySelector('.signup__btn');
    const field    = form.querySelector('.signup__field');
    const hint     = form.querySelector('.signup__hint');
    const errBox   = form.querySelector('.signup__feedback--error');
    const errText  = form.querySelector('.signup__feedback-text');
    const success  = form.querySelector('.signup__success');
    const STORAGE_KEY = 'afribox_leads';

    function showError(msg) {
      errText.textContent = msg;
      errBox.hidden = false;
      input.setAttribute('aria-invalid', 'true');
    }
    function clearError() {
      errBox.hidden = true;
      input.removeAttribute('aria-invalid');
    }
    input.addEventListener('input', clearError);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearError();
      const email = input.value.trim();
      if (!email) { showError('Renseigne ton adresse e-mail.'); input.focus(); return; }
      if (!input.checkValidity()) { showError("L'adresse e-mail ne semble pas valide."); input.focus(); return; }
      btn.disabled = true;
      setTimeout(() => {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          const list = raw ? JSON.parse(raw) : [];
          const exists = list.some((entry) =>
            (entry && entry.email || '').toLowerCase() === email.toLowerCase()
          );
          if (!exists) {
            list.push({ email, ts: new Date().toISOString(), ua: navigator.userAgent.slice(0,120) });
            localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
          }
        } catch (_) {}
        field.hidden = true;
        hint.hidden = true;
        success.hidden = false;
      }, 500);
    });
  })();
})();
