(() => {
  // 1. Scroll-driven gentle reveal (respects prefers-reduced-motion)
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  // 2. Interactive Darkroom Studio Tab Switcher
  const tabs = Array.from(document.querySelectorAll('.studio-tab'));
  const img = document.getElementById('studio-img');
  const titleEl = document.getElementById('studio-title');
  const descEl = document.getElementById('studio-desc');
  const listEl = document.getElementById('studio-list');

  if (tabs.length && img && window.STUDIO_TABS) {
    tabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.tab;
        const item = window.STUDIO_TABS[key];
        if (!item) return;
        tabs.forEach((t) => t.setAttribute('aria-selected', String(t === btn)));
        img.classList.add('is-swapping');
        window.setTimeout(() => {
          img.src = item.img;
          img.alt = item.alt;
          titleEl.textContent = item.title;
          descEl.textContent = item.desc;
          listEl.innerHTML = item.points.map((p) => `<li>${p}</li>`).join('');
          img.classList.remove('is-swapping');
        }, 120);
      });
    });
  }

  // 3. Interactive Pixel Shift Resolution & Moiré Comparator (1:1 Pointer Events + Canvas synthesis)
  const stage = document.getElementById('ps-stage');
  const beforeCanvas = document.getElementById('ps-before');
  const afterCanvas = document.getElementById('ps-after');
  const afterClip = document.getElementById('ps-after-clip');
  const divider = document.getElementById('ps-divider');
  const handle = document.getElementById('ps-handle');
  const rightPill = document.getElementById('ps-pill-right');
  const modeBtns = Array.from(document.querySelectorAll('.ps-mode-btn'));

  if (stage && beforeCanvas && afterCanvas) {
    let mode = '16shot';
    let ratio = 0.52;

    function renderPattern(canvas, kind) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = stage.getBoundingClientRect();
      const w = Math.max(320, Math.round(rect.width * dpr));
      const h = Math.max(220, Math.round(rect.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);

      // Deep darkroom studio gradient backdrop
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0c0e13');
      grad.addColorStop(1, '#161922');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.52;
      const rad = Math.min(w, h) * 0.40;

      // Architectural fine-grating optical resolution chart + Siemens star (shows real moiré vs true RGB!)
      const spokes = kind === 'bayer' ? 56 : (kind === '4shot' ? 72 : 96);
      ctx.save();
      ctx.translate(cx, cy);
      for (let i = 0; i < spokes; i++) {
        const a0 = (i / spokes) * Math.PI * 2;
        const a1 = ((i + 0.5) / spokes) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, rad, a0, a1);
        ctx.closePath();
        if (kind === 'bayer') {
          // Simulate Bayer false color / color moiré & softer demosaic interpolation
          const hue = (i * 37) % 360;
          ctx.fillStyle = i % 3 === 0 ? `hsla(${hue}, 58%, 62%, 0.72)` : 'rgba(210, 214, 224, 0.52)';
        } else if (kind === '4shot') {
          ctx.fillStyle = 'rgba(235, 238, 244, 0.84)';
        } else {
          ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
        }
        ctx.fill();
      }
      ctx.restore();

      // Fine horizontal architectural lines on left/right sides
      const step = kind === 'bayer' ? Math.max(5, Math.round(5.2 * dpr)) : (kind === '4shot' ? Math.max(3, Math.round(3.6 * dpr)) : Math.max(2, Math.round(2.4 * dpr)));
      for (let y = Math.round(h * 0.14); y < h * 0.88; y += step) {
        ctx.fillStyle = kind === 'bayer'
          ? (y % 2 === 0 ? 'rgba(90, 175, 255, 0.22)' : 'rgba(255, 130, 80, 0.22)')
          : (kind === '4shot' ? 'rgba(245, 245, 247, 0.16)' : 'rgba(255, 255, 255, 0.20)');
        ctx.fillRect(Math.round(w * 0.06), y, Math.round(w * 0.18), Math.max(1, Math.round(step * 0.42)));
        ctx.fillRect(Math.round(w * 0.76), y, Math.round(w * 0.18), Math.max(1, Math.round(step * 0.42)));
      }

      // Soften Bayer side slightly to illustrate demosaic interpolation vs true RGB sampling
      if (kind === 'bayer') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(18, 22, 30, 0.22)';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Crisp optical reticle ring
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = kind === 'bayer' ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 159, 10, 0.65)';
      ctx.lineWidth = Math.max(1.5, 1.5 * dpr);
      ctx.stroke();

      // Center core clarity badge
      ctx.beginPath();
      ctx.arc(cx, cy, rad * 0.18, 0, Math.PI * 2);
      ctx.fillStyle = '#0c0e13';
      ctx.fill();
      ctx.strokeStyle = kind === 'bayer' ? 'rgba(255,255,255,0.28)' : '#ff9f0a';
      ctx.lineWidth = 1.5 * dpr;
      ctx.stroke();

      ctx.fillStyle = kind === 'bayer' ? '#a1a1a6' : '#ffffff';
      ctx.font = `700 ${Math.round(14 * dpr)}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(kind === 'bayer' ? 'RGGB' : (kind === '4shot' ? '61MP' : '240MP'), cx, cy);
    }

    function paint() {
      renderPattern(beforeCanvas, 'bayer');
      renderPattern(afterCanvas, mode === '4shot' ? '4shot' : '16shot');
    }

    function setRatio(next) {
      ratio = Math.max(0.08, Math.min(0.92, next));
      const pct = (ratio * 100).toFixed(2) + '%';
      afterClip.style.clipPath = `inset(0 0 0 ${pct})`;
      divider.style.left = pct;
      handle.style.left = pct;
    }

    function updateFromClientX(clientX) {
      const rect = stage.getBoundingClientRect();
      setRatio((clientX - rect.left) / rect.width);
    }

    let dragging = false;
    stage.addEventListener('pointerdown', (e) => {
      dragging = true;
      stage.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });
    stage.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });
    stage.addEventListener('pointerup', () => { dragging = false; });
    stage.addEventListener('pointercancel', () => { dragging = false; });
    stage.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); setRatio(ratio - 0.05); }
      if (e.key === 'ArrowRight') { e.preventDefault(); setRatio(ratio + 0.05); }
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        mode = btn.dataset.mode;
        modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        if (rightPill && btn.dataset.label) rightPill.textContent = btn.dataset.label;
        paint();
      });
    });

    paint();
    setRatio(0.52);
    window.addEventListener('resize', paint, { passive: true });
  }
})();
