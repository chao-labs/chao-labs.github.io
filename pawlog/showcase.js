(() => {
  const I18N = window.PAWLOG_I18N || {};
  const NAMES = window.PAWLOG_LOCALE_NAMES || {};
  const LOCALES = Object.keys(I18N);

  const ICON_SLUGS = ['duo', 'tag', 'dog', 'cat', 'ginger-cat', 'rabbit', 'hamster', 'bird', 'care-ring'];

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
  let activePetIdx = 0;
  let activeStudioTab = 'vetpdf';
  let hidePdfCosts = true;
  let activeOcrQuery = 'SDMA';
  let activeWeightUnit = 'kg';
  let activeIconAppearance = 'light';
  let activeIconSlug = 'duo';
  let shareOpen = false;

  // Interactive dose state for Care & Widget Lab + Hero phone
  const initialDoses = [
    { id: 'fluids', petImg: 'media/pets/mochi.jpg', done: false, overdue: true, remaining: 2, threshold: 3 },
    { id: 'insulin', petImg: 'media/pets/mochi.jpg', done: false, overdue: false, remaining: 18, threshold: 4 },
    { id: 'heart', petImg: 'media/pets/buddy.jpg', done: true, overdue: false, remaining: 11, threshold: 3 },
  ];
  let doseState = initialDoses.map((d) => ({ ...d }));

  const setText = (sel, val) => { const el = document.querySelector(sel); if (el && val != null) el.textContent = val; };
  const setHTML = (sel, val) => { const el = document.querySelector(sel); if (el && val != null) el.innerHTML = val; };

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // 1. Render Hero iPad Pet Detail
  function renderHeroPet(t) {
    const pets = t.heroPets || [];
    const pet = pets[activePetIdx] || pets[0];
    if (!pet) return;

    document.querySelectorAll('.pet-row-btn').forEach((btn, i) => {
      const p = pets[i];
      if (!p) return;
      btn.setAttribute('aria-selected', String(i === activePetIdx));
      const nameEl = btn.querySelector('.pet-row-name');
      const subEl = btn.querySelector('.pet-row-sub');
      const pillEl = btn.querySelector('.pet-row-pill');
      const avatarEl = btn.querySelector('.pet-avatar');
      if (avatarEl) avatarEl.alt = p.name;
      if (nameEl) nameEl.textContent = p.name;
      if (subEl) subEl.textContent = p.sub;
      if (pillEl) {
        pillEl.textContent = p.pill;
        pillEl.className = `pet-row-pill ${p.pillClass || 'pill-teal'}`;
      }
    });

    const avatar = document.getElementById('hero-pet-avatar');
    if (avatar) { avatar.src = pet.img; avatar.alt = pet.name; }
    setText('#hero-pet-name', pet.name);
    setText('#hero-pet-chip', pet.chip);
    setText('#hero-pet-sub', pet.detailSub);

    const banner = document.getElementById('hero-pet-allergy');
    if (banner) {
      banner.textContent = pet.banner;
      banner.className = pet.isAllergy ? 'allergy-banner' : 'allergy-banner calm';
    }

    setText('#hero-weight-label', t.heroWeightLabel);
    setText('#hero-weight-val', pet.weightVal);
    setText('#hero-band-label', pet.bandLabel);
    const poly = document.getElementById('hero-spark-line');
    const dot = document.getElementById('hero-spark-dot');
    if (poly && pet.points) poly.setAttribute('points', pet.points);
    if (dot && pet.dot) {
      dot.setAttribute('cx', String(pet.dot[0]));
      dot.setAttribute('cy', String(pet.dot[1]));
    }

    setText('#hero-rec-label', t.heroRecLabel);
    const recWrap = document.getElementById('hero-pet-records');
    if (recWrap && pet.records) {
      recWrap.innerHTML = pet.records
        .map((r) => `<div class="mini-rec"><strong>${escapeHtml(r[0])}</strong><span>${escapeHtml(r[1])}</span></div>`)
        .join('');
    }
    const tagsWrap = document.getElementById('hero-pet-tags');
    if (tagsWrap && pet.tags) {
      tagsWrap.innerHTML = pet.tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join('');
    }
  }

  // 2. Render Hero iPhone + Care & Widget Lab
  function renderCareWidgets(t) {
    const lab = t.careLab;
    if (!lab) return;

    const checkIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>';
    const widgetList = document.getElementById('widget-dose-list');
    const phoneList = document.getElementById('hero-phone-list');

    let remainingCount = 0;
    const rowsHtml = doseState.map((d, idx) => {
      const meta = lab.doses[idx];
      if (!meta) return '';
      if (!d.done) remainingCount++;
      const isLow = d.remaining <= d.threshold;
      const supplyText = lab.supplyTpl.replace('{n}', String(d.remaining)) + (isLow ? ` · ${lab.lowStock}` : '');
      const dueText = d.done ? lab.doneLabel : meta.due;
      const dueCls = d.done ? 'done' : (d.overdue ? 'overdue' : '');
      const btnCls = d.done ? 'done' : (d.overdue ? 'overdue' : '');
      return `
        <div class="widget-item ${d.done ? 'is-done' : ''}" data-dose-id="${d.id}">
          <img src="${d.petImg}" alt="${escapeHtml(meta.pet)}">
          <div class="widget-item-copy">
            <strong>${escapeHtml(meta.pet)} · ${escapeHtml(meta.title)}</strong>
            <small>
              <span>${escapeHtml(meta.dose)}</span>
              <span class="supply-chip tnum ${isLow ? 'low' : ''}">${escapeHtml(supplyText)}</span>
            </small>
          </div>
          <span class="widget-due tnum ${dueCls}">${escapeHtml(dueText)}</span>
          <button class="phone-check-btn ${btnCls}" type="button" data-toggle-dose="${d.id}" aria-label="${escapeHtml(meta.title)}">${checkIcon}</button>
        </div>`;
    }).join('');

    if (widgetList) widgetList.innerHTML = rowsHtml;

    if (phoneList) {
      phoneList.innerHTML = doseState.map((d, idx) => {
        const meta = lab.doses[idx];
        if (!meta) return '';
        const isLow = d.remaining <= d.threshold;
        const dotColor = d.done ? '#2e9e5b' : (d.overdue ? '#d13b3b' : '#1f7a72');
        const btnCls = d.done ? 'done' : (d.overdue ? 'overdue' : '');
        const badgeCls = isLow ? 'pill-amber' : 'pill-teal';
        const supplyText = lab.supplyTpl.replace('{n}', String(d.remaining)) + (isLow ? ` · ${lab.lowStock}` : '');
        return `
          <div class="phone-task">
            <span class="phone-task-dot" style="background:${dotColor}"></span>
            <div class="phone-task-info">
              <strong>${escapeHtml(meta.pet)} · ${escapeHtml(meta.title)}</strong>
              <span class="tnum">${escapeHtml(d.done ? lab.doneLabel : meta.due)} · ${escapeHtml(meta.dose)}</span>
              <span class="phone-task-badge tnum ${badgeCls}">${escapeHtml(supplyText)}</span>
            </div>
            <button class="phone-check-btn ${btnCls}" type="button" data-toggle-dose="${d.id}" aria-label="${escapeHtml(meta.title)}">${checkIcon}</button>
          </div>`;
      }).join('');
    }

    const badge = document.getElementById('widget-remaining-badge');
    if (badge) {
      badge.textContent = remainingCount === 0
        ? lab.allDoneBadge
        : lab.pendingBadge.replace('{n}', String(remainingCount));
    }

    // Update Small Free Widget countdown text & Hero phone mini-widget
    const nextDue = doseState.find((d) => !d.done);
    const nextIdx = nextDue ? doseState.indexOf(nextDue) : -1;
    const nextTitle = nextIdx >= 0 ? `${lab.doses[nextIdx].pet} · ${lab.doses[nextIdx].title}` : lab.allDoneBadge;
    const nextSub = nextIdx >= 0 ? `${lab.doses[nextIdx].due} · ${lab.doses[nextIdx].dose}` : lab.allDoneSub;
    const nextDueShort = nextIdx >= 0 ? lab.doses[nextIdx].due : lab.allDoneBadge;
    setText('#small-widget-title', nextTitle);
    setText('#small-widget-sub', nextSub);
    setText('#hero-phone-widget-title', nextTitle);
    setText('#hero-phone-widget-sub', nextDueShort);

    // Update Family Share summary text
    const shareEl = document.getElementById('family-share-preview');
    if (shareEl) {
      const lines = [lab.shareHeader];
      doseState.forEach((d, idx) => {
        const m = lab.doses[idx];
        const mark = d.done ? '✓' : (d.overdue ? '!' : '○');
        const status = d.done ? lab.doneLabel : m.due;
        lines.push(`${mark} ${m.pet} · ${m.title} (${m.dose}) — ${status}`);
      });
      shareEl.textContent = lines.join('\n');
      shareEl.classList.toggle('open', shareOpen);
    }
  }

  // 3. Render 4-Tab Feature Studio
  function updateStudioPanel(t) {
    const item = t.studioTabs && t.studioTabs[activeStudioTab];
    if (!item) return;
    setText('#studio-title', item.title);
    setText('#studio-desc', item.desc);
    const listEl = document.getElementById('studio-list');
    if (listEl) listEl.innerHTML = item.points.map((p) => `<li>${escapeHtml(p)}</li>`).join('');

    document.querySelectorAll('.studio-tab').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.tab === activeStudioTab));
    });
    document.querySelectorAll('.studio-pane').forEach((pane) => {
      pane.classList.toggle('active', pane.dataset.pane === activeStudioTab);
    });

    // Update PDF cost visibility
    document.querySelectorAll('.pdf-cost-col').forEach((el) => {
      el.classList.toggle('is-hidden', hidePdfCosts);
    });
    const pdfBtn = document.getElementById('toggle-pdf-costs');
    if (pdfBtn && t.studioInteractive) {
      pdfBtn.setAttribute('aria-pressed', String(hidePdfCosts));
      pdfBtn.textContent = hidePdfCosts ? t.studioInteractive.costsHidden : t.studioInteractive.costsShown;
    }

    // Update OCR highlight
    const ocrDisplay = activeOcrQuery === 'Rabies' && t.studioInteractive ? t.studioInteractive.ocrRabiesLabel : activeOcrQuery;
    setText('#ocr-query-text', ocrDisplay);
    document.querySelectorAll('.ocr-chip').forEach((c) => {
      c.setAttribute('aria-pressed', String(c.dataset.query === activeOcrQuery));
    });
    document.querySelectorAll('.ocr-row').forEach((row) => {
      row.classList.toggle('match', row.dataset.key === activeOcrQuery);
    });

    // Update Weight unit conversion (kg / lb)
    const isLb = activeWeightUnit === 'lb';
    document.querySelectorAll('.unit-btn').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.unit === activeWeightUnit));
    });
    setText('#trend-current-val', isLb ? '10.54 lb' : '4.78 kg');
    if (t.studioInteractive) {
      const rangeStr = isLb ? '9.7–11.0 lb' : '4.4–5.0 kg';
      setText('#trend-band-text', t.studioInteractive.targetBandTpl.replace('{range}', rangeStr));
    }
    setText('#axis-top', isLb ? '12.1 lb' : '5.5 kg');
    setText('#axis-mid', isLb ? '10.4 lb' : '4.7 kg');
    setText('#axis-bot', isLb ? '9.3 lb' : '4.2 kg');
  }

  // 4. Render 9 Liquid Glass App Icons Gallery
  function renderIconsGallery(t) {
    const names = t.iconNames || {};
    const mode = activeIconAppearance;

    document.querySelectorAll('.appearance-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.look === mode));
    });

    document.querySelectorAll('.icon-tile').forEach((tile) => {
      const slug = tile.dataset.icon;
      tile.setAttribute('aria-pressed', String(slug === activeIconSlug));
      const img = tile.querySelector('img');
      const label = tile.querySelector('span');
      if (img) {
        img.src = `media/icons/${slug}-${mode}.png`;
        if (names[slug]) img.alt = names[slug];
      }
      if (label && names[slug]) label.textContent = names[slug];
    });

    const preview = document.getElementById('homescreen-preview');
    if (preview) preview.classList.toggle('is-light-wall', mode === 'light');
    const heroIcon = document.getElementById('hs-selected-icon');
    const dockIcon = document.getElementById('hs-dock-icon');
    const src = `media/icons/${activeIconSlug}-${mode}.png`;
    if (heroIcon) { heroIcon.src = src; heroIcon.alt = names[activeIconSlug] || 'PawLog'; }
    if (dockIcon) { dockIcon.src = src; dockIcon.alt = names[activeIconSlug] || 'PawLog'; }
    setText('#hs-selected-name', names[activeIconSlug] || 'PawLog');
    setText('#hs-selected-sub', activeIconSlug === 'duo' ? t.iconsDefaultNote : t.iconsSwitchNote);
  }

  // 5. Apply Full 17-Language Locale
  function applyLocale(loc, pushUrl) {
    const t = I18N[loc];
    if (!t) return;
    currentLocale = loc;
    document.documentElement.lang = loc;
    document.title = t.pageTitle;

    // Nav & 17-language switcher
    document.querySelectorAll('.nav-links a').forEach((a, i) => { if (t.nav[i]) a.textContent = t.nav[i]; });
    setText('.nav-cta', t.nav[6]);
    setText('.locale-label', NAMES[loc] || loc);
    document.querySelectorAll('.locale-choices a').forEach((a) => {
      if (a.getAttribute('lang') === loc) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });

    // Hero
    setText('[data-i18n="heroBadgeVer"]', t.heroBadgeVer);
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
    setText('[data-i18n="sidebarTitle"]', t.sidebarTitle);
    setText('[data-i18n="sidebarHint"]', t.sidebarHint);
    setText('[data-i18n="phoneTitle"]', t.phoneTitle);
    setText('[data-i18n="phoneSharePill"]', t.phoneSharePill);
    setText('[data-i18n="heroCapIpad"]', t.heroCapIpad);
    setText('[data-i18n="heroCapIphone"]', t.heroCapIphone);
    renderHeroPet(t);

    // Highlights Bento
    setHTML('[data-i18n="hlTitle"]', t.hlTitle);
    setText('[data-i18n="hlSub"]', t.hlSub);
    document.querySelectorAll('.bento-card').forEach((card, i) => {
      const b = t.bento[i];
      if (!b) return;
      card.querySelector('.bento-kicker').textContent = b.kicker;
      card.querySelector('h3').innerHTML = b.title;
      card.querySelector('p').textContent = b.body;
      card.querySelectorAll('.tag').forEach((tg, ti) => { if (b.tags[ti]) tg.textContent = b.tags[ti]; });
    });

    // Care & Widget Lab
    setHTML('[data-i18n="careTitle"]', t.careTitle);
    setText('[data-i18n="careSub"]', t.careSub);
    setText('[data-i18n="careLiveTitle"]', t.careLab.liveTitle);
    setText('#btn-share-status', t.careLab.shareBtn);
    setText('#btn-reset-doses', t.careLab.resetBtn);
    setText('[data-i18n="widgetHeaderTitle"]', t.careLab.widgetTitle);
    setText('[data-i18n="swFreeKicker"]', t.careLab.swFreeKicker);
    setText('[data-i18n="swLockKicker"]', t.careLab.swLockKicker);
    setText('[data-i18n="swLockTitle"]', t.careLab.swLockTitle);
    setText('[data-i18n="swLockSub"]', t.careLab.swLockSub);
    document.querySelectorAll('.lab-fact').forEach((el, i) => {
      if (!t.careFacts[i]) return;
      el.querySelector('strong').textContent = t.careFacts[i][0];
      el.querySelector('span').textContent = t.careFacts[i][1];
    });
    renderCareWidgets(t);

    // 4-Tab Feature Studio
    setHTML('[data-i18n="studioTitle"]', t.studioTitle);
    setText('[data-i18n="studioSub"]', t.studioSub);
    document.querySelectorAll('.studio-tab').forEach((btn, i) => {
      if (t.studioTabLabels[i]) btn.textContent = t.studioTabLabels[i];
    });
    const si = t.studioInteractive;
    if (si) {
      setText('[data-i18n="pdfTitle"]', si.pdfTitle);
      setText('[data-i18n="pdfPetName"]', si.pdfPetName);
      setText('[data-i18n="pdfPetMeta"]', si.pdfPetMeta);
      setText('[data-i18n="pdfAllergy"]', si.pdfAllergy);
      setText('[data-i18n="pdfBox1Title"]', si.pdfBox1Title);
      setText('[data-i18n="pdfBox1Body"]', si.pdfBox1Body);
      setText('[data-i18n="pdfBox2Title"]', si.pdfBox2Title);
      setText('[data-i18n="pdfBox2Body"]', si.pdfBox2Body);
      setText('[data-i18n="pdfThDate"]', si.pdfCols[0]);
      setText('[data-i18n="pdfThEvent"]', si.pdfCols[1]);
      setText('[data-i18n="pdfThDetail"]', si.pdfCols[2]);
      setText('[data-i18n="pdfThCost"]', si.pdfCols[3]);
      document.querySelectorAll('#pdf-tbody tr').forEach((tr, ri) => {
        const row = si.pdfRows[ri];
        if (!row) return;
        const tds = tr.querySelectorAll('td');
        row.forEach((cell, ci) => { if (tds[ci]) tds[ci].textContent = cell; });
      });
      setText('[data-i18n="pdfFormatNote"]', si.pdfFormatNote);
      setText('[data-i18n="ocrBarLabel"]', si.ocrBarLabel);
      setText('[data-i18n="ocrReportTitle"]', si.ocrReportTitle);
      setText('[data-i18n="ocrChipRabies"]', si.ocrRabiesLabel);
      setText('[data-i18n="ocrRabiesCell"]', si.ocrRabiesCell);
      setText('[data-i18n="trendTitle"]', si.trendTitle);
      document.querySelectorAll('.symptom-pill').forEach((el, i) => {
        if (si.symptoms[i]) el.textContent = si.symptoms[i];
      });
      setHTML('[data-i18n="currencyNote"]', si.currencyNote);
      setText('[data-i18n="growthHeader"]', si.growthHeader);
      setText('[data-i18n="growthSub"]', si.growthSub);
      setText('[data-i18n="growthBadge"]', si.growthBadge);
      document.querySelectorAll('.growth-stat').forEach((el, i) => {
        if (!si.growthStats[i]) return;
        el.querySelector('strong').textContent = si.growthStats[i][0];
        el.querySelector('span').textContent = si.growthStats[i][1];
      });
      setText('[data-i18n="memorialNote"]', si.memorialNote);
    }
    updateStudioPanel(t);

    // 9 Liquid Glass Icons
    setHTML('[data-i18n="iconsTitle"]', t.iconsTitle);
    setText('[data-i18n="iconsSub"]', t.iconsSub);
    setText('[data-i18n="lookLight"]', t.lookLight);
    setText('[data-i18n="lookDark"]', t.lookDark);
    setText('[data-i18n="iconsFreePill"]', t.iconsFreePill);
    renderIconsGallery(t);

    // Devices
    setHTML('[data-i18n="devTitle"]', t.devTitle);
    setText('[data-i18n="devSub"]', t.devSub);
    document.querySelectorAll('.device-card').forEach((card, i) => {
      if (!t.devices[i]) return;
      card.querySelector('h3').textContent = t.devices[i][0];
      card.querySelector('p').textContent = t.devices[i][1];
    });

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
      const ul = card.querySelector('.price-features');
      if (ul && p.features) ul.innerHTML = p.features.map((f) => `<li>${escapeHtml(f)}</li>`).join('');
      card.querySelectorAll('.tag').forEach((tg, ti) => { if (p.tags[ti]) tg.textContent = p.tags[ti]; });
    });
    setText('[data-i18n="priceNote"]', t.priceNote);
    setText('[data-i18n="privacyLink"]', t.privacyLink);
    setText('[data-i18n="eulaLink"]', t.eulaLink);

    // FAQ, Disclaimer, Contact, Footer
    setText('[data-i18n="faqTitle"]', t.faqTitle);
    document.querySelectorAll('.faq-list details').forEach((det, i) => {
      if (!t.faqs[i]) return;
      det.querySelector('summary').textContent = t.faqs[i][0];
      det.querySelector('p').textContent = t.faqs[i][1];
    });
    setText('[data-i18n="disclaimer"]', t.disclaimer);
    setText('[data-i18n="contactTitle"]', t.contactTitle);
    setText('[data-i18n="contactBody"]', t.contactBody);
    const mailLink = document.getElementById('contact-mail');
    if (mailLink) mailLink.href = `mailto:chao-labs@outlook.com?subject=${t.mailtoSubject}`;
    setText('[data-i18n="footerAll"]', t.footerAll);
    setText('[data-i18n="footerPrivacy"]', t.footerPrivacy);
    setText('[data-i18n="footerEula"]', t.footerEula);

    // Propagate ?lang= across internal .html links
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

  // Event wiring: 17-language dropdown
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

  // Event wiring: Hero iPad pet switcher
  document.querySelectorAll('.pet-row-btn').forEach((btn, i) => {
    btn.addEventListener('click', () => {
      activePetIdx = i;
      const t = I18N[currentLocale];
      if (t) renderHeroPet(t);
    });
  });

  // Event wiring: Interactive dose check-in (works in both Hero phone & Care Widget Lab)
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-toggle-dose]');
    if (!btn) return;
    const id = btn.getAttribute('data-toggle-dose');
    const item = doseState.find((d) => d.id === id);
    if (!item) return;
    if (item.done) {
      item.done = false;
      item.remaining += 1;
    } else {
      item.done = true;
      item.remaining = Math.max(0, item.remaining - 1);
    }
    const t = I18N[currentLocale];
    if (t) renderCareWidgets(t);
  });

  const shareBtn = document.getElementById('btn-share-status');
  if (shareBtn) {
    shareBtn.addEventListener('click', () => {
      shareOpen = !shareOpen;
      const t = I18N[currentLocale];
      if (t) renderCareWidgets(t);
    });
  }
  const resetBtn = document.getElementById('btn-reset-doses');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      doseState = initialDoses.map((d) => ({ ...d }));
      shareOpen = false;
      const t = I18N[currentLocale];
      if (t) renderCareWidgets(t);
    });
  }

  // Event wiring: Studio Tabs + sub-controls
  document.querySelectorAll('.studio-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeStudioTab = btn.dataset.tab || 'vetpdf';
      const t = I18N[currentLocale];
      if (t) updateStudioPanel(t);
    });
  });
  const pdfToggle = document.getElementById('toggle-pdf-costs');
  if (pdfToggle) {
    pdfToggle.addEventListener('click', () => {
      hidePdfCosts = !hidePdfCosts;
      const t = I18N[currentLocale];
      if (t) updateStudioPanel(t);
    });
  }
  document.querySelectorAll('.ocr-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      activeOcrQuery = chip.dataset.query || 'SDMA';
      const t = I18N[currentLocale];
      if (t) updateStudioPanel(t);
    });
  });
  document.querySelectorAll('.unit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeWeightUnit = btn.dataset.unit || 'kg';
      const t = I18N[currentLocale];
      if (t) updateStudioPanel(t);
    });
  });

  // Event wiring: 9 Liquid Glass Icons Gallery
  document.querySelectorAll('.appearance-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeIconAppearance = btn.dataset.look || 'light';
      const t = I18N[currentLocale];
      if (t) renderIconsGallery(t);
    });
  });
  document.querySelectorAll('.icon-tile').forEach((tile) => {
    tile.addEventListener('click', () => {
      activeIconSlug = tile.dataset.icon || 'duo';
      const t = I18N[currentLocale];
      if (t) renderIconsGallery(t);
    });
  });

  // Scroll reveal
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in'));
  }

  if (LOCALES.length) applyLocale(currentLocale, false);
})();
