(() => {
  const I18N = window.RAWSHIFT_I18N || {};
  const NAMES = window.RAWSHIFT_LOCALE_NAMES || {};
  const LOCALES = Object.keys(I18N);

  // Match locale identically to ../assets/local.js
  function matchLocale(value) {
    if (!value) return null;
    const lang = value.toLowerCase();
    if (lang.startsWith('zh')) return /hant|tw|hk|mo/.test(lang) ? 'zh-Hant' : 'zh-Hans';
    if (/^(nb|nn|no)\b/.test(lang)) return 'no';
    if (/^es-(mx|us|419|ar|cl|co|pe)/.test(lang)) return 'es-MX';
    if (/^en-(gb|au|nz|ie)/.test(lang)) return 'en-GB';
    return LOCALES.find((l) => l.toLowerCase() === lang) || LOCALES.find((l) => l.split('-')[0] === lang.split('-')[0]) || null;
  }

  function resolveInitialLocale() {
    const query = new URLSearchParams(location.search).get('lang');
    if (LOCALES.includes(query)) return query;
    if (location.pathname.endsWith('.en.html')) return 'en-US';
    const navList = Array.isArray(navigator.languages) && navigator.languages.length ? navigator.languages : [navigator.language];
    for (const candidate of navList) {
      const m = matchLocale(candidate);
      if (m) return m;
    }
    return 'en-US';
  }

  let currentLocale = resolveInitialLocale();
  let activeStudioTab = 'basic';
  let activePsMode = '16shot';

  const setText = (sel, val) => { const el = document.querySelector(sel); if (el && val != null) el.textContent = val; };
  const setHTML = (sel, val) => { const el = document.querySelector(sel); if (el && val != null) el.innerHTML = val; };

  function updateStudioPanel(t, animate) {
    const img = document.getElementById('studio-img');
    const titleEl = document.getElementById('studio-title');
    const descEl = document.getElementById('studio-desc');
    const listEl = document.getElementById('studio-list');
    const item = t.studioTabs && t.studioTabs[activeStudioTab];
    if (!img || !item) return;
    const imgMap = {
      basic: `media/ipad-basic-${t.imgSet}.jpg`,
      color: `media/ipad-color-${t.imgSet}.jpg`,
      presets: `media/ipad-presets-${t.imgSet}.jpg`,
    };
    const apply = () => {
      img.src = imgMap[activeStudioTab];
      img.alt = item.title;
      titleEl.textContent = item.title;
      descEl.textContent = item.desc;
      listEl.innerHTML = item.points.map((p) => `<li>${p}</li>`).join('');
      img.classList.remove('is-swapping');
    };
    if (animate) {
      img.classList.add('is-swapping');
      window.setTimeout(apply, 110);
    } else {
      apply();
    }
  }

  function applyLocale(loc, pushUrl) {
    const t = I18N[loc];
    if (!t) return;
    currentLocale = loc;
    document.documentElement.lang = loc;
    document.title = t.pageTitle;

    // Nav & 17-language switcher
    const navLinks = document.querySelectorAll('.nav-links a');
    navLinks.forEach((a, i) => { if (t.nav[i]) a.textContent = t.nav[i]; });
    setText('.nav-cta', t.nav[6]);
    setText('.locale-label', NAMES[loc] || loc);
    document.querySelectorAll('.locale-choices a').forEach((a) => {
      if (a.getAttribute('lang') === loc) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });

    // Hero
    setText('[data-i18n="heroBadge"]', t.heroBadge);
    setHTML('[data-i18n="heroTitle"]', t.heroTitle);
    setText('[data-i18n="heroLead"]', t.heroLead);
    setText('[data-i18n="ctaDownload"]', t.ctaDownload);
    setText('[data-i18n="ctaExplore"]', t.ctaExplore);
    document.querySelectorAll('.spec-item').forEach((el, i) => {
      if (!t.specs[i]) return;
      el.querySelector('.spec-val').innerHTML = t.specs[i][0];
      el.querySelector('.spec-lbl').textContent = t.specs[i][1];
    });
    const heroIpad = document.getElementById('hero-ipad');
    const heroIphone = document.getElementById('hero-iphone');
    const duoImg = document.getElementById('duo-img');
    if (heroIpad) { heroIpad.src = `media/ipad-basic-${t.imgSet}.jpg`; heroIpad.alt = t.heroCapIpad; }
    if (heroIphone) { heroIphone.src = `media/iphone-basic-${t.imgSet}.jpg`; heroIphone.alt = t.heroCapIphone; }
    if (duoImg) { duoImg.src = `media/duo-basic-${t.imgSet}.jpg`; duoImg.alt = t.duoTitle.replace(/<br>/g, ' '); }
    setText('[data-i18n="heroCapIpad"]', t.heroCapIpad);
    setText('[data-i18n="heroCapIphone"]', t.heroCapIphone);

    // Highlights Bento
    setHTML('[data-i18n="hlTitle"]', t.hlTitle);
    setText('[data-i18n="hlSub"]', t.hlSub);
    document.querySelectorAll('.bento-card').forEach((card, i) => {
      const b = t.bento[i];
      if (!b) return;
      card.querySelector('.bento-kicker').textContent = b.kicker;
      card.querySelector('h3').innerHTML = b.title;
      card.querySelector('p').textContent = b.body;
      const tags = card.querySelectorAll('.tag');
      tags.forEach((tg, ti) => { if (b.tags[ti]) tg.textContent = b.tags[ti]; });
    });

    // Pixel Shift Lab
    setHTML('[data-i18n="psTitle"]', t.psTitle);
    setText('[data-i18n="psSub"]', t.psSub);
    const modeBtns = document.querySelectorAll('.ps-mode-btn');
    modeBtns.forEach((btn, i) => {
      if (t.psModes[i]) {
        btn.textContent = t.psModes[i];
        btn.dataset.label = t.psModes[i];
      }
    });
    setText('.ps-pill.left', t.psLeft);
    setText('#ps-pill-right', activePsMode === '4shot' ? t.psModes[1] : t.psModes[0]);
    setText('.ps-hint', t.psHint);
    document.querySelectorAll('.ps-fact').forEach((el, i) => {
      if (!t.psFacts[i]) return;
      el.querySelector('strong').textContent = t.psFacts[i][0];
      el.querySelector('span').textContent = t.psFacts[i][1];
    });

    // Studio Tabs
    setHTML('[data-i18n="studioTitle"]', t.studioTitle);
    setText('[data-i18n="studioSub"]', t.studioSub);
    document.querySelectorAll('.studio-tab').forEach((btn, i) => {
      if (t.studioTabLabels[i]) btn.textContent = t.studioTabLabels[i];
    });
    updateStudioPanel(t, false);
    setText('[data-i18n="brandsLabel"]', t.brandsLabel);

    // 5-in-1 Merge
    setHTML('[data-i18n="mergeTitle"]', t.mergeTitle);
    setText('[data-i18n="mergeSub"]', t.mergeSub);
    document.querySelectorAll('.merge-card').forEach((card, i) => {
      if (!t.merges[i]) return;
      card.querySelector('h4').textContent = t.merges[i][0];
      card.querySelector('p').textContent = t.merges[i][1];
    });

    // Devices
    setHTML('[data-i18n="devTitle"]', t.devTitle);
    setText('[data-i18n="devSub"]', t.devSub);
    document.querySelectorAll('.device-card').forEach((card, i) => {
      if (!t.devices[i]) return;
      card.querySelector('h3').textContent = t.devices[i][0];
      card.querySelector('p').textContent = t.devices[i][1];
    });
    setHTML('[data-i18n="duoTitle"]', t.duoTitle);
    setText('[data-i18n="duoBody"]', t.duoBody);

    // Pricing
    setHTML('[data-i18n="priceTitle"]', t.priceTitle);
    setHTML('[data-i18n="priceSub"]', t.priceSub);
    document.querySelectorAll('.price-card').forEach((card, i) => {
      const p = t.prices[i];
      if (!p) return;
      const kicker = card.querySelector('.bento-kicker');
      if (kicker && p.kicker) kicker.textContent = p.kicker;
      card.querySelector('.price-name').textContent = p.name;
      card.querySelector('.price-amount').innerHTML = p.amt;
      card.querySelector('.price-desc').textContent = p.desc;
      card.querySelectorAll('.tag').forEach((tg, ti) => { if (p.tags[ti]) tg.textContent = p.tags[ti]; });
    });
    setText('[data-i18n="priceNote"]', t.priceNote);
    setText('[data-i18n="privacyLink"]', t.privacyLink);
    setText('[data-i18n="eulaLink"]', t.eulaLink);

    // FAQ & Contact & Footer
    setText('[data-i18n="faqTitle"]', t.faqTitle);
    document.querySelectorAll('.faq-list details').forEach((det, i) => {
      if (!t.faqs[i]) return;
      det.querySelector('summary').textContent = t.faqs[i][0];
      det.querySelector('p').textContent = t.faqs[i][1];
    });
    setText('[data-i18n="contactTitle"]', t.contactTitle);
    setText('[data-i18n="contactBody"]', t.contactBody);
    const mailLink = document.getElementById('contact-mail');
    if (mailLink) mailLink.href = `mailto:chao-labs@outlook.com?subject=${t.mailtoSubject}`;
    setText('[data-i18n="footerAll"]', t.footerAll);
    setText('[data-i18n="footerPrivacy"]', t.footerPrivacy);
    setText('[data-i18n="footerEula"]', t.footerEula);

    // Propagate ?lang= across internal .html links (matches ../assets/local.js)
    document.querySelectorAll('a[data-keep-lang]').forEach((link) => {
      const baseHref = link.getAttribute('data-base-href') || link.getAttribute('href').split('?')[0];
      link.setAttribute('data-base-href', baseHref);
      link.setAttribute('href', `${baseHref}?lang=${encodeURIComponent(loc)}`);
    });

    if (pushUrl && window.history && history.replaceState) {
      const url = new URL(location.href);
      url.searchParams.set('lang', loc);
      history.replaceState(null, '', url.toString());
    }
  }

  // Dropdown 17-language menu wiring
  const localeMenu = document.querySelector('.locale-menu');
  if (localeMenu) {
    localeMenu.querySelectorAll('.locale-choices a').forEach((a) => {
      a.addEventListener('click', (e) => {
        const targetLoc = a.getAttribute('lang');
        if (I18N[targetLoc]) {
          e.preventDefault();
          applyLocale(targetLoc, true);
          localeMenu.open = false;
        }
      });
    });
    document.addEventListener('click', (e) => {
      if (!localeMenu.contains(e.target)) localeMenu.open = false;
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && localeMenu.open) {
        localeMenu.open = false;
        localeMenu.querySelector('summary').focus();
      }
    });
  }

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
  tabs.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeStudioTab = btn.dataset.tab || 'basic';
      tabs.forEach((t) => t.setAttribute('aria-selected', String(t === btn)));
      const t = I18N[currentLocale];
      if (t) updateStudioPanel(t, true);
    });
  });

  // 3. Interactive Pixel Shift Resolution & Moiré Comparator (1:1 Pointer Events + Canvas)
  const stage = document.getElementById('ps-stage');
  const beforeCanvas = document.getElementById('ps-before');
  const afterCanvas = document.getElementById('ps-after');
  const afterClip = document.getElementById('ps-after-clip');
  const divider = document.getElementById('ps-divider');
  const handle = document.getElementById('ps-handle');
  const rightPill = document.getElementById('ps-pill-right');
  const modeBtns = Array.from(document.querySelectorAll('.ps-mode-btn'));

  if (stage && beforeCanvas && afterCanvas) {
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

      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#0c0e13');
      grad.addColorStop(1, '#161922');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.52;
      const rad = Math.min(w, h) * 0.40;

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

      const step = kind === 'bayer' ? Math.max(5, Math.round(5.2 * dpr)) : (kind === '4shot' ? Math.max(3, Math.round(3.6 * dpr)) : Math.max(2, Math.round(2.4 * dpr)));
      for (let y = Math.round(h * 0.14); y < h * 0.88; y += step) {
        ctx.fillStyle = kind === 'bayer'
          ? (y % 2 === 0 ? 'rgba(90, 175, 255, 0.22)' : 'rgba(255, 130, 80, 0.22)')
          : (kind === '4shot' ? 'rgba(245, 245, 247, 0.16)' : 'rgba(255, 255, 255, 0.20)');
        ctx.fillRect(Math.round(w * 0.06), y, Math.round(w * 0.18), Math.max(1, Math.round(step * 0.42)));
        ctx.fillRect(Math.round(w * 0.76), y, Math.round(w * 0.18), Math.max(1, Math.round(step * 0.42)));
      }

      if (kind === 'bayer') {
        ctx.save();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(18, 22, 30, 0.22)';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.strokeStyle = kind === 'bayer' ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 159, 10, 0.65)';
      ctx.lineWidth = Math.max(1.5, 1.5 * dpr);
      ctx.stroke();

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
      renderPattern(afterCanvas, activePsMode === '4shot' ? '4shot' : '16shot');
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
        activePsMode = btn.dataset.mode;
        modeBtns.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        if (rightPill && btn.dataset.label) rightPill.textContent = btn.dataset.label;
        paint();
      });
    });

    paint();
    setRatio(0.52);
    window.addEventListener('resize', paint, { passive: true });
  }

  // Apply resolved locale immediately on load
  if (LOCALES.length) applyLocale(currentLocale, false);
})();
