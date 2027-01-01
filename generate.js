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
const sections = {index:b('الرئيسية','Home'),start:b('ابدأ من هنا','Start here'),opportunities:b('الفرص','Opportunities'),guides:b('دليل التقديم','Application guide'),calendar:b('الديدلاينز','Deadlines'),help:b('شكاوى وحلول','Problems and fixes'),about:b('عن الموقع','About')};
const status = {open:b('مفتوح','Open'),upcoming:b('بيفتح','Opens soon'),tba:b('الدورة الجديدة مش معلنة','New cycle not announced'),ineligible:b('بشرط','Conditional'),closed:b('مقفول','Closed')};
const costs = {free:b('مجاني','Free'),fees:b('فيه رسوم','Fees'), 'paid-test':b('محتاج امتحان مدفوع','Needs a paid test')};
const types = {school:b('منحة ثانوي','High school'),summer:b('برنامج صيفي','Summer programme'),program:b('برنامج','Programme'),competition:b('مسابقة','Competition'),course:b('كورس مجاني','Free course')};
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
const awards = {full:{ar:'كاملة',en:'Full'},partial:{ar:'جزئية',en:'Partial'},fullpartial:{ar:'كاملة أو جزئية',en:'Full or partial'},prize:{ar:'جوايز',en:'Prizes'},free:{ar:'مجاني',en:'Free'},unpublished:{ar:'مش منشورة',en:'Not published'}};
const awardLabel = (s,l) => (awards[s.award]||awards.unpublished)[l];
const awardHeading = (s,l) => s.type === 'competition' ? b('الجوايز','Prizes')[l] : (s.type === 'course' || s.award === 'free') ? b('التكلفة','Cost')[l] : b('المنحة','Award')[l];
const countdown = s => (s.calendar.date && s.status === 'open') ? `<span class="count" data-countdown data-date="${esc(s.calendar.date)}"${s.calendar.endsAt?` data-ends="${esc(s.calendar.endsAt)}"`:''}></span>` : '';
// The three states as a single strip: a badge and a short gloss each, one row that
// wraps on a phone, instead of a paragraph explaining the same three words.
const stateLegend = l => `<ul class="state-legend">${[['open',b('الدورة شغالة والديدلاين لسه جاي','the cycle is running and the deadline is ahead')],['upcoming',b('ميعاد الفتح معلن على صفحتهم','their page gives the opening date')],['tba',b('لسه معلنتش دورة جديدة، والأرقام من آخر دورة منشورة','no new cycle announced yet; the numbers are from the last published one')],['closed',b('الديدلاين عدّى','the deadline has passed')],['ineligible',b('شرط مش أي حد بيحققه','a published condition not everyone meets')]].map(([k,gloss])=>`<li><span class="badge ${k}">${esc(status[k][l])}</span><span class="legend-gloss">${esc(gloss[l])}</span></li>`).join('')}</ul>`;
const titleBlock = (eyebrow,name,copy='') => `<header class="page-title"><div class="kicker">${esc(eyebrow)}</div><h1>${esc(name)}</h1>${copy?`<p class="lead">${esc(copy)}</p>`:''}</header>`;
const note = l => `<aside class="research-note"><strong>${esc(b('تاريخ البحث','Research date')[l])}: <time datetime="${db.researchDate}">${dateLabel(db.researchDate,l)}</time></strong><p>${esc(dateNote[l])}</p></aside>`;
function render(id,title,base,desc,content,relPath) {
  const current=id==='institution'?'opportunities':id;
  const pageTitle = id==='index' ? `${NAME.ar} | ${DESCRIPTOR.ar}` : `${title.ar} | ${NAME.ar}`;
  const viewTitle = l => id==='index' ? `${NAME[l]} | ${DESCRIPTOR[l]}` : `${title[l]} | ${NAME[l]}`;
  // The homepage is one page reachable at both / and /index.html; the canonical is the root.
  const absolute= id==='index' ? SITE : `${SITE}${relPath}`;
  const views=['ar','en'].map(l=>{
    const nav=Object.entries(sections).map(([k,v])=>`<li><a data-local href="${route(base,k)}"${k===current?' aria-current="page"':''}>${esc(v[l])}</a></li>`).join('');
    return `<div class="lang-view" data-language="${l}" lang="${l}" dir="${l==='ar'?'rtl':'ltr'}" data-title="${esc(viewTitle(l))}">
<a class="skip" href="#main-${l}">${b('الانتقال للمحتوى','Skip to content')[l]}</a>
<header class="masthead"><div class="shell masthead-inner"><div class="brand-line">${local(route(base,'index'),`<span class="brand-mark">${MARK_SVG.replaceAll('b-knob','b-knob-'+l)}</span><span class="brand-text"><span class="brand-name">${esc(NAME[l])}</span><span class="brand-descriptor">${esc(DESCRIPTOR[l])}</span></span>`,'brand')}</div><div class="menu" data-menu><button type="button" class="menu-toggle" data-menu-toggle aria-expanded="false" aria-controls="menu-${l}" aria-label="${b('قائمة','Menu')[l]}"><span class="menu-bars" aria-hidden="true"></span><span class="menu-label">${b('قائمة','Menu')[l]}</span></button><nav class="menu-panel" id="menu-${l}" aria-label="${b('القائمة الرئيسية','Main menu')[l]}" hidden><ul>${nav}</ul></nav></div></div></header>
<main id="main-${l}" class="shell" tabindex="-1">${content(l)}</main>
<footer class="footer"><div class="shell footer-inner"><p>${esc(db.credits[l])}</p><p>${local(route(base,'about'),esc(`${b('تاريخ البحث','Research date')[l]}: ${dateLabel(db.researchDate,l)}`))}</p></div></footer>
</div>`;
  }).join('\n');
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${id==='404'?'<meta name="robots" content="noindex">':''}<meta name="color-scheme" content="light"><title>${esc(pageTitle)}</title><meta name="description" content="${esc(pageDesc(desc,'ar'))}"><link rel="canonical" href="${esc(absolute)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(NAME.ar)}"><meta property="og:locale" content="ar_EG"><meta property="og:locale:alternate" content="en_US"><meta property="og:title" content="${esc(pageTitle)}"><meta property="og:description" content="${esc(pageDesc(desc,'ar'))}"><meta property="og:url" content="${esc(absolute)}"><meta property="og:image" content="${esc(OG_IMAGE)}"><meta property="og:image:type" content="image/png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(ogAlt.ar)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(pageTitle)}"><meta name="twitter:description" content="${esc(pageDesc(desc,'ar'))}"><meta name="twitter:image" content="${esc(OG_IMAGE)}"><meta name="twitter:image:alt" content="${esc(ogAlt.ar)}">
<link rel="icon" href="${base}favicon-32.png" sizes="32x32" type="image/png"><link rel="icon" href="${base}favicon-16.png" sizes="16x16" type="image/png"><link rel="apple-touch-icon" href="${base}apple-touch-icon.png"><link rel="manifest" href="${base}manifest.webmanifest"><meta name="theme-color" content="#104536">${id==='index'?'<meta name="google-site-verification" content="BMhIXV9IN1aznTiRmkXvr0uKc3IraK3ID1RyxE3EQOg" />':''}<link rel="stylesheet" href="${base}style.css?v=${CSS_V}"><script src="${base}site.js?v=${JS_V}"></script></head>
<body data-page="${id}"><button type="button" class="language" id="language" hidden lang="en" dir="ltr">English</button>${views}<script defer src="/_vercel/insights/script.js"></script></body></html>\n`;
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
// The nearest deadline that is actually still ahead, instead of a count of entries.
function nextDeadlineEntry() {
  const now = new Date();
  const ahead = schools
    .filter(s => s.calendar && s.calendar.date && s.status !== 'closed')
    .map(s => ({s, at: new Date(s.calendar.endsAt || `${s.calendar.date}T23:59:00`)}))
    .filter(x => x.at > now)
    .sort((a, b) => a.at - b.at);
  return ahead.length ? ahead[0].s : null;
}
function nextDeadline(l) {
  const s = nextDeadlineEntry();
  if (!s) return '';
  return `<section class="next-deadline" data-next-deadline aria-label="${esc(b('أقرب ديدلاين','Next deadline')[l])}"><p class="nd-kicker">${b('أقرب ديدلاين','Next deadline')[l]}</p><p class="nd-name">${local(schoolHref('', s.slug), esc(s.calendar.name[l]))}</p><p class="nd-date">${esc(s.calendar.text[l])}</p><p class="nd-count">${countdown(s)}</p></section>`;
}
const desc = {
  index:b('دليل للطلبة المصريين اللي بيدوّروا على منح ومدارس وبرامج برّة مصر: كل فرصة بميعادها ومستنداتها ولينكها الرسمي، وحلول للمشاكل اللي بتوقفك في التقديم.','A guide for Egyptian students looking for scholarships, schools and programmes outside Egypt: every opportunity with its deadline, documents and official link, plus fixes for what stops you applying.'),
  opportunities:b('مدارس ومنح وبرامج صيفية ومسابقات وكورسات أونلاين برّة مصر، كل واحدة بالسن والصف والديدلاين والفلوس والمستندات، ولينك التقديم الرسمي.','Schools, scholarships, summer programmes, competitions and free online courses outside Egypt, each with its age, grade, deadline, cost and documents, and the official application link.'),
  guides:b('سبع خطوات عملية ترفع بيها فرصك في القبول: درجة الإنجليزي، العلاقة بالمدرسين، بروفايل واحد لأكتر من مدرسة، وديدلاين المساعدات.','Seven practical steps that improve your chances of admission: your English score, your relationship with your teachers, one profile for several schools, and the aid deadline.'),
  calendar:b('كل ديدلاينات الموقع في جدول واحد مرتب بالتاريخ، ومعاها حالة كل فرصة: مفتوحة، قفلت، أو بشرط مش أي حد بيحققه.','Every deadline on the site in one table ordered by date, with each opportunity’s status: open, closed, or a condition not everyone meets.'),
  about:b('مين عمل برّة، ومنين كل رقم ومعلومة على الموقع، وإزاي تبعت تصحيح لو لقيت حاجة غلط.','Who made Barra, where every figure and fact on the site comes from, and how to send a correction.'),
  start:b('مسار مرتب من أول ما تجمع أوراقك لحد ما تبعت التقديم: اللي تجمعه، اللي تطلبه، اللي تمتحنه، واللي تبعته، وإزاي تقرا الديدلاين.','An ordered path from gathering your papers to sending the application: what to collect, what to ask for, what to sit for, what to send, and how to read a deadline.'),
  help:b('مشاكل حصلت فعلًا لناس بتقدّم، وكل واحدة بحلها ومين المسؤول عنها، وإزاي تبعت مشكلتك لو حصل معاك نفس الموقف.','Real problems people hit while applying, each with its fix and who is responsible, and how to send yours if it happened to you.')
};
// One complete opportunity card straight under the numbers, so a first-time reader
// meets a real entry before the filters. Same card component as the list page.
save('index.html','index',db.title,'',desc.index,l=>{
  // The nearest deadline keeps its own block, so it is left out of the three cards
  // under it: a first-time reader should never meet the same opportunity twice.
  const nearest = nextDeadlineEntry();
  const soon = schools.filter(s=>s.status==='open'&&s.calendar.date).sort((a,b)=>a.calendar.date.localeCompare(b.calendar.date)||a.number-b.number).filter(s=>!nearest||s.slug!==nearest.slug).slice(0,3);
  const mini = s => `<article class="mini-card"><p class="mini-name">${local(schoolHref('',s.slug),`<bdi>${esc(s.name[l])}</bdi>`)}</p><p class="mini-country">${rich(field(s,'Country')[l])}</p><p class="mini-deadline">${esc(dateLabel(s.calendar.date,l))}</p>${countdown(s)?`<p class="mini-count">${countdown(s)}</p>`:''}</article>`;
  const prob = (db.problems||[])[0];
  const homeSearch = l => `<form class="home-search" data-search-form role="search" action="opportunities.html" method="get"><label class="home-search-label" for="home-q-${l}">${b('دوّر على فرصة','Find an opportunity')[l]}</label><div class="home-search-row"><input type="search" name="q" id="home-q-${l}" class="home-search-input" placeholder="${esc(b('اسم المدرسة أو البرنامج','A school or programme name')[l])}" autocomplete="off"><button type="submit" class="button cta">${b('ابحث','Search')[l]}</button></div></form>`;
  return `<section class="hero"><div class="hero-copy"><h1 class="hero-line">${esc(b('كل فرصة مفتوحة لمصريين، بميعادها ومستنداتها، وحل المشاكل اللي بتوقفك — في مكان واحد.','Every opportunity open to Egyptians, with its deadline and its documents, and the fix for whatever is stopping you, in one place.')[l])}</h1></div><div class="actions hero-actions two">${local('opportunities.html',b('شوف الفرص','See the opportunities')[l],'button cta')}${local('calendar.html',b('شوف الديدلاينز','See the deadlines')[l],'button secondary')}<p class="hero-count">${schools.length} ${b('فرصة','opportunities')[l]}</p></div></section>${homeSearch(l)}<div class="front">${nextDeadline(l)}</div><section class="mini-block"><h2 class="section-head">${b('فرص مفتوحة كمان','More open opportunities')[l]}</h2><div class="mini-grid">${soon.map(mini).join('')}</div><p class="mini-all">${local('opportunities.html',b('كل الفرص','All opportunities')[l])}</p></section>${prob?`<section class="problem-teaser"><h2 class="section-head">${b('شكاوى وحلول','Problems and fixes')[l]}</h2><p class="teaser-story">${esc(prob.teaser[l])}</p>${local('help.html',b('اقرا الباقي','Read the rest')[l],'inside-link')}</section>`:''}`;
});
function pick(k,label,items,l) {
  return `<label>${esc(label[l])}<select name="${k}"><option value="">${b('الكل','All')[l]}</option>${Object.entries(items).map(([key,v])=>`<option value="${key}">${esc(v[l])}</option>`).join('')}</select></label>`;
}
function field(s,label) {const f=s.fields.find(f=>f.label.en===label);return f?f.text:b('','');}
// The condition each institution publishes, in its own words, stated plainly on every
// card. No verdict about who is reading: the reader matches it against themselves.
const COND = {
  'camp-rising-sun': {age:{ar:'من مواليد 26 أغسطس 2010 لحد 26 يونيو 2012',en:'Born between 26 August 2010 and 26 June 2012'}},
  'afs-global-stem': {age:{ar:'من مواليد 1 سبتمبر 2009 لحد 1 أبريل 2012',en:'Born between 1 September 2009 and 1 April 2012'}},
  'groton': {grade:{ar:'الدخول على الصفوف من 8 لحد 11 (تانية إعدادي لحد تانية ثانوي)',en:'Entry to grades 8 to 11 (Prep 2 to Secondary 2)'}},
  'deerfield': {grade:{ar:'الدخول على الصفوف من 9 لحد 12 (تالتة إعدادي لحد تالتة ثانوي)',en:'Entry to grades 9 to 12 (Prep 3 to Secondary 3)'}},
  'milton': {grade:{ar:'الدخول على الصفوف من 9 لحد 11 (تالتة إعدادي لحد تانية ثانوي)',en:'Entry to grades 9 to 11 (Prep 3 to Secondary 2)'}},
  'loomis-chaffee': {grade:{ar:'الدخول على الصفوف من 9 لحد 12 (تالتة إعدادي لحد تالتة ثانوي)',en:'Entry to grades 9 to 12 (Prep 3 to Secondary 3)'}},
  'st-andrews': {grade:{ar:'الدخول على الصفوف من 9 لحد 11 (تالتة إعدادي لحد تانية ثانوي)',en:'Entry to grades 9 to 11 (Prep 3 to Secondary 2)'}},
  'blair': {grade:{ar:'متقدمين للصف 9 أو الصف 10 (تالتة إعدادي أو أولى ثانوي)، ومفيش نطاق مكتوب',en:'Applicants to Grade 9 or Grade 10 (Prep 3 or Secondary 1); no range published'}},
  'masters': {grade:{ar:'الدخول على الصفوف من 9 لحد 11 (تالتة إعدادي لحد تانية ثانوي)',en:'Entry to grades 9 to 11 (Prep 3 to Secondary 2)'}},
  'thacher': {grade:{ar:'الدخول على الصفوف من 9 لحد 11 (تالتة إعدادي لحد تانية ثانوي)',en:'Entry to grades 9 to 11 (Prep 3 to Secondary 2)'}},
  'westminster': {grade:{ar:'الدخول على الصفوف من 9 لحد 12 (تالتة إعدادي لحد تالتة ثانوي)',en:'Entry to grades 9 to 12 (Prep 3 to Secondary 3)'}},
  'storm-king': {grade:{ar:'الدخول على الصفوف من 8 لحد 12 (تانية إعدادي لحد تالتة ثانوي)',en:'Entry to grades 8 to 12 (Prep 2 to Secondary 3)'}},
  'exeter': {grade:{ar:'الدخول على الصفوف من 9 لحد 12 (تالتة إعدادي لحد تالتة ثانوي)',en:'Entry to grades 9 to 12 (Prep 3 to Secondary 3)'}},
  'choate': {grade:{ar:'الدخول على الصفوف من 9 لحد 11 (تالتة إعدادي لحد تانية ثانوي)',en:'Entry to grades 9 to 11 (Prep 3 to Secondary 2)'}},
  'hotchkiss': {grade:{ar:'الدخول على الصفوف من 9 لحد 12 (تالتة إعدادي لحد تالتة ثانوي)',en:'Entry to grades 9 to 12 (Prep 3 to Secondary 3)'}},
  'lawrenceville': {grade:{ar:'الدخول على الصفوف من 9 لحد 11 (تالتة إعدادي لحد تانية ثانوي)',en:'Entry to grades 9 to 11 (Prep 3 to Secondary 2)'}},
  'african-leadership-academy': {age:{ar:'من مواليد 1 سبتمبر 2007 أو بعده',en:'Born on or after 1 September 2007'},grade:{ar:'مفيش شرط صف، السن هو العامل الوحيد',en:'No grade condition; age is the only factor'}},
  'kingswood': {grade:{ar:'الدخول على الصف 8 أو الصف 10 (تانية إعدادي أو أولى ثانوي)',en:'Entry to Grade 8 or Grade 10 (Prep 2 or Secondary 1)'}},
  'uwc-egypt': {age:{ar:'من مواليد 1 يناير 2009 لحد 31 ديسمبر 2011',en:'Born between 1 January 2009 and 31 December 2011'},grade:{ar:'بعد إتمام تالتة إعدادي',en:'After completing Prep 3 (Grade 9)'}},
  'think-global-school': {age:{ar:'18 سنة أو أقل طول فترة الدراسة، ومش مؤهل لو هيتم الـ19 قبل التخرج',en:'18 or younger while attending; not eligible if you turn 19 before graduation'},grade:{ar:'بعد إتمام أولى ثانوي، والدخول على تانية ثانوي',en:'After completing Secondary 1 (Grade 10); entry is Secondary 2 (Grade 11)'}},
  'madeira': {grade:{ar:'الدخول على الصفوف من 9 لحد 11 (تالتة إعدادي لحد تانية ثانوي)، ومفيش قبول للصف 12',en:'Entry to grades 9 to 11 (Prep 3 to Secondary 2); no Grade 12 admission'}},
  'cate': {grade:{ar:'الدخول على الصفوف من 9 لحد 11 (تالتة إعدادي لحد تانية ثانوي)',en:'Entry to grades 9 to 11 (Prep 3 to Secondary 2)'}},
  'flex-global': {age:{ar:'من مواليد 15 أغسطس 2010 لحد 15 أغسطس 2012',en:'Born between 15 August 2010 and 15 August 2012'},grade:{ar:'للطلبة في الصفوف 9 أو 10 أو 11 (تالتة إعدادي أو أولى ثانوي أو تانية ثانوي)',en:'For students in grades 9, 10 or 11 (Prep 3 to Secondary 2)'}},
  'yes-egypt': {age:{ar:'من مواليد 1 يناير 2009 لحد 1 يناير 2012',en:'Born between 1 January 2009 and 1 January 2012'},grade:{ar:'للطلبة في ثانوي وقت التقديم (الصفوف 10 أو 11 أو 12)',en:'For students in secondary school when applying (grades 10 to 12)'}},
  'techgirls': {age:{ar:'دورة 2026: من مواليد 12 يوليو 2008 لحد 11 يوليو 2011',en:'2026 cycle: born between 12 July 2008 and 11 July 2011'}},
  'blue-planet-awareness': {age:{ar:'من 11 لـ18 سنة، وقسم Junior من 11 لـ14 وقسم Senior من 15 لـ18',en:'Ages 11 to 18: Junior division 11 to 14, Senior 15 to 18'}},
  'breakthrough-junior': {age:{ar:'من 13 لـ18 سنة: 13 سنة على الأقل يوم 11 مايو، ومش 19 يوم 1 أكتوبر',en:'Ages 13 to 18: at least 13 by 11 May and not yet 19 by 1 October'}},
  'afs-stem-accelerators': {age:{ar:'بنات من 15 لـ17.5 سنة وقت بداية البرنامج',en:'Girls aged 15 to 17.5 when the programme starts'}},
  'experiment-digital': {age:{ar:'من 14 لـ19 سنة',en:'Ages 14 to 19'}},
  'yyas': {age:{ar:'من 14 لـ18 سنة يوم 15 يوليو 2027',en:'Aged 14 to 18 on 15 July 2027'},grade:{ar:'للطلبة في الصف 10 أو 11 (أولى أو تانية ثانوي)، ومش آخر سنة ثانوي',en:'For students in grade 10 or 11, and not in the final year'}},
  'blue-ocean': {age:{ar:'من 14 لـ18 سنة للتعليم المنزلي',en:'Ages 14 to 18 for home-schooled students'},grade:{ar:'طالب ثانوي وقت التسجيل، يعني من أولى ثانوي',en:'A high-school student when registering, so from grade 10'}},
  'aiglon': {age:{ar:'15 سنة على الأقل في 1 سبتمبر للدخول على Year 11، ومن 16 لـ18 سنة للدخول على Year 12',en:'At least 15 by 1 September for Year 11; 16 to 18 for Year 12'},grade:{ar:'الدخول على Year 11 (الصف 10) أو Year 12 (الصف 11)',en:'Entry to Year 11 (US Grade 10) or Year 12 (US Grade 11)'}}
};
const condBlock = (s,l) => {
  const c = COND[s.slug] || {};
  const el = s.eligibility || {};
  if (!c.age && !c.grade) {
    if (el.birthFrom || el.birthTo) c.age = {ar:`من مواليد ${el.birthFrom?dateLabel(el.birthFrom,'ar'):'…'} لحد ${el.birthTo?dateLabel(el.birthTo,'ar'):'…'}`, en:`Born between ${el.birthFrom||'…'} and ${el.birthTo||'…'}`};
    else if (el.ageMin || el.ageMax) c.age = {ar:`من ${el.ageMin||'…'} لـ${el.ageMax||'…'} سنة`, en:`Ages ${el.ageMin||'…'} to ${el.ageMax||'…'}`};
    if (el.minCompletedGrade) c.grade = {ar:`بعد إتمام ${(grades.find(x=>x.v===el.minCompletedGrade)||{}).ar||''}`, en:`After completing grade ${el.minCompletedGrade}`};
  }
  const rows = [];
  if (c.age) rows.push(`<p class="cond-row"><b>${b('السن','Age')[l]}</b><span>${esc(c.age[l])}</span></p>`);
  if (c.grade) rows.push(`<p class="cond-row"><b>${b('الصف','Grade')[l]}</b><span>${esc(c.grade[l])}</span></p>`);
  if (s.who) rows.push(`<p class="cond-row"><b>${b('مين يقدّم','Who can apply')[l]}</b><span>${esc(s.who[l])}</span></p>`);
  if (!rows.length) return `<div class="cond-now unknown"><p class="cond-row"><b>${b('مش مكتوب على صفحتهم','Not on their page')[l]}</b></p></div>`;
  return `<div class="cond-now">${rows.join('')}</div>`;
};
// Two rows of plain buttons: an age, a grade, or both. No box, no date field, no count.
const PICK_AGES = [13,14,15,16,17,18,19];
const searchRow = l => `<div class="search-row"><label class="search-label" for="q-${l}">${b('دوّر بالاسم','Search by name')[l]}</label><input type="search" id="q-${l}" class="search-input" data-search-input placeholder="${esc(b('اسم المدرسة أو البرنامج','A school or programme name')[l])}" autocomplete="off"></div>`;
// Shown where the list would start, so a name that matches nothing reads as an answer, not a blank page.
const searchEmpty = l => `<p class="search-empty" data-search-empty hidden>${b('مفيش فرصة بالاسم ده. جرّب كلمة تانية، أو شيل فلتر السن والصف.','No opportunity by that name. Try another word, or clear the age and grade filters.')[l]}</p>`;
// The name search stays out in the open; the age and grade pills sit behind one
// control, which carries the number of filters in use so the list is never
// quietly narrowed by something a reader cannot see.
const filterBlock = l => `${searchRow(l)}<details class="filter-drawer" data-filter-drawer><summary class="filter-summary"><span>${b('فلتر','Filter')[l]}</span><span class="filter-count" data-filter-count hidden></span></summary><div class="pickers" data-pickers><div class="picker-row"><span class="picker-label">${b('سنك','Your age')[l]}</span><div class="picker-pills">${PICK_AGES.map(a=>`<button type="button" class="pill" data-age="${a}" aria-pressed="false">${a}</button>`).join('')}</div></div><div class="picker-row"><span class="picker-label">${b('صفك','Your grade')[l]}</span><div class="picker-pills">${grades.map(g=>`<button type="button" class="pill" data-grade="${g.v}" aria-pressed="false">${esc(l==='ar'?g.ar:g.en.split(' (')[0])}</button>`).join('')}</div></div></div></details>`;
const oppSections = {
  schools:{ar:'مدارس ومنح',en:'Schools and scholarships'},
  summer:{ar:'برامج صيفية',en:'Summer programmes'},
  competitions:{ar:'مسابقات وجوايز',en:'Competitions and prizes'},
  online:{ar:'كورسات ومنح أونلاين',en:'Courses and online scholarships'}
};
const oppIntro = {summer:{ar:'التقديم عليها دلوقتي (ديسمبر–فبراير)، والبرنامج نفسه في الصيف.',en:'You apply now, December to February; the programme itself runs in the summer.'}};
const soonBlock = l => `<div class="soon-block"><h3>${b('قريبًا','Coming soon')[l]}</h3><p class="soon-intro">${b('دول مش فرص مفتوحة دلوقتي. بنتابعهم، ومش بنحطهم في القائمة لحد ما يتأكدوا.','Not open opportunities yet: we are watching them, and they stay off the list until they are confirmed.')[l]}</p><ul>${(db.soon||[]).map(x=>`<li><b>${esc(x.name)}</b><span class="soon-where">${esc(x.country[l])}</span><span class="soon-why">${esc(x.why[l])}</span><a dir="ltr" href="${esc(x.url)}" rel="noopener">${esc(x.url.replace(/^https?:\/\//,''))}</a></li>`).join('')}</ul></div>`;
function searchCard(s,l,extra) {
  const text=[s.name,...s.fields.map(f=>f.text),...s.fields.map(f=>f.label),...s.countries.map(k=>db.countries[k]),status[s.status],types[s.type]||types.program,...s.costs.map(k=>costs[k])].flatMap(x=>[x.ar,x.en]).map(strip).join(' ');
  const el = s.eligibility || {};
  const cond = [el.ageMin?` data-cond-age-min="${esc(el.ageMin)}"`:'', el.ageMax?` data-cond-age-max="${esc(el.ageMax)}"`:'', el.birthFrom?` data-cond-birth-from="${esc(el.birthFrom)}"`:'', el.birthTo?` data-cond-birth-to="${esc(el.birthTo)}"`:'', el.minCompletedGrade?` data-cond-min-grade="${el.minCompletedGrade}"`:'', el.entryGrades&&el.entryGrades.length?` data-cond-entry-grades="${el.entryGrades.join(' ')}"`:'', el.currentGrades&&el.currentGrades.length?` data-cond-current-grades="${el.currentGrades.join(' ')}"`:''].join('');
  return `<article class="school-card" data-school="${s.slug}" data-status="${s.status}" data-award="${esc(s.award||'unpublished')}" data-country="${s.countries.join(' ')}" data-cost="${s.costs.join(' ')}" data-type="${esc(s.type||'program')}" data-name="${esc([s.name.ar,s.name.en].join(' '))}" data-search="${esc(text)}"${cond}><div class="card-meta"><span class="ordinal">${String(s.number).padStart(2,'0')}</span><span class="stamp">${b('متراجع من المصدر','Checked at source')[l]}</span>${statusBadge(s.status,badgeLabel(s,l),status.closed[l],s)}</div><h2>${local(schoolHref('',s.slug),`<bdi>${esc(s.name[l])}</bdi>`)}</h2><p class="country">${rich(field(s,'Country')[l])}<span class="type-chip">${esc(typeLabel(s,l))}</span></p><p class="card-award ${esc(s.award||'unpublished')}"><span class="award-label">${awardHeading(s,l)}</span><b>${awardLabel(s,l)}</b>${s.awardNote?`<span class="award-note">${esc(s.awardNote[l])}</span>`:''}</p><div class="card-deadline"><span class="chip-label">${b('الديدلاين','Deadline')[l]}</span><p>${rich(field(s,'Deadline')[l])}</p>${countdown(s)?`<p class="card-count">${countdown(s)}</p>`:''}</div>${condBlock(s,l)}<div class="card-cost"><span class="chip-label">${b('الفلوس في سطر','Cost at a glance')[l]}</span><p>${rich(field(s,'Cost at a glance')[l])}</p></div><details class="card-more"><summary>${b('المستندات والمصدر','Documents and source')[l]}</summary>${s.coverage?`<p class="card-covers"><span class="chip-label">${b('بتغطي','Covers')[l]}</span>${esc(s.coverage[l])}</p>`:''}${s.docs?`<div class="card-docs"><span class="chip-label">${b('المستندات المطلوبة','What you submit')[l]}</span><p>${esc(s.docs[l])}</p></div>`:''}${extra&&extra.cond&&s.eligibility&&s.eligibility.note?`<p class="card-cond"><span class="chip-label">${b('السن والصف','Age and grade')[l]}</span>${esc(s.eligibility.note[l])}</p>`:''}<p class="card-source"><span class="chip-label">${b('المصدر الرسمي','Official source')[l]}</span><a dir="ltr" href="${esc(s.url)}">${esc(s.url.replace(/^https?:\/\//,''))}</a></p></details></article>`;
}
save('opportunities.html','opportunities',sections.opportunities,'',desc.opportunities,l=>`${titleBlock(b('الفرص','Opportunities')[l],b('كل الفرص في أربع أقسام','Every opportunity, in four sections')[l],b('كل فرصة وتحتها السن والصف اللي بيطلبوهم، زي ما هما مكتوبين على صفحة الجهة. والمساعدات على حسب الحاجة مش منحة كاملة لكل واحد، وشوف تحت كل فرصة بتغطي إيه.','Under every opportunity: the age and grade its own page asks for, in its own words. Need-based aid is not a full award for every applicant; each entry says what its award covers.')[l])}${filterBlock(l)}${searchEmpty(l)}${Object.keys(oppSections).map(k=>{const list=schools.filter(s=>s.section===k);if(!list.length)return '';return `<section class="opp-section" data-section-block aria-label="${esc(oppSections[k][l])}"><h2 class="section-head">${esc(oppSections[k][l])}</h2>${oppIntro[k]?`<p class="section-intro">${esc(oppIntro[k][l])}</p>`:''}<div class="school-grid">${list.map(s=>searchCard(s,l)).join('')}</div>${k==='summer'&&db.soon?soonBlock(l):''}</section>`}).join('')}`);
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
const factCovered = new Set(['Country','Deadline','Application link','Fees','Tests','Application system','Recommendation','Recommendations','Interview','Eligibility','Financial aid']);
const leftoverSection = (s,l) => { const rest = s.fields.filter(f => !factCovered.has(f.label.en)); return rest.length ? `<section class="detail-section"><h2>${b('ملاحظات','Notes')[l]}</h2><dl class="detail-fields">${rest.map(f=>`<div><dt>${esc(f.label[l])}</dt><dd>${rich(f.text[l])}</dd></div>`).join('')}</dl></section>` : ''; };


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
  return `<section class="fit-card"><h2>${b('ينفعلك؟','Does it fit you?')[l]}</h2><dl class="fit-rows">${row(b('يناسب مين','Who it suits')[l],f.suits[l])}${row(b('الاختيار بيعتمد على إيه','What the selection weighs')[l],f.weighs[l],f.weighsSource)}${row(b('خطوة النهارده','One step today')[l],f.step[l])}</dl></section>`;
};
// Closed entries: what a reader can do now, and when it opens again. A reopening
// is only stated where the institution publishes one; otherwise the line says so.
const prepareTitle = b('جهّز من دلوقتي','Prepare from now');
const prepareReopen = b('هيفتح تاني','Opens again');
const prepareNow = b('في الوقت ده','In the meantime');
const prepareNote = b('الشروط اللي فوق من الدورة اللي قفلت، والجهة بتعلن شروط الدورة الجاية على صفحتها.','The conditions above are from the cycle that closed, and the institution announces the next cycle’s conditions on its own page.');
const prepareAuto = {
  reopen: b('مش معلن. المواعيد بتتعلن على صفحة الجهة.','Not announced. Dates are announced on the institution’s page.'),
  now: b('اقرا الشروط المنشورة فوق، وشوف المطلوب في التقديم، وابدأ من الخطة.','Read the published conditions above, look at what the application asks for, and start from the plan.')
};
// Entries with their own copy show it always. The rest carry the generic block,
// which stays hidden until that entry's own deadline closes the page.
const prepareBlock = (s,l) => {
  const own = s.prepare;
  if (!own && s.status !== 'open') return '';
  const copy = own || prepareAuto;
  return `<section class="prepare" id="prepare-${l}"${own?'':' hidden data-prepare-auto'}><h2>${prepareTitle[l]}</h2><p class="prepare-line"><span class="chip-label">${prepareReopen[l]}</span> <b>${esc(copy.reopen[l])}</b></p><p class="prepare-line"><span class="chip-label">${prepareNow[l]}</span> ${esc(copy.now[l])}</p><p class="prepare-note">${prepareNote[l]}</p><p class="plan-link">${local('../start.html#plan',b('إزاي تخطط من دلوقتي','Plan from now')[l])}</p></section>`;
};
const shareText = (s,l) => `${s.name[l]} — ${b('دليل المنح والمدارس برّة مصر','Scholarships and schools outside Egypt')[l]}\n${SITE}institutions/${s.slug}.html`;
const shareButton = (s,l) => `<a class="button secondary share" href="https://wa.me/?text=${encodeURIComponent(shareText(s,l))}" target="_blank" rel="noopener">${b('شارك الفرصة على واتساب','Share on WhatsApp')[l]}</a>`;
// The correction form renders only once a destination is set in data.json, so no
// address is ever published and the live page never carries a form that goes nowhere.
const correction = l => {
  const cfg = db.correction;
  if (!cfg || !cfg.enabled || !cfg.endpoint) return '';
  const places = [...schools.map(x=>x.name[l]), b('صفحة تانية','Another page')[l]];
  return `<section class="correction" id="correction-${l}"><h2>${b('لقيت معلومة غلط؟ ابعتلي','Found something wrong? Tell me')[l]}</h2><p>${b('لو لقيت رقم أو شرط أو لينك غلط، اكتب الغلط فين وإيه الصح، ولو معاك لينك من موقع الجهة حطه. مش لازم تكتب إيميل، بس لو عايزين رد سيبه.','If a figure, a condition or a link is wrong, say where it is and what it should be, and add a link from the institution’s site if you have one. You don’t have to leave an email, but if you want a reply, add one.')[l]}</p><form class="correction-form" action="${esc(cfg.endpoint)}" method="POST"><input type="hidden" name="access_key" value="${esc(cfg.key||'')}"><input type="hidden" name="subject" value="Bara — correction"><input type="hidden" name="redirect" value="${SITE}about.html?sent=1#correction"><input type="hidden" name="page" value="" data-correction-page><label>${b('المعلومة فين؟','Where is it?')[l]}<select name="where">${places.map(o=>`<option>${esc(o)}</option>`).join('')}</select></label><label>${b('إيه الغلط؟','What’s wrong?')[l]}<textarea name="message" rows="4" required></textarea></label><label>${b('لينك المصدر (لو موجود)','Source link (if you have one)')[l]}<input type="url" name="source" inputmode="url"></label><label>${b('إيميلك (اختياري، لو عايزين رد)','Your email (optional, if you want a reply)')[l]}<input type="email" name="email" autocomplete="email"></label><input type="text" name="botcheck" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="button" data-sending="${b('بيتبعت…','Sending…')[l]}">${b('ابعت التصحيح','Send the correction')[l]}</button></form><p class="correction-sent" data-correction-sent hidden>${b('وصل، شكرًا. لو حطيت إيميل، الرد هيجيلكم عليه.','Sent, thank you. If you left an email, the reply will come there.')[l]}</p></section>`;
};

// One sentence that says what this opportunity is, for the search result and the
// link preview: type, place and what the award covers. No dates, so it cannot age.
function instSummary(s,l){
  const keys = s.countries || [];
  const online = keys.includes('online') || keys.includes('worldwide');
  const place = keys.filter(k => k !== 'online' && k !== 'worldwide').map(k => (db.countries[k] || {})[l]).filter(Boolean).join(l === 'ar' ? ' و' : ' and ');
  const where = online ? b('أونلاين','online')[l] : b(`في ${place}`, `in ${place}`)[l];
  const a = s.award || 'unpublished';
  const awardText = a === 'free' && s.type === 'course' ? ''
    : a === 'unpublished' ? b('المنحة مش منشورة على صفحتهم.','Award not published on their page.')[l]
    : s.type === 'competition' ? b('فيها جوايز.','It carries prizes.')[l]
    : a === 'free' ? b('مجاني.','Free.')[l]
    : a === 'fullpartial' ? b('المنحة كاملة أو جزئية.','Full or partial award.')[l]
    : a === 'full' ? b('المنحة كاملة.','Full award.')[l]
    : b('المنحة جزئية.','Partial award.')[l];
  return l === 'ar'
    ? `${s.name.ar} — ${typeLabel(s,'ar')} ${where}. ${awardText} السن والصف والمستندات ولينك التقديم الرسمي.`
    : `${s.name.en} — ${typeLabel(s,'en').toLowerCase()} ${where}. ${awardText} Age, grade, documents and the official application link.`;
}

// Fact sheet: the fields a reader checks, each marked with what it rests on.
// A value is shown only where the entry already holds it; nothing is filled in.
const factLabels = {
  ok: b('مؤكد','Confirmed'), np: b('مش منشور على صفحتهم','Not published'), nc: b('محتاج تأكيد','Needs confirmation'),
  na: b('مش معلن','Not announced')
};
const condOf = (s,l) => {
  const c = COND[s.slug] || {};
  const el = s.eligibility || {};
  let age = c.age ? c.age[l] : null, grade = c.grade ? c.grade[l] : null;
  if (!age) {
    if (el.birthFrom || el.birthTo) age = l==='ar' ? `من مواليد ${el.birthFrom?dateLabel(el.birthFrom,'ar'):'…'} لحد ${el.birthTo?dateLabel(el.birthTo,'ar'):'…'}` : `Born between ${el.birthFrom||'…'} and ${el.birthTo||'…'}`;
    else if (el.ageMin || el.ageMax) age = l==='ar' ? `من ${el.ageMin||'…'} لـ${el.ageMax||'…'} سنة` : `Ages ${el.ageMin||'…'} to ${el.ageMax||'…'}`;
  }
  if (!grade && el.minCompletedGrade) grade = l==='ar' ? `بعد إتمام ${(grades.find(x=>x.v===el.minCompletedGrade)||{}).ar||''}` : `After completing grade ${el.minCompletedGrade}`;
  return {age, grade};
};
const factSheet = (s,l) => {
  const F = n => { const f = s.fields.find(x => x.label.en === n); return f ? f.text[l] : null; };
  const el = s.eligibility || {};
  const q = sources[s.slug] || {};
  const {age, grade} = condOf(s,l);
  const rows = [];
  // A row with a value is marked confirmed (or needs-confirmation when the entry
  // itself says the fact is from an older review). A row with no value says so.
  const add = (label, val, state='ok', empty='np') => rows.push(`<div class="fact-row"><dt>${label}</dt><dd>${val?`${val}<span class="fact-tag ${state}">${factLabels[state][l]}</span>`:`<span class="fact-np">${factLabels[empty][l]}</span>`}</dd></div>`);
  add(b('الاسم الرسمي','Official name')[l], esc(s.name[l]), 'ok');
  add(b('الجهة','Institution')[l], esc(s.name[l]), 'ok');
  add(b('البلد','Country')[l], F('Country'), 'ok');
  add(b('الفئة','Category')[l], esc(typeLabel(s,l)), 'ok');
  add(b('وصف قصير','Short description')[l], esc(instSummary(s,l)), 'ok');
  add(b('الأهلية','Eligibility')[l], esc(F('Eligibility') || (el.note ? el.note[l] : '')), 'ok');
  add(b('الجنسيات المؤهلة','Eligible nationalities')[l], s.who ? esc(s.who[l]) : null);
  add(b('السن','Age')[l], age ? esc(age) : null);
  add(b('الشروط الدراسية','Academic requirements')[l], grade ? esc(grade) : null);
  add(b('التمويل','Funding')[l], esc(F('Financial aid') || (s.money ? s.money[l] : '')), 'ok');
  add(b('رسوم التقديم','Application fee')[l], F('Fees'));
  add(b('المستندات المطلوبة','Required documents')[l], s.docs ? esc(s.docs[l]) : null, 'ok');
  add(b('التوصيات','Recommendation requirements')[l], F('Recommendations') || F('Recommendation'));
  add(b('متطلبات الإنجليزية والامتحانات والمقابلات','English, tests and interviews')[l], [F('Tests'), F('Interview')].filter(Boolean).join(' ') || null);
  add(b('خطوات التقديم','Application steps')[l], F('Application system') || null);
  add(b('الديدلاين بتوقيته','Deadline with its timezone')[l], s.calendar && s.calendar.text ? esc(s.calendar.text[l]) : null, q.deadlineFrom ? 'nc' : 'ok');
  const tl = s.timeline || {};
  add(b('فتح التقديم','Applications open')[l], tl.opens ? esc(tl.opens[l]) : null, 'ok', 'na');
  add(b('النتيجة','Decision')[l], tl.decision ? esc(tl.decision[l]) : null, 'ok', 'na');
  add(b('لينك التقديم الرسمي','Official application link')[l], `<a class="url" dir="ltr" href="${esc(s.url)}" rel="noopener">${esc(s.url.replace(/^https?:\/\//,''))}</a>`, 'ok');
  add(b('المصدر الرسمي','Official source link')[l], el.source ? `<a class="url" dir="ltr" href="${esc(el.source)}" rel="noopener">${esc(el.source.replace(/^https?:\/\//,''))}</a>` : null);
  add(b('آخر مراجعة','Last verified')[l], esc(dateLabel(db.researchDate,l)), 'ok');
  return `<section class="factsheet"><h2>${b('بطاقة الفرصة','Fact sheet')[l]}</h2><dl class="fact-rows">${rows.join('')}</dl><p class="fact-note">${b('«مؤكد» يعني المعلومة من صفحة الجهة نفسها. «مش منشور على صفحتهم» يعني الجهة ما نشرتش المعلومة. «مش معلن» عن المواعيد معناها إن الجهة ما نشرتش الموعد، مش إن مفيش موعد. «محتاج تأكيد» يعني المعلومة موجودة بس محتاجة مراجعة.','Confirmed means the fact comes from the institution’s own page. Not published means the institution does not state it. Not announced, for dates, means it publishes no date, not that there is none. Needs confirmation means the fact is here but should be checked again.')[l]}</p></section>`;
};

for (const [i,s] of schools.entries()) {
  const instDesc=b(clip(instSummary(s,'ar')),clip(instSummary(s,'en')));
  save(`institutions/${s.slug}.html`,'institution',s.name,'../',instDesc,l=>{
    const neighbor=(n,label)=>n?local(schoolHref('../',n.slug),`<span>${esc(label)}</span><strong><bdi>${esc(n.name[l])}</bdi></strong>`):'';
    const grouped = detailGroups.map(g=>s.fields.filter(f=>g.labels.includes(f.label.en)));
    const leftover = s.fields.filter(f=>!detailTop.has(f.label.en) && !detailGroups.some(g=>g.labels.includes(f.label.en)));
    grouped[grouped.length-1] = grouped[grouped.length-1].concat(leftover);
    const sections = detailGroups.map((g,i)=>grouped[i].length?`<section class="detail-section"><h2>${esc(g.heading[l])}</h2><dl class="detail-fields">${grouped[i].map(f=>`<div><dt>${esc(f.label[l])}</dt><dd>${rich(f.text[l])}</dd></div>`).join('')}</dl></section>`:'').join('');
    return `<article class="detail"><div class="backline">${local('../opportunities.html',b('كل الفرص','All opportunities')[l])}<span class="ordinal">${String(s.number).padStart(2,'0')} / ${schools.length}</span></div><header class="detail-head"><div class="detail-head-copy"><div class="detail-status">${statusBadge(s.status,badgeLabel(s,l),status.closed[l],s)}</div><h1><bdi>${esc(s.name[l])}</bdi></h1><p class="lead">${rich(field(s,'Country')[l])}</p><p class="actions"><a class="button" href="${esc(s.url)}">${official[l]}</a>${shareButton(s,l)}</p></div><div class="detail-deadline"><p class="deadline-label">${b('الديدلاين','Deadline')[l]}</p><p class="deadline-text">${rich(field(s,'Deadline')[l])}</p>${countdown(s)?`<p class="deadline-count">${countdown(s)}</p>`:''}<div class="deadline-grade"><p class="deadline-label">${b('الصف','Grade')[l]}</p><p class="money-text">${esc(condOf(s,l).grade || b('مش منشور على صفحتهم','Not published on their page')[l])}</p></div><div class="deadline-money"><p class="deadline-label">${b('الفلوس','Money')[l]}</p><p class="money-text">${rich(s.money[l])}</p></div><p class="plan-link">${local('../start.html#plan',b('إزاي تخطط من الديدلاين','Plan backwards from the deadline')[l])}</p></div></header>${fitCard(s,l)}${prepareBlock(s,l)}${factSheet(s,l)}${leftoverSection(s,l)}${note(l)}<nav class="neighbors" aria-label="${b('الفرص المجاورة','Adjacent opportunities')[l]}">${neighbor(schools[i-1],b('الفرصة اللي قبلها','Previous opportunity')[l])}${neighbor(schools[i+1],b('الفرصة اللي بعدها','Next opportunity')[l])}</nav></article>`;
  });
}
// One decision line per section, at most two short lines under it, and any
// institution-by-institution figure as a two-column list.
const guideRow = (r,l) => `<dt>${r.slug?local(schoolHref('',r.slug),esc(r.name)):r.href?`<a class="url" dir="ltr" href="${esc(r.href)}">${esc(r.name)}</a>`:esc(r.name)}</dt><dd>${rich(r.value)}</dd>`;
save('guides.html','guides',sections.guides,'',desc.guides,l=>`${titleBlock(sections.guides[l],b('كيف تزيد فرصك','How to improve your chances')[l],db.guideIntro[l])}<div class="aid-note">${db.aidNote[l].split('\n\n').map(t=>`<p>${esc(t)}</p>`).join('')}</div><article class="guide readable">${db.guide.map(g=>`<section><h2>${esc(g.heading[l])}</h2><p class="guide-decision">${rich(g.decision[l])}</p>${g.detail[l].map(t=>`<p class="guide-detail">${rich(t)}</p>`).join('')}${g.rows?`<dl class="guide-rows">${g.rows[l].map(r=>guideRow(r,l)).join('')}</dl>`:''}</section>`).join('')}${note(l)}</article>`);
const undated = schools.filter(s=>!s.calendar.date);
const groups=new Map();
for (const s of schools.filter(s=>s.calendar.date).sort((x,y)=>x.calendar.date.localeCompare(y.calendar.date) || x.number-y.number)) {
  const key=s.calendar.date.slice(0,7); if(!groups.has(key)) groups.set(key,[]); groups.get(key).push(s);
}
save('calendar.html','calendar',sections.calendar,'',desc.calendar,l=>`${titleBlock(sections.calendar[l],b('جدول الديدلاينز في نظرة واحدة','Deadlines at a glance')[l])}${stateLegend(l)}<p class="index-note">${b('العدّ التنازلي بيتحسب على جهازك من تاريخ الديدلاين. ولو ساعة الإغلاق ومنطقتها الزمنية مش منشورين، بيمشي بأيام التقويم. اتأكد من الساعة على موقع الجهة.','The countdown is worked out on your device from the deadline date. Where the cutoff time and time zone aren’t published, it counts calendar days. Check the cutoff time on the institution’s site.')[l]}</p>${[...groups].map(([k,rows])=>{
  const [y,m]=k.split('-');
  return `<section class="month" aria-labelledby="month-${l}-${k}"><h2 id="month-${l}-${k}">${months[l][Number(m)-1]} ${y}</h2><ul class="dates">${rows.map(s=>`<li><div class="day"><time datetime="${s.calendar.date}">${Number(s.calendar.date.slice(-2))}</time></div><div class="date-detail"><h3>${local(schoolHref('',s.slug),`<bdi>${esc(s.calendar.name[l])}</bdi>`)}${s.status==='ineligible'?statusBadge(s.status,badgeLabel(s,l),status.closed[l],s):''}</h3><p>${rich(s.calendar.text[l])}</p></div><div class="date-state">${s.status==='ineligible'?'':statusBadge(s.status,badgeLabel(s,l),status.closed[l],s)}${countdown(s)}</div></li>`).join('')}</ul></section>`;
}).join('')}${undated.length?`<section class="month" aria-labelledby="month-${l}-none"><h2 id="month-${l}-none">${b('بدون موعد منشور','No published date')[l]}</h2><ul class="dates">${undated.map(s=>`<li><div class="day"><span aria-hidden="true">—</span></div><div class="date-detail"><h3>${local(schoolHref('',s.slug),`<bdi>${esc(s.calendar.name[l])}</bdi>`)}</h3><p>${rich(s.calendar.text[l])}</p></div><div class="date-state">${statusBadge(s.status,badgeLabel(s,l),status.closed[l],s)}</div></li>`).join('')}</ul></section>`:''}${note(l)}`);
// Every sentence the eligibility decisions rest on, quoted, on one page she can check
// from her phone. Linked from the about page, not from the menu.
// Checked and left out, with the reason, so the work is not lost and the same
// opportunity does not come back as a suggestion next month.
const rejectedBlock = l => {
  const rows = (db.rejected || []).map(r => `<li><b>${esc(r.name)}</b><span>${esc(r.reason[l])}</span></li>`).join('');
  if (!rows) return '';
  return `<section class="rejected"><h2>${b('فرص استبعدناها — وليه','Opportunities we left out, and why')[l]}</h2><p class="rejected-intro">${b('كل واحدة من دول اتقرت صفحتها الرسمية، واستبعدناها لسبب مكتوب هنا. مش هتلاقيها في القائمة، ومش محتاج تدور عليها تاني.','Each of these was read on its official page and left out for the reason written here. They are not in the list, and you do not need to check them again.')[l]}</p><ul>${rows}</ul></section>`;
};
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
    // A reader scanning for one school gets its name, one line of what its page
    // says, and the quotes only if they ask for them. Nothing is dropped.
    const summary = s.eligibility && s.eligibility.note ? s.eligibility.note[l] : b('مش منشور على صفحتهم.','Not published on their page.')[l];
    return `<article class="src"><h2><a href="${esc(s.url)}" rel="noopener"><bdi>${esc(s.name[l])}</bdi></a></h2><p class="src-summary">${esc(summary)}</p><details class="src-quotes"><summary>${b('الجمل زي ما هي','The quotes as written')[l]}</summary><p class="src-url"><a href="${esc(s.url)}" rel="noopener">${esc(s.url)}</a></p><dl>${row(b('السن','Age')[l],q.age)}${row(b('الصفوف','Grades')[l],q.grades)}${row(b('التغطية','What the award covers')[l],q.money)}${row(b('الديدلاين','Deadline')[l],q.deadline,older)}${q.docs?row(b('المستندات المطلوبة','What you submit')[l],q.docs):''}</dl>${changed}</details></article>`;
  }).join('');
  return `${titleBlock(b('المصادر','Sources')[l],b('كل جملة ومنين جت','Every sentence and where it came from')[l],b('دي الجمل اللي اتاخدت منها قرارات الأهلية والتغطية على الموقع، مقتبسة زي ما هي من صفحة الجهة نفسها. آخر مراجعة كاملة: 27 ديسمبر 2026. تسع فرص ديدلاينها لسه من مراجعة 25 ديسمبر، ومعلّمة تحت. لو حاجة على الموقع مش مدعومة بجملة هنا، يبقى مش المفروض تبقى على الموقع.','These are the sentences the eligibility and coverage decisions on the site rest on, quoted as written on the organisation\u2019s own page. Last full review: 27 December 2026. Nine opportunities still carry a deadline from the 25 December review, and are marked below. If something on the site is not backed by a sentence here, it should not be on the site.')[l])}<div class="sources">${rows}</div>${rejectedBlock(l)}`;
};
save('sources.html','sources',b('المصادر','Sources'),'',b('الجمل الرسمية اللي قرارات الأهلية على الموقع مبنية عليها، منقولة زي ما هي من صفحة كل جهة، ومعاها الفرص اللي استبعدناها وليه.','The official sentences the site\u2019s eligibility decisions rest on, quoted word for word from each organisation\u2019s page, with the opportunities left out and why.'),sourcesPage);
save('about.html','about',sections.about,'',desc.about,l=>`${titleBlock(sections.about[l],b('المقدمة','Introduction')[l])}<article class="readable about">${db.aboutOpening?`<p class="about-byline">${esc(db.aboutOpening[l].split('\n\n')[0])}</p>${db.aboutVoice?`<p class="about-voice">${esc(db.aboutVoice[l])}</p>`:''}${prose(db.aboutOpening[l].split('\n\n').slice(1).join('\n\n'))}`:''}${prose(db.intro[l].split('\n\n').slice(1).join('\n\n'))}<h2>${b('ملاحظة على المصادر','A note on sources')[l]}</h2>${prose(db.sourceNote[l])}${note(l)}<p class="sources-link">${b('كل جملة اتاخدت منها قرارات الأهلية، زي ما هي من صفحة الجهة، موجودة في ','Every sentence the eligibility decisions rest on, quoted from the organisation\u2019s own page, is on ')[l]}${local('sources.html',b('صفحة المصادر','the sources page')[l])}.</p>${correction(l)}</article>`);

