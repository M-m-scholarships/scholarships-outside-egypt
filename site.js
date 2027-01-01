'use strict';
(() => {
  const disk = location.protocol === 'file:';
  const state = () => new URLSearchParams(disk ? location.hash.startsWith('#view:') ? location.hash.slice(6) : '' : location.search);
  let preferred;
  try { preferred = localStorage.getItem('scholarships-language'); } catch {}
  const fromLink = state().get('lang');
  if (['ar','en'].includes(fromLink)) { preferred = fromLink; try { localStorage.setItem('scholarships-language',fromLink); } catch {} }
  const chosen = () => ['ar','en'].includes(state().get('lang')) ? state().get('lang') : preferred === 'en' ? 'en' : 'ar';
  const setDocument = lang => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  };
  setDocument(chosen());
  const writeState = params => {
    const next = new URL(location.href);
    if (disk) next.hash = params.size ? `view:${params}` : '';
    else next.search = params.toString();
    if (next.href !== location.href) {
      try { history.replaceState(null, '', next); }
      catch { if (disk) location.hash = next.hash; }
    }
  };
  // One deadline model for the deadlines page, the cards and the institution pages.
  // A published cutoff instant decides the exact moment; a bare date counts calendar
  // days on the reader's device, so the number drops by one at local midnight.
  const deadlineState = (date, ends) => {
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    if (ends) {
      const end = new Date(ends);
      const endDay = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
      return {days: Math.round((endDay - today) / 86400000), passed: now.getTime() >= end.getTime()};
    }
    const [y, m, d] = date.split('-').map(Number);
    const days = Math.round((Date.UTC(y, m - 1, d) - today) / 86400000);
    return {days, passed: days < 0};
  };
  const countText = ({days, passed}, lang) => {
    if (passed) return lang === 'ar' ? 'قفل' : 'Closed';
    if (days === 0) return lang === 'ar' ? 'الديدلاين النهارده' : 'Due today';
    if (lang === 'en') return `${days} ${days === 1 ? 'day' : 'days'} left`;
    return days === 1 ? 'باقي يوم واحد' : days === 2 ? 'باقي يومين' : `باقي ${days} ${days <= 10 ? 'أيام' : 'يوم'}`;
  };
  document.addEventListener('DOMContentLoaded', () => {
    const control = document.getElementById('language');
    const views = [...document.querySelectorAll('[data-language]')];
    // The header menu. One button per language view; the same list at every width.
    // Opens on click, closes on the second click, an outside click, Escape, or a
    // chosen link, and keeps Tab inside the panel while it is open.
    const menus = [...document.querySelectorAll('[data-menu]')].map(wrap => ({
      wrap, toggle: wrap.querySelector('[data-menu-toggle]'), panel: wrap.querySelector('.menu-panel')
    }));
    const setMenu = (m, open) => {
      m.toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      m.panel.hidden = !open;
    };
    const menuOpen = m => m.toggle.getAttribute('aria-expanded') === 'true';
    const closeMenus = except => { for (const m of menus) if (m !== except && menuOpen(m)) setMenu(m, false); };
    for (const m of menus) {
      m.toggle.addEventListener('click', () => {
        const open = !menuOpen(m);
        closeMenus(m);
        setMenu(m, open);
        if (open) m.panel.querySelector('a')?.focus();
        else if (m.panel.contains(document.activeElement)) m.toggle.focus();
      });
      m.panel.addEventListener('click', event => { if (event.target.closest('a')) setMenu(m, false); });
      m.panel.addEventListener('keydown', event => {
        if (event.key === 'Escape') { event.stopPropagation(); setMenu(m, false); m.toggle.focus(); return; }
        if (event.key !== 'Tab') return;
        const items = [...m.panel.querySelectorAll('a')];
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      });
    }
    document.addEventListener('click', event => { if (!event.target.closest('[data-menu]')) closeMenus(); });
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape') return;
      for (const m of menus) if (menuOpen(m)) { setMenu(m, false); m.toggle.focus(); }
    });
    const clean = x => x.normalize('NFKD').toLowerCase().replace(/\p{M}|\u0640/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/[’‘]/g,"'").trim();
    for (const card of document.querySelectorAll('[data-school]')) card.searchText = clean(card.dataset.search);
    const counts = [...document.querySelectorAll('[data-countdown]')];
    const badges = [...document.querySelectorAll('[data-status-badge]')];
    const paintDeadlines = () => {
      for (const el of counts) {
        if (!el.dataset.date) continue;
        const lang = el.closest('[data-language]').lang === 'en' ? 'en' : 'ar';
        const state = deadlineState(el.dataset.date, el.dataset.ends);
        // A passed deadline already reads closed in its badge, so the countdown line goes
        // quiet rather than repeating the state in the same row.
        const wrap = el.closest('.card-count, .deadline-count');
        el.hidden = state.passed;
        if (wrap) wrap.hidden = state.passed;
        const nd = el.closest('[data-next-deadline]');
        if (nd) nd.hidden = state.passed;
        el.textContent = state.passed ? '' : countText(state, lang);
        el.classList.toggle('passed', state.passed);
        const soon = !state.passed && state.days <= 7;
        el.classList.toggle('soon', soon);
        const block = el.closest('.card-deadline, .detail-deadline');
        if (block) block.classList.toggle('soon', soon);
        const row = el.closest('li');
        if (row) row.classList.toggle('past', state.passed);
      }
      for (const el of badges) {
        // A badge and a countdown in the same block are one deadline. The badge reads the
        // countdown's own date, so the two can never show different states.
        const scope = el.closest('.detail-head') || el.closest('.school-card') || el.closest('.date-state') || el.closest('.date-detail') || el.parentElement;
        const ref = scope ? scope.querySelector('[data-countdown]') : null;
        const date = (ref && ref.dataset.date) || el.dataset.date;
        const ends = ref ? ref.dataset.ends : el.dataset.ends;
        if (!date) continue;
        const state = deadlineState(date, ends);
        const autoClosed = el.dataset.status === 'open' && state.passed;
        const effective = autoClosed ? 'closed' : el.dataset.status;
        el.textContent = autoClosed ? el.dataset.closedLabel : el.dataset.label;
        el.classList.toggle('closed', effective === 'closed');
        el.classList.toggle('open', effective === 'open');
        el.classList.toggle('ineligible', effective === 'ineligible');
        const card = el.closest('[data-school]');
        if (card) card.dataset.status = effective;
        const page = el.closest('.detail');
        const prep = page && page.querySelector('[data-prepare-auto]');
        if (prep) prep.hidden = effective !== 'closed';
      }
    };
    // The "start with these" list follows the calendar: a card whose entry has closed
    // drops out, and the remaining ones renumber themselves.
    for (const item of document.querySelectorAll('.start-grid li[data-until]')) {
      const state = deadlineState(item.dataset.until, item.dataset.ends);
      if (state.passed) item.hidden = true;
    }
    // Two rows of plain buttons narrow the list: an age, a grade, or both. Tapping the
    // same button again clears it. A card whose own page publishes nothing for the row
    // that was tapped stays in the list: its silence is not a no. A card that publishes
    // a window and falls outside it is hidden outright.
    let pickedAge = 0, pickedGrade = 0;
    const ageFits = (card, age) => {
      const bf = card.dataset.condBirthFrom, bt = card.dataset.condBirthTo;
      const aMin = Number(card.dataset.condAgeMin) || 0, aMax = Number(card.dataset.condAgeMax) || 0;
      if (bf || bt) {
        // Someone this age today was born between age+1 years ago and age years ago.
        const now = new Date();
        const oldest = new Date(now); oldest.setFullYear(now.getFullYear() - age - 1);
        const youngest = new Date(now); youngest.setFullYear(now.getFullYear() - age);
        const lo = bf ? new Date(`${bf}T00:00:00`) : new Date(1900, 0, 1);
        const hi = bt ? new Date(`${bt}T00:00:00`) : new Date(2999, 11, 31);
        return lo <= youngest && hi >= oldest;
      }
      if (aMin || aMax) return (!aMin || age >= aMin) && (!aMax || age <= aMax);
      return true;
    };
    const gradeFits = (card, g) => {
      const entry = (card.dataset.condEntryGrades || '').split(' ').filter(Boolean).map(Number);
      const current = (card.dataset.condCurrentGrades || '').split(' ').filter(Boolean).map(Number);
      const minG = Number(card.dataset.condMinGrade) || 0;
      if (entry.length) return entry.includes(g + 1);
      if (current.length) return current.includes(g);
      if (minG) return g >= minG;
      return true;
    };
    // A typed name narrows the same list the pills narrow, and the two work together.
    // Arabic is matched without hamza, tashkeel or ta marbuta, Latin without case, so
    // "الاهلي" finds "الأهلي" and "camp" finds "Camp Rising Sun". Every typed word counts.
    const fold = text => (text || '').toLowerCase().normalize('NFKD')
      .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/[^0-9a-z\u0600-\u06ff]+/g, ' ').trim();
    let typed = [];
    const folded = new Map();
    const foldOf = text => {
      if (!folded.has(text)) folded.set(text, fold(text));
      return folded.get(text);
    };
    // Three letters or fewer match a whole word only, so "csc" never finds "cscs"
    // inside a sentence. Longer words match anywhere in the text.
    const wordIn = (text, word) => word.length <= 3 ? ` ${text} `.includes(` ${word} `) : text.includes(word);
    const nameHits = card => typed.filter(word => wordIn(foldOf(card.dataset.name || ''), word)).length;
    const textHits = card => typed.filter(word => wordIn(foldOf(card.dataset.search || ''), word)).length;
    const nameFits = card => textHits(card) === typed.length;
    // A name that carries the word outranks a mention buried in a description, so
    // "camp" puts Camp Rising Sun above a school that only says "campus".
    const grids = [...document.querySelectorAll('.school-grid')].map(grid => ({grid, order: [...grid.querySelectorAll('[data-school]')]}));
    const blocks = [...document.querySelectorAll('[data-section-block]')];
    const bestNameHits = block => Math.max(0, ...[...block.querySelectorAll('[data-school]')].filter(c => !c.hidden).map(nameHits));
    const arrange = () => {
      for (const {grid, order} of grids) {
        const sorted = typed.length
          ? [...order].sort((a, b) => nameHits(b) - nameHits(a) || textHits(b) - textHits(a) || order.indexOf(a) - order.indexOf(b))
          : order;
        for (const card of sorted) grid.appendChild(card);
      }
      // A section holding a matching name rises above the sections that only mention
      // the word in a description, so the first card on screen is the closest match.
      const ordered = typed.length
        ? [...blocks].sort((a, b) => bestNameHits(b) - bestNameHits(a) || blocks.indexOf(a) - blocks.indexOf(b))
        : blocks;
      for (const block of ordered) {
        const parent = block.parentElement;
        parent.insertBefore(block, parent.querySelector('[data-search-empty]'));
      }
    };
    const applyPicks = () => {
      for (const btn of document.querySelectorAll('[data-age],[data-grade]')) {
        const on = btn.dataset.age ? Number(btn.dataset.age) === pickedAge : Number(btn.dataset.grade) === pickedGrade;
        btn.classList.toggle('on', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      for (const card of document.querySelectorAll('[data-school]')) {
        card.hidden = Boolean((pickedAge && !ageFits(card, pickedAge)) || (pickedGrade && !gradeFits(card, pickedGrade)) || (typed.length && !nameFits(card)));
      }
      for (const block of document.querySelectorAll('[data-section-block]')) {
        const cards = [...block.querySelectorAll('[data-school]')];
        block.hidden = Boolean((pickedAge || pickedGrade || typed.length) && cards.length > 0 && cards.every(c => c.hidden));
      }
      const all = [...document.querySelectorAll('[data-school]')];
      const none = typed.length > 0 && all.length > 0 && all.every(c => c.hidden);
      for (const note of document.querySelectorAll('[data-search-empty]')) note.hidden = !none;
      // The filter control carries the number of pills in use, so a narrowed list
      // always says why it is narrowed while the pills themselves stay folded.
      const active = (pickedAge ? 1 : 0) + (pickedGrade ? 1 : 0);
      for (const badge of document.querySelectorAll('[data-filter-count]')) {
        badge.textContent = active ? String(active) : '';
        badge.hidden = !active;
      }
      for (const drawer of document.querySelectorAll('[data-filter-drawer]')) drawer.dataset.active = String(active);
      arrange();
    };
    // The home page carries the same box: it hands the word to this page as ?q=.
    const searchInputs = [...document.querySelectorAll('[data-search-input]')];
    for (const input of searchInputs) input.addEventListener('input', () => {
      typed = fold(input.value).split(' ').filter(Boolean);
      applyPicks();
    });
    for (const form of document.querySelectorAll('[data-search-form]')) form.addEventListener('submit', event => {
      event.preventDefault();
      const field = form.querySelector('input[name="q"]');
      const value = (field ? field.value : '').trim();
      const params = new URLSearchParams();
      if (value) params.set('q', value);
      if (chosen() === 'en') params.set('lang', 'en');
      location.href = disk
        ? `opportunities.html${params.size ? `#view:${params}` : ''}`
        : `opportunities.html${params.size ? `?${params}` : ''}`;
    });
    const typedOnArrival = state().get('q');
    if (typedOnArrival && searchInputs.length) {
      for (const input of searchInputs) input.value = typedOnArrival;
      typed = fold(typedOnArrival).split(' ').filter(Boolean);
    }
    document.addEventListener('click', event => {
      const btn = event.target.closest('[data-age],[data-grade]');
      if (!btn) return;
      if (btn.dataset.age) { const v = Number(btn.dataset.age); pickedAge = pickedAge === v ? 0 : v; }
      else { const v = Number(btn.dataset.grade); pickedGrade = pickedGrade === v ? 0 : v; }
      applyPicks();
    });
    applyPicks();
    function updateLanguage(lang) {
      setDocument(lang);
      document.title = views.find(view => view.lang === lang).dataset.title;
      control.textContent = lang === 'ar' ? 'English' : 'العربية';
      control.lang = lang === 'ar' ? 'en' : 'ar';
      control.dir = lang === 'ar' ? 'ltr' : 'rtl';
      for (const a of document.querySelectorAll('[data-local]')) {
        a.dataset.target ||= a.getAttribute('href');
        const suffix = lang === 'en' ? (disk ? '#view:lang=en' : '?lang=en') : '';
        // A link that carries its own #anchor keeps the query before the hash.
        const [path,hash] = a.dataset.target.split('#');
        a.setAttribute('href', hash ? `${path}${suffix}#${hash}` : a.dataset.target+suffix);
      }
      paintDeadlines();
    }
    control.hidden = false;
    control.addEventListener('click',() => {
      const lang = document.documentElement.lang === 'ar' ? 'en' : 'ar';
      preferred = lang;
      try { localStorage.setItem('scholarships-language',lang); } catch {}
      const params = state();
      params.set('lang',lang);
      writeState(params);
      closeMenus();
      updateLanguage(lang);
      applyPicks();
    });
    const sync = () => { closeMenus(); updateLanguage(chosen()); applyPicks(); };
    window.addEventListener('popstate',sync);
    if (disk) {
      window.addEventListener('hashchange',sync);
      for (const a of document.querySelectorAll('.skip')) a.addEventListener('click',e => {
        e.preventDefault();
        const main = document.querySelector(a.getAttribute('href'));
        main.focus(); main.scrollIntoView();
      });
    }
    for (const button of document.querySelectorAll('[data-copy]')) button.addEventListener('click', async () => {
      const pre = button.closest('.template')?.querySelector('pre');
      if (!pre) return;
      try {
        await navigator.clipboard.writeText(pre.textContent);
        button.textContent = button.dataset.copied;
        setTimeout(() => { button.textContent = button.dataset.label; }, 2000);
      } catch { pre.focus(); }
    });
    paintDeadlines();
    if (counts.length || badges.length) setInterval(paintDeadlines,60000);
    sync();
    // The plan step carries a language-specific id; #plan is the one link everyone shares.
    if (location.hash.split('?')[0] === '#plan') {
      const plan = document.querySelector(`#step-plan-${document.documentElement.lang === 'en' ? 'en' : 'ar'}`);
      if (plan) requestAnimationFrame(() => plan.scrollIntoView());
    }
    for (const form of document.querySelectorAll('.correction-form')) {
      const page = form.querySelector('[data-correction-page]');
      if (page) page.value = location.href.split('#')[0];
      form.addEventListener('submit', () => {
        const btn = form.querySelector('button[type="submit"]');
        if (!btn || btn.disabled) return;
        btn.disabled = true;
        if (btn.dataset.sending) btn.textContent = btn.dataset.sending;
      });
    }
    if (new URLSearchParams(location.search).get('sent') === '1') {
      const shown = [...document.querySelectorAll('.correction')].find(x => x.offsetParent !== null);
      if (shown) requestAnimationFrame(() => shown.scrollIntoView());
      for (const section of document.querySelectorAll('.correction')) {
        const form = section.querySelector('.correction-form');
        if (form) form.hidden = true;
        const sent = section.querySelector('[data-correction-sent]');
        if (sent) sent.hidden = false;
      }
    }
  });
})();
