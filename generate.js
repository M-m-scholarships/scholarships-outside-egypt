'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const path = require('node:path');
const root = __dirname;
// Cache-bust the assets on every content change: Pages caches for ten minutes, and a
// fresh page with a stale site.js leaves the filter looking broken.
const assetVersion = file => crypto.createHash('sha1').update(fs.readFileSync(path.join(root, file))).digest('hex').slice(0, 8);
const db = JSON.parse(fs.readFileSync(path.join(root, 'data.json'), 'utf8'));
const schools = db.institutions;
const sources = JSON.parse(fs.readFileSync(path.join(root, 'sources.json'), 'utf8'));
const b = (ar, en) => ({ar, en});
const esc = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const urlRx = /^https?:\/\//;
const sections = {index:b('الرئيسية','Home'),start:b('ابدأ من هنا','Start here'),opportunities:b('الفرص','Opportunities'),guides:b('دليل التقديم','Application guide'),calendar:b('الديدلاينز','Deadlines'),about:b('عن الموقع','About')};
const status = {open:b('مفتوح','Open'),ineligible:b('بشرط','Conditional'),closed:b('مقفول','Closed')};
const costs = {free:b('مجاني','Free'),fees:b('فيه رسوم','Fees'), 'paid-test':b('محتاج امتحان مدفوع','Needs a paid test')};
const types = {school:b('منحة ثانوي','High school'),summer:b('برنامج صيفي','Summer programme'),program:b('برنامج','Programme')};
const typeLabel = (s,l) => (types[s.type]||types.program)[l];
const grades = [
  {v:7, ar:'أولى إعدادي', en:'Prep 1 (Grade 7)'},
  {v:8, ar:'تانية إعدادي', en:'Prep 2 (Grade 8)'},
  {v:9, ar:'تالتة إعدادي', en:'Prep 3 (Grade 9)'},
  {v:10, ar:'أولى ثانوي', en:'Secondary 1 (Grade 10)'},
  {v:11, ar:'تانية ثانوي', en:'Secondary 2 (Grade 11)'},
  {v:12, ar:'تالتة ثانوي', en:'Secondary 3 (Grade 12)'}
];
const months = {ar:'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(' '),en:'January February March April May June July August September October November December'.split(' ')};
const dateLabel = (iso,l) => {const [y,m,d]=iso.split('-').map(Number); return `${d} ${months[l][m-1]} ${y}`;};
const official = b('صفحة التقديم الرسمية','Open the official application page');
const dateNote = b('المعلومات من المواقع الرسمية في تاريخ البحث، وممكن تتغير. الموقع الرسمي للجهة هو المرجع قبل التقديم.','Information comes from the official sites as of the research date and may change. Check the institution’s site before applying.');
// Absolute base: link previews, the sitemap and robots.txt need full URLs, not paths.
const SITE = 'https://barra-egypt.vercel.app/';
const OG_IMAGE = `${SITE}bareh-cover.png`;
const NAME = db.name;
const DESCRIPTOR = db.descriptor;
// The mark is drawn once, in tools/mark.py, and inlined here from its SVG so the
// header, the favicon and the OG image can never drift apart.
const MARK_SVG = fs.readFileSync(path.join(root, 'logo-mark.svg'), 'utf8').replace(/\s+/g, ' ').trim();
const CSS_V = assetVersion('style.css');
const JS_V = assetVersion('site.js');
const ogAlt = b(`${NAME.ar} — ${DESCRIPTOR.ar}`,`${NAME.ar} — ${DESCRIPTOR.en}`);
// Descriptions carry the name; clip() still caps them at 168 characters.
const pageDesc = (d,l) => clip(`${NAME[l]} · ${d[l]}`);
// One line that keeps the honest research date next to the live bits.
const liveNote = b(
  `الحالة والعدّ بيتحسبوا على جهاز القارئ من تاريخ الديدلاين وتاريخ النهاردة: لو الديدلاين عدّى، الحالة بتتحوّل لـ«مقفول» تلقائيًا، ولو مفيش ساعة إغلاق ومنطقة زمنية معلنة، العدّ بيمشي بأيام التقويم على الجهاز. ده مش تعديل في البحث: البحث بتاريخ ${dateLabel(db.researchDate,'ar')}، والموقع الرسمي للجهة هو المرجع.`,
  `Status and countdown are worked out on the reader’s device from the deadline and today’s date: a deadline that has passed turns the status to Closed automatically, and a deadline with no published cutoff time counts calendar days on that device. This doesn’t change the research: it is dated ${dateLabel(db.researchDate,'en')}, and the institution’s own site is the reference.`
);
const countNote = b('العدّ بيتحسب على جهاز القارئ، ومن غير ساعة إغلاق معلنة بيمشي بأيام التقويم.','The countdown runs on the reader’s device, and with no published cutoff time it counts calendar days.');
const clip = (text, max = 168) => {
  const flat = String(text).replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max);
  const stop = Math.max(cut.lastIndexOf(' '), cut.lastIndexOf('،'), cut.lastIndexOf(','), cut.lastIndexOf('.'), cut.lastIndexOf('؛'));
  return `${(stop > max * 0.6 ? cut.slice(0, stop) : cut).trim()}…`;
};
const sPages = new Set();
for (const s of schools) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.slug) || sPages.has(s.slug) || !urlRx.test(s.url) || !status[s.status] || !s.fields.length || (s.calendar.date !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(s.calendar.date) || Number.isNaN(Date.parse(s.calendar.date)))) || s.countries.some(x=>!db.countries[x]) || s.costs.some(x=>!costs[x])) throw new Error(`Check institution ${s.slug}`);
  sPages.add(s.slug);
  for (const item of [s.name,s.calendar.name,s.calendar.text,s.calendar.status,...s.fields.flatMap(f=>[f.label,f.text])]) if (!item.ar || !item.en) throw new Error(`Both languages are required for ${s.slug}`);
  if (s.calendar.endsAt && Number.isNaN(Date.parse(s.calendar.endsAt))) throw new Error(`endsAt must be a date-time: ${s.slug}`);
  if (s.statusLabel && (!s.statusLabel.ar || !s.statusLabel.en)) throw new Error(`statusLabel needs both languages: ${s.slug}`);
  if (!types[s.type]) throw new Error(`type must be one of ${Object.keys(types).join(', ')}: ${s.slug}`);
  if (s.timeline && Object.values(s.timeline).some(x => x && (!x.ar || !x.en))) throw new Error(`timeline needs both languages: ${s.slug}`);
  if (!s.money || !s.money.ar || !s.money.en) throw new Error(`money needs both languages: ${s.slug}`);
  const el = s.eligibility || {};
  for (const key of ['birthFrom','birthTo']) if (el[key] && !/^\d{4}-\d{2}-\d{2}$/.test(el[key])) throw new Error(`eligibility.${key} must be a date: ${s.slug}`);
  if (el.minCompletedGrade && !(el.minCompletedGrade >= 1 && el.minCompletedGrade <= 12)) throw new Error(`eligibility.minCompletedGrade out of range: ${s.slug}`);
  if (el.entryGrades && (!Array.isArray(el.entryGrades) || el.entryGrades.some(g => !(g >= 1 && g <= 12)))) throw new Error(`eligibility.entryGrades must be grades: ${s.slug}`);
  if (el.currentGrades && (!Array.isArray(el.currentGrades) || el.currentGrades.some(g => !(g >= 1 && g <= 12)))) throw new Error(`eligibility.currentGrades must be grades: ${s.slug}`);
}
if(db.contactUrl && !/^(?:https:\/\/|mailto:)/.test(db.contactUrl)) throw new Error('contactUrl must use https or mailto');
// Only a tiny subset of formatting is needed: bold, plain lists, and links.
function rich(x) {
  return x.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g).map(y=>{
    if(y.startsWith('**')&&y.endsWith('**')) return `<strong>${esc(y.slice(2,-2))}</strong>`;
    if(urlRx.test(y)) return `<a class="url" dir="ltr" href="${esc(y)}">${esc(y)}</a>`;
    // A clock time keeps its own bidi isolate, so the comma after a year can never
    // slide between the hour and the minutes.
    return esc(y).replace(/(\d{1,2}:\d{2})/g,'<bdi>$1</bdi>');
  }).join('');
}
function prose(t) {
  return t.split(/\n\n+/).map(block=>{
    const lines=block.split('\n'); const point=lines.findIndex(line=>line.startsWith('- '));
    const para=x=>x.length?`<p>${rich(x.join(' '))}</p>`:'';
    return point<0?para(lines):para(lines.slice(0,point))+`<ul>${lines.slice(point).map(x=>`<li>${rich(x.slice(2))}</li>`).join('')}</ul>`;
  }).join('');
}
const strip = x=>x.replace(/\*\*/g,'');
const route = (base,k) => `${base}${k}.html`;
const schoolHref = (base,slug) => `${base}institutions/${slug}.html`;
const ARROW = '<svg class="arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const local = (href, text, cls='') => `<a data-local href="${esc(href)}"${cls?` class="${cls}"`:''}>${text}</a>`;
const badge = (key,text) => `<span class="badge ${key}">${esc(text)}</span>`;
// A status badge carries its research value and its deadline so the page can close it on its own.
const badgeLabel = (s,l) => s.statusLabel ? s.statusLabel[l] : status[s.status][l];
const statusBadge = (key,label,closedLabel,s) => `<span class="badge ${key}" data-status-badge data-status="${esc(key)}" data-date="${esc(s.calendar.date||'')}"${s.calendar.endsAt?` data-ends="${esc(s.calendar.endsAt)}"`:''} data-label="${esc(label)}" data-closed-label="${esc(closedLabel)}">${esc(label)}</span>`;
// What each institution publishes about the award itself: full, partial, or nothing published.
const awards = {full:{ar:'كاملة',en:'Full'},partial:{ar:'جزئية',en:'Partial'},unpublished:{ar:'مش منشورة',en:'Not published'}};
const awardLabel = (s,l) => (awards[s.award]||awards.unpublished)[l];
const countdown = s => (s.calendar.date && s.status !== 'closed') ? `<span class="count" data-countdown data-date="${esc(s.calendar.date)}"${s.calendar.endsAt?` data-ends="${esc(s.calendar.endsAt)}"`:''}></span>` : '';
// The three states as a single strip: a badge and a short gloss each, one row that
// wraps on a phone, instead of a paragraph explaining the same three words.
const stateLegend = l => `<ul class="state-legend">${[['open',b('الدورة شغالة','the cycle is running')],['closed',b('الديدلاين عدّى','the deadline has passed')],['ineligible',b('شرط مش أي حد بيحققه','a published condition not everyone meets')]].map(([k,gloss])=>`<li><span class="badge ${k}">${esc(status[k][l])}</span><span class="legend-gloss">${esc(gloss[l])}</span></li>`).join('')}</ul>`;
const titleBlock = (eyebrow,name,copy='') => `<header class="page-title"><div class="kicker">${esc(eyebrow)}</div><h1>${esc(name)}</h1>${copy?`<p class="lead">${esc(copy)}</p>`:''}</header>`;
const note = l => `<aside class="research-note"><strong>${esc(b('تاريخ البحث','Research date')[l])}: <time datetime="${db.researchDate}">${dateLabel(db.researchDate,l)}</time></strong><p>${esc(dateNote[l])}</p></aside>`;
function render(id,title,base,desc,content,relPath) {
  const current=id==='institution'?'opportunities':id;
  const pageTitle = id==='index' ? `${NAME.ar} | ${DESCRIPTOR.ar}` : `${title.ar} | ${NAME.ar}`;
  const viewTitle = l => id==='index' ? `${NAME[l]} | ${DESCRIPTOR[l]}` : `${title[l]} | ${NAME[l]}`;
  const absolute=`${SITE}${relPath}`;
  const views=['ar','en'].map(l=>{
    const nav=Object.entries(sections).map(([k,v])=>`<li><a data-local href="${route(base,k)}"${k===current?' aria-current="page"':''}>${esc(v[l])}</a></li>`).join('');
    return `<div class="lang-view" data-language="${l}" lang="${l}" dir="${l==='ar'?'rtl':'ltr'}" data-title="${esc(viewTitle(l))}">
<a class="skip" href="#main-${l}">${b('الانتقال للمحتوى','Skip to content')[l]}</a>
<header class="masthead"><div class="shell masthead-inner"><div class="brand-line">${local(route(base,'index'),`<span class="brand-mark">${MARK_SVG}</span><span class="brand-text"><span class="brand-name">${esc(NAME[l])}</span><span class="brand-descriptor">${esc(DESCRIPTOR[l])}</span></span>`,'brand')}</div><div class="menu" data-menu><button type="button" class="menu-toggle" data-menu-toggle aria-expanded="false" aria-controls="menu-${l}" aria-label="${b('قائمة','Menu')[l]}"><span class="menu-bars" aria-hidden="true"></span><span class="menu-label">${b('قائمة','Menu')[l]}</span></button><nav class="menu-panel" id="menu-${l}" aria-label="${b('القائمة الرئيسية','Main menu')[l]}" hidden><ul>${nav}</ul></nav></div></div></header>
<main id="main-${l}" class="shell" tabindex="-1">${content(l)}</main>
<footer class="footer"><div class="shell footer-inner"><p>${esc(db.credits[l])}</p><p>${local(route(base,'about'),esc(`${b('تاريخ البحث','Research date')[l]}: ${dateLabel(db.researchDate,l)}`))}</p></div></footer>
</div>`;
  }).join('\n');
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(pageTitle)}</title><meta name="description" content="${esc(pageDesc(desc,'ar'))}"><link rel="canonical" href="${esc(absolute)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(NAME.ar)}"><meta property="og:locale" content="ar_EG"><meta property="og:locale:alternate" content="en_US"><meta property="og:title" content="${esc(pageTitle)}"><meta property="og:description" content="${esc(pageDesc(desc,'ar'))}"><meta property="og:url" content="${esc(absolute)}"><meta property="og:image" content="${esc(OG_IMAGE)}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(ogAlt.ar)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(pageTitle)}"><meta name="twitter:description" content="${esc(pageDesc(desc,'ar'))}"><meta name="twitter:image" content="${esc(OG_IMAGE)}"><meta name="twitter:image:alt" content="${esc(ogAlt.ar)}">
<link rel="icon" href="${base}favicon-32.png" sizes="32x32" type="image/png"><link rel="icon" href="${base}favicon-16.png" sizes="16x16" type="image/png"><link rel="apple-touch-icon" href="${base}apple-touch-icon.png"><link rel="manifest" href="${base}manifest.webmanifest"><meta name="theme-color" content="#104536"><link rel="stylesheet" href="${base}style.css?v=${CSS_V}"><script src="${base}site.js?v=${JS_V}"></script></head>
<body data-page="${id}"><button type="button" class="language" id="language" hidden lang="en" dir="ltr">English</button>${views}</body></html>\n`;
}
function save(filename, ...args) {fs.writeFileSync(path.join(root, filename),render(...args,filename));}
const dateOf = n => (schools.find(s=>s.number===n)?.calendar.date)||'';
const endsOf = n => (schools.find(s=>s.number===n)?.calendar.endsAt)||'';
function linkSchool(i,l,label) {const s=schools.find(s=>s.number===i); return s?local(schoolHref('',s.slug),`<bdi>${esc(label||s.name[l])}</bdi>`):'';}
function start(l) {
  const [opening,...choices]=db.start[l].split('\n\n');
  return `<section class="start"><h2>${rich(opening.replace(/[:：]\s*$/,''))}</h2><ol class="start-grid">${choices.map((text,i)=>{
    const links=i===0?linkSchool(1,l,'Camp Rising Sun'):i===1?linkSchool(2,l,'AFS Global STEM Academies'):`${linkSchool(14,l,'Storm King')} <span class="or">${b('أو','or')[l]}</span> ${linkSchool(15,l,'NMH')}`;
    const plain=i<2?text.replace(/^\*\*\d+\. [^*]+?\*\*\s*[—:]?\s*/, ''):text;
    // The list follows the deadline, not the copy: each card carries the date its
    // entry closes, and the page drops the ones that have already closed.
    const until=i===0?dateOf(1):i===1?dateOf(2):[dateOf(14),dateOf(15)].filter(Boolean).sort()[0]||'';
    const ends=i===0?endsOf(1):i===1?endsOf(2):endsOf(14)||endsOf(15);
    return `<li${until?` data-until="${esc(until)}"`:''}${ends?` data-ends="${esc(ends)}"`:''}><h3>${links}</h3><p>${rich(plain)}</p></li>`;
  }).join('')}</ol></section>`;
}
// The start page cites official pages by entry slug, so the URL always comes from data.json.
const startRef = t => String(t).replace(/\{\{([a-z0-9-]+)\}\}/g, (m, slug) => {
  const hit = schools.find(x => x.slug === slug);
  if (!hit) throw new Error(`startHere cites an unknown entry: {{${slug}}}`);
  return hit.url;
});
const freeCount = schools.filter(s => (s.costs||[]).includes('free')).length;
const countryCount = new Set(schools.flatMap(s => s.countries||[])).size;
function factsStrip(l) {
  const rows = [
    [`${schools.length}`, b('فرصة','opportunities')[l]],
    [`${freeCount}`, b('من غير رسوم ولا امتحان مدفوع','with no fees and no paid test')[l]],
    [`${countryCount}`, b('بلد','countries')[l]]
  ];
  return `<section class="facts" aria-label="${esc(b('أرقام الموقع','The site in numbers')[l])}">${rows.map(([v,k])=>`<div class="fact"><span class="fact-value">${esc(v)}</span><span class="fact-label">${esc(k)}</span></div>`).join('')}</section>`;
}
const desc = {
  index:b(clip(db.tagline.ar),clip(db.tagline.en)),
  opportunities:b(`دليل التقديم: ${schools.length} فرصة برّة مصر، بالديدلاين والرسوم والمتطلبات، ومكتوب جنب كل حاجة لينكها الرسمي.`,`Application guide: ${schools.length} opportunities outside Egypt, with deadlines, fees and requirements, and the official link next to each one.`),
  guides:b(`${db.guide.length} خطوات عملية لتحسين فرص القبول: درجة الإنجليزي، العلاقة بالمدرسين، بروفايل واحد لأكتر من مدرسة، وديدلاين المساعدات.`,`${db.guide.length} practical steps to improve your chances: your English score, your teachers, one profile for several schools, and the aid deadline.`),
  calendar:b(clip(db.calendarIntro.ar),clip(db.calendarIntro.en)),
  about:b('مين عمل الموقع، ومصدر كل رقم فيه، وطريقة التصحيح.','Who made the site, where every figure comes from, and how to send a correction.'),
  start:b(clip(db.startHere.intro.ar),clip(db.startHere.intro.en))
};
// One complete opportunity card straight under the numbers, so a first-time reader
// meets a real entry before the filters. Same card component as the list page.
save('index.html','index',db.title,'',desc.index,l=>`<section class="hero"><div class="hero-copy"><div class="hero-head"><span class="hero-mark" aria-hidden="true">${MARK_SVG.replaceAll('b-knob','b-knob-hero')}</span><p class="kicker">${b(`دليل التقديم · ${schools.length} فرصة`,`Application guide · ${schools.length} opportunities`)[l]}</p></div><h1 class="brand-h1">${esc(NAME[l])}</h1><p class="hero-lead">${rich(db.tagline[l])}</p></div><div class="actions hero-actions">${local('start.html',`${b('ابدأ من هنا','Start here')[l]}${ARROW}`,'button cta')}${local('opportunities.html',b('شوف الفرص','Explore all opportunities')[l],'button secondary')}${local('calendar.html',b('شوف الديدلاينز','View deadlines')[l],'button secondary')}</div></section><div class="front">${factsStrip(l)}</div><section class="epigraph"><p class="statement">${esc(db.statement[l])}</p>${db.aboutOpening?`<p class="epigraph-by">${esc(db.aboutOpening[l].split('\n\n')[0])}</p>`:''}</section><p class="inside-line">${b('جوه كمان: الفلوس، والشروط، والخطة، والرسايل.','Also inside: the money, the requirements, the plan, and the ready-to-send emails.')[l]} ${local('guides.html',b('دليل التقديم','Application guide')[l],'inside-link')}</p>`);
function pick(k,label,items,l) {
  return `<label>${esc(label[l])}<select name="${k}"><option value="">${b('الكل','All')[l]}</option>${Object.entries(items).map(([key,v])=>`<option value="${key}">${esc(v[l])}</option>`).join('')}</select></label>`;
}
function field(s,label) {const f=s.fields.find(f=>f.label.en===label);return f?f.text:b('','');}
function searchCard(s,l,extra) {
  const text=[s.name,...s.fields.map(f=>f.text),...s.fields.map(f=>f.label),...s.countries.map(k=>db.countries[k]),status[s.status],types[s.type]||types.program,...s.costs.map(k=>costs[k])].flatMap(x=>[x.ar,x.en]).map(strip).join(' ');
  const el = s.eligibility || {};
  const cond = [el.ageMin?` data-cond-age-min="${esc(el.ageMin)}"`:'', el.ageMax?` data-cond-age-max="${esc(el.ageMax)}"`:'', el.birthFrom?` data-cond-birth-from="${esc(el.birthFrom)}"`:'', el.birthTo?` data-cond-birth-to="${esc(el.birthTo)}"`:'', el.minCompletedGrade?` data-cond-min-grade="${el.minCompletedGrade}"`:'', el.entryGrades&&el.entryGrades.length?` data-cond-entry-grades="${el.entryGrades.join(' ')}"`:'', el.currentGrades&&el.currentGrades.length?` data-cond-current-grades="${el.currentGrades.join(' ')}"`:''].join('');
  return `<article class="school-card" data-school="${s.slug}" data-status="${s.status}" data-award="${esc(s.award||'unpublished')}" data-country="${s.countries.join(' ')}" data-cost="${s.costs.join(' ')}" data-type="${esc(s.type||'program')}" data-search="${esc(text)}"${cond}><div class="card-meta"><span class="ordinal">${String(s.number).padStart(2,'0')}</span><span class="stamp">${b('متراجع من المصدر','Checked at source')[l]}</span>${statusBadge(s.status,badgeLabel(s,l),status.closed[l],s)}</div><h2>${local(schoolHref('',s.slug),`<bdi>${esc(s.name[l])}</bdi>`)}</h2><p class="country">${rich(field(s,'Country')[l])}<span class="type-chip">${esc(typeLabel(s,l))}</span></p><p class="fit-line" data-fit-tag hidden></p><p class="card-award ${esc(s.award||'unpublished')}"><span class="award-label">${b('المنحة','Award')[l]}</span><b>${awardLabel(s,l)}</b>${s.awardNote?`<span class="award-note">${esc(s.awardNote[l])}</span>`:''}</p><div class="card-deadline"><span class="chip-label">${b('الديدلاين','Deadline')[l]}</span><p>${rich(field(s,'Deadline')[l])}</p>${countdown(s)?`<p class="card-count">${countdown(s)}</p>`:''}</div><div class="card-cost"><span class="chip-label">${b('الفلوس في سطر','Cost at a glance')[l]}</span><p>${rich(field(s,'Cost at a glance')[l])}</p></div>${extra&&extra.cond&&s.eligibility&&s.eligibility.note?`<p class="card-cond"><span class="chip-label">${b('الشرط','Condition')[l]}</span>${esc(s.eligibility.note[l])}</p>`:''}${extra&&extra.source?`<p class="card-source"><span class="chip-label">${b('المصدر الرسمي','Official source')[l]}</span><a dir="ltr" href="${esc(s.url)}">${esc(s.url.replace(/^https?:\/\//,''))}</a></p>`:''}</article>`;
}
save('opportunities.html','opportunities',sections.opportunities,'',desc.opportunities,l=>`${titleBlock(b('الفرص','Opportunities')[l],b('المدارس والمنح','Schools and scholarships')[l],b('دوّروا بالاسم أو البلد أو أي كلمة في التفاصيل. الفلاتر بتشتغل مع بعض.','Search by name, country or anything in the details. You can combine filters.')[l])}
<form class="filters" data-filters role="search"><label>${b('البحث','Search')[l]}<input type="search" name="q" placeholder="${b('مثلاً: TOEFL أو جنوب أفريقيا','For example: TOEFL or South Africa')[l]}"></label>${pick('status',b('الحالة','Status'),status,l)}${pick('country',b('البلد','Country'),db.countries,l)}${pick('cost',b('التكلفة','Cost'),costs,l)}${pick('award',b('المنحة','Award'),awards,l)}${pick('type',b('النوع','Type'),types,l)}<button type="reset" class="button secondary">${b('امسحوا الفلاتر','Clear filters')[l]}</button><fieldset class="fit"><legend>${b('ينفعلك؟','Does it fit you?')[l]}</legend><label>${b('الصف','Grade')[l]}<select name="grade"><option value="">${b('اختاروا الصف','Pick your grade')[l]}</option>${grades.map(g=>`<option value="${g.v}">${esc(g[l])}</option>`).join('')}</select></label><label>${b('تاريخ الميلاد','Date of birth')[l]}<input type="date" name="birth" min="2003-01-01" max="2016-12-31"></label><p class="fit-note">${b('لما تحط الصف أو تاريخ الميلاد، بتختفي الفرص اللي شرطها المنشور مش بينطبق عليك، وبتختفي كمان الفرص اللي صفحتها مش ناشرة الشرط ده أصلاً، عشان مفيش حاجة تظهرلك على تخمين. واللي ينفعك بيطلع الأول. معادلة الصفوف هنا زي الموقع: تالتة إعدادي = الصف 9.','Once you give a grade or a date of birth, opportunities whose published condition rules you out are hidden, and so are opportunities whose own page does not publish that condition at all, so nothing shows up on a guess. The ones that fit you come first. Grade equivalence here follows the site: 3rd prep = Grade 9.')[l]}</p></fieldset><p class="filter-legend">${b('كاملة يعني الجهة ناشرة إن المنحة بتغطي المصاريف كلها، وجزئية يعني مساعدة بتغطي جزء، ومش منشورة يعني الجهة مش ناشرة قيمة المنحة.','Full means the institution publishes that the award covers the whole cost, partial means aid that covers part of it, and not published means the institution hasn’t published the award’s value.')[l]}</p></form>
<p class="fit-summary" data-fit-summary hidden></p>
<p class="index-note">${b('الحالة حسب دورة البحث. فلتر «مجاني» للفرص المؤكد إنها من غير رسوم. لو الرسوم مش منشورة، ده مش معناه إنها مجانية.','Statuses reflect the researched cycle. “Free” only includes opportunities confirmed to have no fees. An unpublished fee doesn’t mean it’s free.')[l]}</p><p class="index-note">${esc(liveNote[l])}</p><p class="results" data-results role="status" aria-live="polite" data-total="${schools.length}">${schools.length} / ${schools.length}</p><p class="empty" data-empty data-empty-base="${esc(b('مفيش نتائج بالفلاتر دي. جرّبوا تغيّروا البحث أو تشيلوا فلتر.','No matches. Try a different search or clear a filter.')[l])}" data-empty-fit="${esc(b('مفيش فرصة مطابقة للصف وتاريخ الميلاد دول. جرّبوا تشيلوا الصف أو الميلاد، أو تشيلوا فلتر تاني.','Nothing matches that grade and date of birth. Try clearing the grade or the date of birth, or another filter.')[l])}" hidden>${b('مفيش نتائج بالفلاتر دي. جرّبوا تغيّروا البحث أو تشيلوا فلتر.','No matches. Try a different search or clear a filter.')[l]}</p><section class="school-grid" aria-label="${sections.opportunities[l]}">${schools.map(s=>searchCard(s,l)).join('')}</section>`);
fs.mkdirSync(path.join(root,'institutions'),{recursive:true});
// Institution pages: a top block (status, deadline, countdown) then grouped sections.
// Every field keeps its own label and wording; only the order and the headings change.
const detailGroups = [
  {heading:b('التقديم','Applying'),labels:['Application link','Application system','Interview']},
  {heading:b('الفلوس','Money'),labels:['Cost at a glance','Fees','Financial aid']},
  {heading:b('المطلوب','Requirements'),labels:['Tests','Recommendation','Recommendations','What you need','Eligibility']},
  {heading:b('ملاحظات','Notes'),labels:['Status','Note','Why it\u2019s not available','Why it\u2019s not a fit']}
];
const detailTop = new Set(['Country','Deadline']);

// Three lines on an entry: who it suits, what the selection weighs (only what the
// institution publishes, "not published" where it says nothing), and one step to
// take today, which is the site's own suggestion rather than a claim about them.
// A published-dates timeline: only what the institution itself puts on its page.
// Anything it does not publish reads "not announced" rather than a guess, and the
// header above keeps the full deadline wording, so this stays a short table.
const timelineBlock = (s,l) => {
  const t = s.timeline;
  if (!t) return '';
  const row = (label,v) => `<div><dt>${label}</dt><dd>${v?esc(v[l]):`<span class="not-announced">${b('مش معلن','Not announced')[l]}</span>`}</dd></div>`;
  return `<section class="timeline-block"><h2>${b('المواعيد','Dates')[l]}</h2><dl class="timeline-rows">${row(b('فتح التقديم','Applications open')[l],t.opens)}${row(b('الديدلاين','Deadline')[l],t.deadline)}${row(b('النتيجة','Decision')[l],t.decision)}</dl><p class="timeline-note">${b('المواعيد من صفحة الجهة نفسها. «مش معلن» معناها إن الجهة ما نشرتش الموعد، مش إن مفيش موعد.','Dates come from the institution’s own page. “Not announced” means it publishes no date, not that there is none.')[l]}</p></section>`;
};
const fitCard = (s,l) => {
  const f = s.fit;
  if (!f) return '';
  const row = (label,text,src) => `<div><dt>${label}</dt><dd>${esc(text)}${src?` <a class="fit-src" href="${esc(src)}" target="_blank" rel="noopener">${b('المصدر','Source')[l]}</a>`:''}</dd></div>`;
  const el = s.eligibility || {};
  // What the filter's grade check reads, and where it came from, so the reader can
  // see the same sentence the check does instead of trusting a hidden rule.
  const admit = el.note && el.source
    ? `<p class="admit-line"><span class="admit-label">${b('شرط الأهلية المنشور','Published admission condition')[l]}</span> ${esc(el.note[l])} <a class="fit-src" href="${esc(el.source)}" target="_blank" rel="noopener">${b('المصدر','Source')[l]}</a></p>`
    : `<p class="admit-line"><span class="admit-label">${b('شرط الأهلية المنشور','Published admission condition')[l]}</span> ${b('الجهة مش ناشرة الصفوف اللي بتقبل فيها ولا شرط سن، عشان كده الفلتر بيعرضها «محتاجة تأكيد» مش «ينفعلك».','The institution publishes neither the grades it admits into nor an age condition, so the filter shows this one as needing a check rather than as a fit.')[l]}</p>`;
  return `<section class="fit-card"><h2>${b('ينفعلك؟','Does it fit you?')[l]}</h2><dl class="fit-rows">${row(b('يناسب مين','Who it suits')[l],f.suits[l])}${row(b('الاختيار بيعتمد على إيه','What the selection weighs')[l],f.weighs[l],f.weighsSource)}${row(b('خطوة النهارده','One step today')[l],f.step[l])}</dl>${admit}</section>`;
};
// Closed entries: what a reader can do now, and when it opens again. A reopening
// is only stated where the institution publishes one; otherwise the line says so.
const prepareTitle = b('جهّز من دلوقتي','Prepare from now');
const prepareReopen = b('هيفتح تاني','Opens again');
const prepareNow = b('في الوقت ده','In the meantime');
const prepareNote = b('الشروط اللي فوق من الدورة اللي قفلت، والجهة بتعلن شروط الدورة الجاية على صفحتها.','The conditions above are from the cycle that closed, and the institution announces the next cycle’s conditions on its own page.');
const prepareAuto = {
  reopen: b('مش معلن. المواعيد بتتعلن على صفحة الجهة.','Not announced. Dates are announced on the institution’s page.'),
  now: b('اقروا الشروط المنشورة فوق، وشوفوا المطلوب في التقديم، وابدأوا من الخطة.','Read the published conditions above, look at what the application asks for, and start from the plan.')
};
// Entries with their own copy show it always. The rest carry the generic block,
// which stays hidden until that entry's own deadline closes the page.
const prepareBlock = (s,l) => {
  const own = s.prepare;
  if (!own && s.status !== 'open') return '';
  const copy = own || prepareAuto;
  return `<section class="prepare" id="prepare"${own?'':' hidden data-prepare-auto'}><h2>${prepareTitle[l]}</h2><p class="prepare-line"><span class="chip-label">${prepareReopen[l]}</span> <b>${esc(copy.reopen[l])}</b></p><p class="prepare-line"><span class="chip-label">${prepareNow[l]}</span> ${esc(copy.now[l])}</p><p class="prepare-note">${prepareNote[l]}</p><p class="plan-link">${local('../start.html#plan',b('إزاي تخطط من دلوقتي','Plan from now')[l])}</p></section>`;
};
const shareText = (s,l) => `${s.name[l]} — ${b('دليل المنح والمدارس برّة مصر','Scholarships and schools outside Egypt')[l]}\n${SITE}institutions/${s.slug}.html`;
const shareButton = (s,l) => `<a class="button secondary share" href="https://wa.me/?text=${encodeURIComponent(shareText(s,l))}" target="_blank" rel="noopener">${b('شاركوا الفرصة على واتساب','Share on WhatsApp')[l]}</a>`;
// The correction form renders only once a destination is set in data.json, so no
// address is ever published and the live page never carries a form that goes nowhere.
const correction = l => {
  const cfg = db.correction;
  if (!cfg || !cfg.enabled || !cfg.endpoint) return '';
  const places = [...schools.map(x=>x.name[l]), b('صفحة تانية','Another page')[l]];
  return `<section class="correction" id="correction"><h2>${b('لقيت معلومة غلط؟ ابعتلي','Found something wrong? Tell me')[l]}</h2><p>${b('لو لقيتوا رقم أو شرط أو لينك غلط، اكتبوا الغلط فين وإيه الصح، ولو معاكم لينك من موقع الجهة حطوه. مش لازم تكتبوا إيميل، بس لو عايزين رد سيبوه.','If a figure, a condition or a link is wrong, say where it is and what it should be, and add a link from the institution’s site if you have one. You don’t have to leave an email, but if you want a reply, add one.')[l]}</p><form class="correction-form" action="${esc(cfg.endpoint)}" method="POST"><input type="hidden" name="access_key" value="${esc(cfg.key||'')}"><input type="hidden" name="subject" value="Bara — correction"><input type="hidden" name="redirect" value="${SITE}about.html?sent=1#correction"><input type="hidden" name="page" value="" data-correction-page><label>${b('المعلومة فين؟','Where is it?')[l]}<select name="where">${places.map(o=>`<option>${esc(o)}</option>`).join('')}</select></label><label>${b('إيه الغلط؟','What’s wrong?')[l]}<textarea name="message" rows="4" required></textarea></label><label>${b('لينك المصدر (لو موجود)','Source link (if you have one)')[l]}<input type="url" name="source" inputmode="url"></label><label>${b('إيميلكم (اختياري، لو عايزين رد)','Your email (optional, if you want a reply)')[l]}<input type="email" name="email" autocomplete="email"></label><input type="text" name="botcheck" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="button">${b('ابعتوا التصحيح','Send the correction')[l]}</button></form><p class="correction-sent" data-correction-sent hidden>${b('وصل، شكرًا. لو حطيتوا إيميل، الرد هيجيلكم عليه.','Sent, thank you. If you left an email, the reply will come there.')[l]}</p></section>`;
};

for (const [i,s] of schools.entries()) {
  const instDesc=b(clip(`${s.name.ar} · ${field(s,'Country').ar} · ${field(s,'Deadline').ar}`),clip(`${s.name.en} · ${field(s,'Country').en} · ${field(s,'Deadline').en}`));
  save(`institutions/${s.slug}.html`,'institution',s.name,'../',instDesc,l=>{
    const neighbor=(n,label)=>n?local(schoolHref('../',n.slug),`<span>${esc(label)}</span><strong><bdi>${esc(n.name[l])}</bdi></strong>`):'';
    const grouped = detailGroups.map(g=>s.fields.filter(f=>g.labels.includes(f.label.en)));
    const leftover = s.fields.filter(f=>!detailTop.has(f.label.en) && !detailGroups.some(g=>g.labels.includes(f.label.en)));
    grouped[grouped.length-1] = grouped[grouped.length-1].concat(leftover);
    const sections = detailGroups.map((g,i)=>grouped[i].length?`<section class="detail-section"><h2>${esc(g.heading[l])}</h2><dl class="detail-fields">${grouped[i].map(f=>`<div><dt>${esc(f.label[l])}</dt><dd>${rich(f.text[l])}</dd></div>`).join('')}</dl></section>`:'').join('');
    return `<article class="detail"><div class="backline">${local('../opportunities.html',b('كل الفرص','All opportunities')[l])}<span class="ordinal">${String(s.number).padStart(2,'0')} / ${schools.length}</span></div><header class="detail-head"><div class="detail-head-copy"><div class="detail-status">${statusBadge(s.status,badgeLabel(s,l),status.closed[l],s)}</div><h1><bdi>${esc(s.name[l])}</bdi></h1><p class="lead">${rich(field(s,'Country')[l])}</p><p class="actions"><a class="button" href="${esc(s.url)}">${official[l]}</a>${shareButton(s,l)}</p></div><div class="detail-deadline"><p class="deadline-label">${b('الديدلاين','Deadline')[l]}</p><p class="deadline-text">${rich(field(s,'Deadline')[l])}</p>${countdown(s)?`<p class="deadline-count">${countdown(s)}</p>`:''}<p class="count-note">${esc(countNote[l])}</p><p class="plan-link">${local('../start.html#plan',b('إزاي تخطط من الديدلاين','Plan backwards from the deadline')[l])}</p><div class="deadline-money"><p class="deadline-label">${b('الفلوس','Money')[l]}</p><p class="money-text">${rich(s.money[l])}</p></div></div></header>${fitCard(s,l)}${timelineBlock(s,l)}${prepareBlock(s,l)}${sections}${note(l)}<nav class="neighbors" aria-label="${b('الفرص المجاورة','Adjacent opportunities')[l]}">${neighbor(schools[i-1],b('الفرصة اللي قبلها','Previous opportunity')[l])}${neighbor(schools[i+1],b('الفرصة اللي بعدها','Next opportunity')[l])}</nav></article>`;
  });
}
// One decision line per section, at most two short lines under it, and any
// institution-by-institution figure as a two-column list.
const guideRow = (r,l) => `<dt>${r.slug?local(schoolHref('',r.slug),esc(r.name)):r.href?`<a class="url" dir="ltr" href="${esc(r.href)}">${esc(r.name)}</a>`:esc(r.name)}</dt><dd>${rich(r.value)}</dd>`;
save('guides.html','guides',sections.guides,'',desc.guides,l=>`${titleBlock(sections.guides[l],b('إزاي تزوّدوا فرصكم','How to improve your chances')[l],db.guideIntro[l])}<article class="guide readable">${db.guide.map(g=>`<section><h2>${esc(g.heading[l])}</h2><p class="guide-decision">${rich(g.decision[l])}</p>${g.detail[l].map(t=>`<p class="guide-detail">${rich(t)}</p>`).join('')}${g.rows?`<dl class="guide-rows">${g.rows[l].map(r=>guideRow(r,l)).join('')}</dl>`:''}</section>`).join('')}${note(l)}</article>`);
const undated = schools.filter(s=>!s.calendar.date);
const groups=new Map();
for (const s of schools.filter(s=>s.calendar.date).sort((x,y)=>x.calendar.date.localeCompare(y.calendar.date) || x.number-y.number)) {
  const key=s.calendar.date.slice(0,7); if(!groups.has(key)) groups.set(key,[]); groups.get(key).push(s);
}
save('calendar.html','calendar',sections.calendar,'',desc.calendar,l=>`${titleBlock(sections.calendar[l],b('جدول الديدلاينز في نظرة واحدة','Deadlines at a glance')[l])}${stateLegend(l)}<p class="index-note">${b('العدّ التنازلي بيتحسب على جهازكم من تاريخ الديدلاين. ولو ساعة الإغلاق ومنطقتها الزمنية مش منشورين، بيمشي بأيام التقويم. اتأكدوا من الساعة على موقع الجهة.','The countdown is worked out on your device from the deadline date. Where the cutoff time and time zone aren’t published, it counts calendar days. Check the cutoff time on the institution’s site.')[l]}</p>${[...groups].map(([k,rows])=>{
  const [y,m]=k.split('-');
  return `<section class="month" aria-labelledby="month-${l}-${k}"><h2 id="month-${l}-${k}">${months[l][Number(m)-1]} ${y}</h2><ul class="dates">${rows.map(s=>`<li><div class="day"><time datetime="${s.calendar.date}">${Number(s.calendar.date.slice(-2))}</time></div><div class="date-detail"><h3>${local(schoolHref('',s.slug),`<bdi>${esc(s.calendar.name[l])}</bdi>`)}${s.status==='ineligible'?statusBadge(s.status,badgeLabel(s,l),status.closed[l],s):''}</h3><p>${rich(s.calendar.text[l])}</p></div><div class="date-state">${s.status==='ineligible'?'':statusBadge(s.status,badgeLabel(s,l),status.closed[l],s)}${countdown(s)}</div></li>`).join('')}</ul></section>`;
}).join('')}${undated.length?`<section class="month" aria-labelledby="month-${l}-none"><h2 id="month-${l}-none">${b('بدون موعد منشور','No published date')[l]}</h2><ul class="dates">${undated.map(s=>`<li><div class="day"><span aria-hidden="true">—</span></div><div class="date-detail"><h3>${local(schoolHref('',s.slug),`<bdi>${esc(s.calendar.name[l])}</bdi>`)}</h3><p>${rich(s.calendar.text[l])}</p></div><div class="date-state">${statusBadge(s.status,badgeLabel(s,l),status.closed[l],s)}</div></li>`).join('')}</ul></section>`:''}${note(l)}`);
// Every sentence the eligibility decisions rest on, quoted, on one page she can check
// from her phone. Linked from the about page, not from the menu.
const sourcesPage = l => {
  const rows = schools.map(s => {
    const q = sources[s.slug] || {};
    // Each quoted sentence is its own line and its own direction, so a Latin quote
    // inside an Arabic page never gets its quote marks thrown to the wrong end.
    const quoteLines = text => {
      if (!text) return esc(b('مش منشورة','Not published')[l]);
      const parts = [...text.matchAll(/«([^»]*)»/g)].map(m => m[1]);
      if (!parts.length) return esc(text);
      const rest = text.replace(/«[^»]*»/g, ' ').replace(/[\sو]+/g, ' ').trim();
      const lines = parts.map(q => /[A-Za-z]/.test(q)
        ? `<span class="quote" dir="ltr" lang="en">«${esc(q)}»</span>`
        : `<span class="quote">«${esc(q)}»</span>`).join('');
      return lines + (rest ? `<span class="quote-note">${esc(rest)}</span>` : '');
    };
    const row = (label, text, extra='') => `<div><dt>${esc(label)}</dt><dd>${quoteLines(text)}${extra}</dd></div>`;
    const older = q.deadlineFrom ? `<span class="quote-note older">${esc(b(`الديدلاين على الموقع لسه من مراجعة ${q.deadlineFrom.split('-')[2] === '25' ? '25 ديسمبر' : q.deadlineFrom} 2026، مش من قراءة النهارده.`,`The deadline on the site still comes from the 25 December 2026 review, not from today’s read.`)[l])}</span>` : '';
    const changed = q.changed && q.changed[l] ? `<p class="src-changed">${esc(b('اللي اتغير: ','Changed: ')[l])}${esc(q.changed[l])}</p>` : '';
    return `<article class="src"><h2><a href="${esc(s.url)}" rel="noopener"><bdi>${esc(s.name[l])}</bdi></a></h2><p class="src-url"><a href="${esc(s.url)}" rel="noopener">${esc(s.url)}</a></p><dl>${row(b('السن','Age')[l],q.age)}${row(b('الصفوف','Grades')[l],q.grades)}${row(b('الديدلاين','Deadline')[l],q.deadline,older)}</dl>${changed}</article>`;
  }).join('');
  return `${titleBlock(b('المصادر','Sources')[l],b('كل جملة ومنين جت','Every sentence and where it came from')[l],b('دي الجمل اللي اتاخدت منها قرارات الأهلية على الموقع، مقتبسة زي ما هي من صفحة الجهة نفسها. آخر مراجعة كاملة: 27 ديسمبر 2026. تسع فرص ديدلاينها لسه من مراجعة 25 ديسمبر، ومعلّمة تحت. لو حاجة على الموقع مش مدعومة بجملة هنا، يبقى مش المفروض تبقى على الموقع.','These are the sentences the eligibility decisions on the site rest on, quoted as written on the organisation\u2019s own page. Last full review: 27 December 2026. Nine opportunities still carry a deadline from the 25 December review, and are marked below. If something on the site is not backed by a sentence here, it should not be on the site.')[l])}<div class="sources">${rows}</div>`;
};
save('sources.html','sources',b('المصادر','Sources'),'',b('الجمل الرسمية اللي قرارات الأهلية على الموقع مبنية عليها، لكل فرصة.','The official sentences the site\u2019s eligibility decisions rest on, for every opportunity.'),sourcesPage);
save('about.html','about',sections.about,'',desc.about,l=>`${titleBlock(sections.about[l],b('المقدمة','Introduction')[l])}<article class="readable about">${db.aboutOpening?`<p class="about-byline">${esc(db.aboutOpening[l].split('\n\n')[0])}</p>${db.aboutVoice?`<p class="about-voice">${esc(db.aboutVoice[l])}</p>`:''}${prose(db.aboutOpening[l].split('\n\n').slice(1).join('\n\n'))}`:''}${prose(db.intro[l].split('\n\n').slice(1).join('\n\n'))}<h2>${b('ملاحظة على المصادر','A note on sources')[l]}</h2>${prose(db.sourceNote[l])}${note(l)}<p class="sources-link">${b('كل جملة اتاخدت منها قرارات الأهلية، زي ما هي من صفحة الجهة، موجودة في ','Every sentence the eligibility decisions rest on, quoted from the organisation\u2019s own page, is on ')[l]}${local('sources.html',b('صفحة المصادر','the sources page')[l])}.</p>${correction(l)}</article>`);

// Same shape as the guide page: a decision line, at most two short lines, and a
// two-column list wherever the section compares schools.
const stepBody = (step,l) => `<div class="readable">${step.decision?`<p class="guide-decision">${rich(step.decision[l])}</p>`:''}${step.detail[l].map(t=>`<p class="guide-detail">${rich(t)}</p>`).join('')}${step.rows?`<dl class="guide-rows">${step.rows[l].map(r=>guideRow(r,l)).join('')}</dl>`:''}${step.list?`<p class="step-list-label">${esc(step.listLabel[l])}</p><ul class="step-list">${step.list[l].map(t=>`<li>${rich(t)}</li>`).join('')}</ul>`:''}</div>`;
save('start.html','start',sections.start,'',desc.start,l=>`${titleBlock(db.startHere.kicker[l],db.startHere.title[l],db.startHere.intro[l])}${start(l)}<ol class="steps">${db.startHere.sections.map((step,i)=>`<li class="step${i===0?' is-first':''}" id="step-${step.id}-${l}"><h2><span class="step-no" aria-hidden="true">${i+1}</span>${esc(step.heading[l])}</h2>${stepBody(step,l)}${step.templates?`<div class="templates">${step.templates.map((t,j)=>`<figure class="template"><figcaption>${esc(t.when[l])}</figcaption><pre dir="ltr" lang="en">${esc(t.body)}</pre><button type="button" class="button secondary copy" data-copy data-label="${esc(b('انسخوا الرسالة','Copy message')[l])}" data-copied="${esc(b('اتنسخت','Copied')[l])}">${b('انسخوا الرسالة','Copy message')[l]}</button></figure>`).join('')}</div>`:''}</li>`).join('')}</ol>${note(l)}`);

// Sitemap and robots. Both use absolute URLs; nothing is blocked.
const built = new Date().toISOString().slice(0,10);
const pages = [['index.html','1.0','weekly'],['start.html','0.9','monthly'],['opportunities.html','0.9','weekly'],['calendar.html','0.9','weekly'],['guides.html','0.7','monthly'],['about.html','0.5','monthly'],...schools.map(s=>[`institutions/${s.slug}.html`,'0.6','monthly'])];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(([file,priority,changefreq])=>`  <url><loc>${SITE}${file}</loc><lastmod>${built}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(root,'sitemap.xml'),sitemap);
const manifest = {
  name: `${NAME.ar} — ${DESCRIPTOR.ar}`,
  short_name: NAME.ar,
  description: DESCRIPTOR.ar,
  lang: 'ar',
  dir: 'rtl',
  start_url: './',
  scope: './',
  display: 'standalone',
  background_color: '#ffffff',
  theme_color: '#104536',
  icons: [
    {src:'favicon-16.png',sizes:'16x16',type:'image/png'},
    {src:'favicon-32.png',sizes:'32x32',type:'image/png'},
    {src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
    {src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
    {src:'apple-touch-icon.png',sizes:'180x180',type:'image/png',purpose:'any'}
  ]
};
fs.writeFileSync(path.join(root,'manifest.webmanifest'), JSON.stringify(manifest,null,2)+'\n');
fs.writeFileSync(path.join(root,'robots.txt'),`User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);
fs.writeFileSync(path.join(root,'.nojekyll'),'');
const unmapped=[...new Set(schools.flatMap(s=>s.fields.map(f=>f.label.en)).filter(x=>!detailTop.has(x)&&!detailGroups.some(g=>g.labels.includes(x))))];
if(unmapped.length) console.log(`Note: ${unmapped.length} field label(s) have no group and go under Notes: ${unmapped.join(', ')}`);
console.log(`Generated ${schools.length} institution pages, 5 main pages, sitemap.xml (${pages.length} URLs) and robots.txt.`);