// Same shape as the guide page: a decision line, at most two short lines, and a
// two-column list wherever the section compares schools.
const stepBody = (step,l) => `<div class="readable">${step.decision?`<p class="guide-decision">${rich(step.decision[l])}</p>`:''}${step.detail[l].map(t=>`<p class="guide-detail">${rich(t)}</p>`).join('')}${step.rows?`<dl class="guide-rows">${step.rows[l].map(r=>guideRow(r,l)).join('')}</dl>`:''}${step.list?`<p class="step-list-label">${esc(step.listLabel[l])}</p><ul class="step-list">${step.list[l].map(t=>`<li>${rich(t)}</li>`).join('')}</ul>`:''}</div>`;
save('start.html','start',sections.start,'',desc.start,l=>`${titleBlock(db.startHere.kicker[l],db.startHere.title[l],db.startHere.intro[l])}${start(l)}<ol class="steps">${db.startHere.sections.map((step,i)=>`<li class="step${i===0?' is-first':''}" id="step-${step.id}-${l}"><h2><span class="step-no" aria-hidden="true">${i+1}</span>${esc(step.heading[l])}</h2>${stepBody(step,l)}${step.templates?`<div class="templates">${step.templates.map((t,j)=>`<figure class="template"><figcaption>${esc(t.when[l])}</figcaption><pre dir="ltr" lang="en">${esc(t.body)}</pre><button type="button" class="button secondary copy" data-copy data-label="${esc(b('انسخ الرسالة','Copy message')[l])}" data-copied="${esc(b('اتنسخت','Copied')[l])}">${b('انسخ الرسالة','Copy message')[l]}</button></figure>`).join('')}</div>`:''}</li>`).join('')}</ol>${note(l)}`);

