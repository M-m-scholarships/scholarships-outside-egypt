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
  document.addEventListener('DOMContentLoaded', () => {
    const control = document.getElementById('language');
    const views = [...document.querySelectorAll('[data-language]')];
    const filters = ['q','status','country','cost'];
    const clean = x => x.normalize('NFKD').toLowerCase().replace(/\p{M}|\u0640/gu,'').replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/[’‘]/g,"'").trim();
    for (const card of document.querySelectorAll('[data-school]')) card.searchText = clean(card.dataset.search);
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
      form.addEventListener('change', () => setFilters(form));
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
    const dateParts = date => date.split('-').map(Number);
    const now = new Date();
    const today = Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
    const calendarItems = [...document.querySelectorAll('[data-date]')];
    const paintCalendar = () => {
      const now = new Date();
      const today = Date.UTC(now.getFullYear(),now.getMonth(),now.getDate());
      for (const el of calendarItems) {
        const l = el.closest('[data-language]').lang;
        const [y,m,d] = dateParts(el.dataset.date);
        const days = el.dataset.ends ? Math.ceil((Date.parse(el.dataset.ends)-now.getTime())/86400000) : (Date.UTC(y,m-1,d)-today)/86400000;
        const past = el.dataset.ends ? now.getTime() >= Date.parse(el.dataset.ends) : days < 0;
        el.closest('li').classList.toggle('past', past);
        el.classList.toggle('passed',past);
        el.textContent = past ? (l==='ar'?'الديدلاين عدّى':'Deadline passed') : days===0 ? (l==='ar'?'الديدلاين النهارده':'Due today') : l==='ar' ? (days===1?'باقي يوم واحد':days===2?'باقي يومين':`باقي ${days} ${days<=10?'أيام':'يوم'}`) : `${days} ${days===1?'day':'days'} left`;
      }
    };
    paintCalendar();
    if (calendarItems.length) setInterval(paintCalendar,60000);
    sync();
  });
})();
