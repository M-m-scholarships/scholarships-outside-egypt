'use strict';
(() => {
  const disk = location.protocol === 'file:';
  const state = () => new URLSearchParams(disk ? location.hash.startsWith('#view:') ? location.hash.slice(6) : '' : location.search);
  let preferred;
  try { preferred = localStorage.getItem('scholarships-language'); } catch {}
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
    const filters = ['q','status','country','cost','award','type','grade','birth'];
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
    // What an entry's own published condition says about this reader.
    // 'no' means a recorded condition rules them out; 'unknown' means the entry has no
    // recorded condition, or the reader hasn't given the detail needed to check it.
    const fitState = (card, grade, birth) => {
      const bf = card.dataset.condBirthFrom, bt = card.dataset.condBirthTo;
      const aMin = Number(card.dataset.condAgeMin) || 0, aMax = Number(card.dataset.condAgeMax) || 0;
      const minG = Number(card.dataset.condMinGrade) || 0;
      const entryGrades = (card.dataset.condEntryGrades || '').split(' ').filter(Boolean).map(Number);
      let fail = false, missing = false;
      // An age or a grade the entry's own page does not publish is not a guess we make:
      // give that detail and the entry drops out instead of standing in for an answer.
      const ageBasis = Boolean(bf || bt || aMin || aMax);
      const gradeBasis = Boolean(minG || entryGrades.length || (card.dataset.condCurrentGrades || '').trim());
      // A birth date on its own never pulls in an entry that publishes no age.
      // Give a grade as well and the entry is judged on the condition it does publish.
      if (birth && !ageBasis && !grade) return {state: 'noage', missing: false, recorded: false};
      if (grade && !gradeBasis) return {state: 'nograde', missing: false, recorded: false};
      if (bf || bt) {
        if (!birth) missing = true;
        else {
          if (bf && birth < new Date(`${bf}T00:00:00`)) fail = true;
          if (bt && birth > new Date(`${bt}T00:00:00`)) fail = true;
        }
      }
      if (aMin || aMax) {
        if (!birth) missing = true;
        else {
          const now = new Date();
          let age = now.getFullYear() - birth.getFullYear();
          const md = now.getMonth() - birth.getMonth();
          if (md < 0 || (md === 0 && now.getDate() < birth.getDate())) age--;
          if (aMin && age < aMin) fail = true;
          if (aMax && age > aMax) fail = true;
        }
      }
      if (minG) {
        if (!grade) missing = true;
        else if (grade - 1 < minG) fail = true;
      }
      if (entryGrades.length) {
        if (!grade) missing = true;
        else if (!entryGrades.includes(grade + 1)) fail = true;
      }
      const currentGrades = (card.dataset.condCurrentGrades || '').split(' ').filter(Boolean).map(Number);
      if (currentGrades.length) {
        if (!grade) missing = true;
        else if (!currentGrades.includes(grade)) fail = true;
      }
      const recorded = Boolean(bf || bt || minG || entryGrades.length || currentGrades.length);
      return {state: fail ? 'no' : (missing || !recorded) ? 'unknown' : 'yes', missing, recorded};
    };
    const fitLabels = lang => lang === 'ar'
      ? {yes:'ينفعلك', add:'كمّل بياناتك', none:'الجهة مش ناشرة شرط الصف'}
      : {yes:'Fits you', add:'Add your details', none:'No grade condition published'};
    const updateIndex = () => {
      const params = state();
      for (const view of views) {
        const form = view.querySelector('[data-filters]');
        if (!form) continue;
        for (const key of filters) form.elements[key].value = params.get(key) || '';
        const {q,status,country,cost,award,type,grade,birth} = form.elements;
        const tokens = clean(q.value).split(/\s+/).filter(Boolean);
        const gradeValue = Number(grade.value) || 0;
        const birthDate = birth.value ? new Date(`${birth.value}T00:00:00`) : null;
        const fitOn = Boolean(gradeValue || birthDate);
        const gridEl = view.querySelector('.school-grid');
        // Entries whose own page publishes no age or no grade are never counted as
        // matches; they can still be revealed, labelled, on request.
        const showUnstated = Boolean(gridEl && gridEl.dataset.unstated === '1');
        const labels = fitLabels(view.lang === 'ar' ? 'ar' : 'en');
        let n = 0, fits = 0, unclear = 0, ruled = 0, unstated = 0, unstatedTotal = 0;
        for (const card of view.querySelectorAll('[data-school]')) {
          const fit = fitState(card, gradeValue, birthDate);
          card.dataset.fit = fit.state;
          const tag = card.querySelector('[data-fit-tag]');
          if (tag) {
            tag.hidden = !fitOn;
            tag.textContent = fitOn ? (fit.state === 'yes' ? labels.yes : fit.missing ? labels.add : labels.none) : '';
            tag.classList.toggle('yes', fit.state === 'yes');
          }
          const fitOut = fit.state === 'no' || fit.state === 'noage' || fit.state === 'nograde';
          const show = tokens.every(token => card.searchText.includes(token)) && (!status.value || card.dataset.status === status.value) && (!country.value || card.dataset.country.split(' ').includes(country.value)) && (!cost.value || card.dataset.cost.split(' ').includes(cost.value)) && (!award.value || card.dataset.award === award.value) && (!type.value || card.dataset.type === type.value) && (!fitOn || !fitOut || (showUnstated && (fit.state === 'noage' || fit.state === 'nograde')));
          card.hidden = !show;
          if (show) { n++; if (fitOn) { if (fit.state === 'yes') fits++; else unclear++; } }
          else if (fitOn && fit.state === 'no') ruled++;
          else if (fitOn && (fit.state === 'noage' || fit.state === 'nograde')) unstated++;
          if (fitOn && (fit.state === 'noage' || fit.state === 'nograde')) unstatedTotal++;
        }
        const results = view.querySelector('[data-results]');
        results.dataset.count = n;
        results.textContent = view.lang === 'ar' ? `${n} من ${results.dataset.total} فرصة` : `${n} of ${results.dataset.total} opportunities`;
        const summary = view.querySelector('[data-fit-summary]');
        if (summary) {
          summary.hidden = !fitOn;
          summary.textContent = '';
          if (fitOn) {
            const ar = view.lang === 'ar';
            summary.append(document.createTextNode(ar
              ? `${fits} ينفعلك · ${unclear} محتاجة تأكيد · ${ruled} شرطها مش بينطبق عليك`
              : `${fits} fit you · ${unclear} need checking · ${ruled} ruled out by a published condition`));
            if (unstatedTotal) {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = 'unstated-toggle';
              btn.dataset.showUnstated = '1';
              btn.textContent = ar
                ? (showUnstated ? ` · اخفي الـ${unstatedTotal} اللي مش ناشرة الشرط` : ` · ${unstatedTotal} صفحتها مش ناشرة الشرط اللي دورت بيه — شوفهم`)
                : (showUnstated ? ` · hide the ${unstatedTotal} with no published condition` : ` · ${unstatedTotal} don't publish the condition you searched by — show them`);
              summary.append(btn);
            }
          }
        }
        if (summary) {
          summary.onclick = event => {
            const btn = event.target.closest('[data-show-unstated]');
            if (!btn || !gridEl) return;
            gridEl.dataset.unstated = gridEl.dataset.unstated === '1' ? '0' : '1';
            updateIndex();
          };
        }
        const grid = view.querySelector('.school-grid');
        if (grid && fitOn) {
          const fitRank = c => c.dataset.fit === 'yes' ? 0 : (c.dataset.fit === 'no' || c.dataset.fit === 'noage' || c.dataset.fit === 'nograde') ? 2 : 1;
          const stateRank = c => c.dataset.status === 'open' ? 0 : c.dataset.status === 'ineligible' ? 1 : 2;
          const rank = c => fitRank(c) * 10 + stateRank(c);
          const ordered = [...grid.querySelectorAll('[data-school]')].sort((a,b)=>rank(a)-rank(b));
          for (const c of ordered) grid.appendChild(c);
        }
        const empty = view.querySelector('[data-empty]');
        empty.hidden = n > 0;
        empty.textContent = fitOn ? empty.dataset.emptyFit : empty.dataset.emptyBase;
      }
    };
    function setFilters(form) {
      const params = state();
      for (const key of filters) {
        const value = form.elements[key].value;
        if (value.trim()) params.set(key,value); else params.delete(key);
      }
      writeState(params);
      updateIndex();
    }
    for (const form of document.querySelectorAll('[data-filters]')) {
      form.elements.q.addEventListener('input',() => setFilters(form));
      form.addEventListener('change',() => setFilters(form));
      form.addEventListener('submit', e => { e.preventDefault(); setFilters(form); });
      form.addEventListener('reset', e => {
        e.preventDefault();
        const params = state();
        for (const key of filters) params.delete(key);
        writeState(params);
        updateIndex();
      });
    }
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
      updateIndex();
    });
    const sync = () => { closeMenus(); updateLanguage(chosen()); updateIndex(); };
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
    }
    if (new URLSearchParams(location.search).get('sent') === '1') {
      for (const section of document.querySelectorAll('.correction')) {
        const form = section.querySelector('.correction-form');
        if (form) form.hidden = true;
        const sent = section.querySelector('[data-correction-sent]');
        if (sent) sent.hidden = false;
      }
    }
  });
})();