// Real cases only: a problem as it happened, its fix, who is responsible, and how long it takes.
const problemCard = (p,l) => `<article class="case" id="case-${esc(p.id)}-${l}"><h2>${esc(p.title[l])}</h2><p class="case-from">${esc(p.from[l])}</p><dl class="case-rows"><div><dt>${b('المشكلة زي ما حصلت بالظبط','The problem, exactly as it happened')[l]}</dt><dd>${esc(p.story[l])}</dd></div><div><dt>${b('الحل','The fix')[l]}</dt><dd><ol class="case-fixes">${p.solutions[l].map(t=>`<li>${esc(t)}</li>`).join('')}</ol></dd></div><div><dt>${b('مين المسؤول','Who is responsible')[l]}</dt><dd>${esc(p.who[l])}</dd></div></dl></article>`;
const problemForm = l => {
  const cfg = db.correction;
  if (!cfg || !cfg.enabled || !cfg.endpoint) return '';
  return `<section class="correction" id="send-${l}"><h2>${b('ابعت مشكلتك','Send your problem')[l]}</h2><p>${b('لو حصلك موقف زي ده، اكتبه هنا. اكتب إيه اللي اترفض بالظبط ومين قاله، ولو عندك رد مكتوب اذكره. مش لازم تكتب إيميل، بس لو عايزين رد سيبه.','If something like this happened to you, write it here: what exactly was refused, who said it, and any written reply you have. You don’t have to leave an email, but if you want a reply, add one.')[l]}</p><form class="correction-form" action="${esc(cfg.endpoint)}" method="POST"><input type="hidden" name="access_key" value="${esc(cfg.key||'')}"><input type="hidden" name="subject" value="Bara — problem"><input type="hidden" name="redirect" value="${SITE}help.html?sent=1#send"><input type="hidden" name="page" value="" data-correction-page><label>${b('إيه اللي حصل؟','What happened?')[l]}<textarea name="message" rows="5" required></textarea></label><label>${b('المدرسة أو الجهة (لو تحب)','The school or office, if you want')[l]}<input type="text" name="where"></label><label>${b('إيميلك (اختياري، لو عايزين رد)','Your email (optional, if you want a reply)')[l]}<input type="email" name="email" autocomplete="email"></label><input type="text" name="botcheck" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true"><button type="submit" class="button" data-sending="${b('بيتبعت…','Sending…')[l]}">${b('ابعت مشكلتك','Send your problem')[l]}</button></form><p class="correction-sent" data-correction-sent hidden>${b('وصل، شكرًا. لو حطيت إيميل، الرد هيجيلكم عليه.','Sent, thank you. If you left an email, the reply will come there.')[l]}</p></section>`;
};
save('help.html','help',sections.help,'',desc.help,l=>`${titleBlock(b('شكاوى وحلول','Problems and fixes')[l],b('مشاكل حصلت فعلًا، وحلولها','Real problems, and how they were solved')[l],b('دي مشاكل حصلت لواحد بعتهالنا وإحنا بنقدّم، وكل واحدة مكتوب حلها. مش رأي عام ولا كلام على السوشيال ميديا.','These are problems someone sent us while applying, each with its fix. Not general opinion and not something read on social media.')[l])}${(db.problems||[]).map(p=>problemCard(p,l)).join('')}${problemForm(l)}`);
save('404.html','404',b('الصفحة مش موجودة','Page not found'),'',b('الصفحة دي مش على الموقع. ارجع للفرص أو للرئيسية.','This page isn\'t on the site. Go back to the opportunities or the home page.'),l=>`${titleBlock(b('٤٠٤','404')[l],b('الصفحة مش موجودة','Page not found')[l],b('اللينك اللي فتحته مش على الموقع، أو ممكن يكون اتغير.','The link you opened isn\'t on the site, or it may have changed.')[l])}<div class="actions">${local(route('', 'opportunities'),b('الفرص','Opportunities')[l],'button cta')}${local(route('', 'index'),b('الرئيسية','Home')[l],'button')}</div>`);
// Sitemap and robots. Both use absolute URLs; nothing is blocked.
const built = new Date().toISOString().slice(0,10);
const pages = [['index.html','1.0','weekly'],['start.html','0.9','monthly'],['opportunities.html','0.9','weekly'],['calendar.html','0.9','weekly'],['guides.html','0.7','monthly'],['sources.html','0.6','monthly'],['help.html','0.6','monthly'],['about.html','0.5','monthly'],...schools.map(s=>[`institutions/${s.slug}.html`,'0.6','monthly'])];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(([file,priority,changefreq])=>`  <url><loc>${file==='index.html'?SITE:SITE+file}</loc><lastmod>${built}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`).join('\n')}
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
