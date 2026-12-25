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
    const filters = ['q','status','country','cost'];
    const clean = x => x.normalize('NFKD').toLowerCase().replace(/\p{M}|\u0640/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/[’‘]/g,"'").trim();
    for (const card of document.querySelectorAll('[data-school]')) card.searchText = clean(card.dataset.search);
    const counts = [...document.querySelectorAll('[data-countdown]')];
    const badges = [...document.querySelectorAll('[data-status-badge]')];
    const paintDeadlines = () => {
      for (const el of counts) {
        const lang = el.closest('[data-language]').lang === 'en' ? 'en' : 'ar';
        const state = deadlineState(el.dataset.date, el.dataset.ends);
        el.textContent = countText(state, lang);
        el.classList.toggle('passed', state.passed);
        const row = el.closest('li');
        if (row) row.classList.toggle('past', state.passed);
      }
      for (const el of badges) {
        const state = deadlineState(el.dataset.date, el.dataset.ends);
        const autoClosed = el.dataset.status === 'open' && state.passed;
        const effective = autoClosed ? 'closed' : el.dataset.status;
        el.textContent = autoClosed ? el.dataset.closedLabel : el.dataset.label;
        el.classList.toggle('closed', effective === 'closed');
        el.classList.toggle('open', effective === 'open');
        el.classList.toggle('ineligible', effective === 'ineligible');
        const card = el.closest('[data-school]');
        if (card) card.dataset.status = effective;
      }
    };
    const updateIndex = () => {
      const params = state();
      for (const view of views) {
        const form = view.querySelector('[data-filters]');
        if (!form) continue;
        for (const key of filters) form.elements[key].value = params.get(key) || '';
        const {q,status,country,cost} = form.elements;
        const tokens = clean(q.value).split(/\s+/).filter(Boolean);
        let n = 0;
        for (const card of view.querySelectorAll('[data-school]')) {
          const show = tokens.every(token => card.searchText.includes(token)) && (!status.value || card.dataset.status === status.value) && (!country.value || card.dataset.country.split(' ').includes(country.value)) && (!cost.value || card.dataset.cost.split(' ').includes(cost.value));
          card.hidden = !show;
          if (show) n++;
        }
        const results = view.querySelector('[data-results]');
        results.dataset.count = n;
        results.textContent = view.lang === 'ar' ? `${n} من ${results.dataset.total} فرصة` : `${n} of ${results.dataset.total} opportunities`;
        view.querySelector('[data-empty]').hidden = n > 0;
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
        a.setAttribute('href',a.dataset.target+suffix);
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
      updateLanguage(lang);
      updateIndex();
    });
    const sync = () => { updateLanguage(chosen()); updateIndex(); };
    window.addEventListener('popstate',sync);
    if (disk) {
      window.addEventListener('hashchange',sync);
      for (const a of document.querySelectorAll('.skip')) a.addEventListener('click',e => {
        e.preventDefault();
        const main = document.querySelector(a.getAttribute('href'));
        main.focus(); main.scrollIntoView();
      });
    }
    paintDeadlines();
    if (counts.length || badges.length) setInterval(paintDeadlines,60000);
    sync();
  });
})();
