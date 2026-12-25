'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = __dirname;
const db = JSON.parse(fs.readFileSync(path.join(root, 'data.json'), 'utf8'));
const schools = db.institutions;
const b = (ar, en) => ({ar, en});
const esc = x => String(x).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const urlRx = /^https?:\/\//;
const sections = {index:b('الرئيسية','Home'),opportunities:b('الفرص','Opportunities'),guides:b('دليل التقديم','Application guide'),calendar:b('الديدلاينز','Deadlines'),about:b('عن الموقع','About')};
const status = {open:b('مفتوح','Open'),ineligible:b('مش مؤهل السنة دي','Not eligible this year'),closed:b('مقفول','Closed')};
const costs = {free:b('مجاني','Free'),fees:b('فيه رسوم','Fees'), 'paid-test':b('محتاج امتحان مدفوع','Needs a paid test')};
const months = {ar:'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split(' '),en:'January February March April May June July August September October November December'.split(' ')};
const dateLabel = (iso,l) => {const [y,m,d]=iso.split('-').map(Number); return `${d} ${months[l][m-1]} ${y}`;};
const official = b('صفحة التقديم الرسمية','Open the official application page');
const dateNote = b('المعلومات من المواقع الرسمية في تاريخ البحث، وممكن تتغير. الموقع الرسمي للجهة هو المرجع قبل التقديم.','Information comes from the official sites as of the research date and may change. Check the institution’s site before applying.');
const sPages = new Set();
for (const s of schools) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.slug) || sPages.has(s.slug) || !urlRx.test(s.url) || !status[s.status] || !s.fields.length || !/^\d{4}-\d{2}-\d{2}$/.test(s.calendar.date) || Number.isNaN(Date.parse(s.calendar.date)) || s.countries.some(x=>!db.countries[x]) || s.costs.some(x=>!costs[x])) throw new Error(`Check institution ${s.slug}`);
  sPages.add(s.slug);
  for (const item of [s.name,s.calendar.name,s.calendar.text,s.calendar.status,...s.fields.flatMap(f=>[f.label,f.text])]) if (!item.ar || !item.en) throw new Error(`Both languages are required for ${s.slug}`);
}
if(db.contactUrl && !/^(?:https:\/\/|mailto:)/.test(db.contactUrl)) throw new Error('contactUrl must use https or mailto');
// Only a tiny subset of formatting is needed: bold, plain lists, and links.
function rich(x) {
  return x.split(/(\*\*[^*]+\*\*|https?:\/\/[^\s)]+)/g).map(y=>{
    if(y.startsWith('**')&&y.endsWith('**')) return `<strong>${esc(y.slice(2,-2))}</strong>`;
    if(urlRx.test(y)) return `<a class="url" dir="ltr" href="${esc(y)}">${esc(y)}</a>`;
    return esc(y);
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
const local = (href, text, cls='') => `<a data-local href="${esc(href)}"${cls?` class="${cls}"`:''}>${text}</a>`;
const badge = (key,text) => `<span class="badge ${key}">${esc(text)}</span>`;
const titleBlock = (eyebrow,name,copy='') => `<header class="page-title"><div class="kicker">${esc(eyebrow)}</div><h1>${esc(name)}</h1>${copy?`<p class="lead">${esc(copy)}</p>`:''}</header>`;
const note = l => `<aside class="research-note"><strong>${esc(b('تاريخ البحث','Research date')[l])}: <time datetime="${db.researchDate}">${dateLabel(db.researchDate,l)}</time></strong><p>${esc(dateNote[l])}</p></aside>`;
function render(id,title,base,content) {
  const current=id==='institution'?'opportunities':id;
  const views=['ar','en'].map(l=>{
    const nav=Object.entries(sections).map(([k,v])=>`<a data-local href="${route(base,k)}"${k===current?' aria-current="page"':''}>${esc(v[l])}</a>`).join('');
    return `<div class="lang-view" data-language="${l}" lang="${l}" dir="${l==='ar'?'rtl':'ltr'}" data-title="${esc(`${title[l]}${id==='index'?'':` | ${db.title[l]}`}`)}">
<a class="skip" href="#main-${l}">${b('الانتقال للمحتوى','Skip to content')[l]}</a>
<header class="masthead"><div class="shell masthead-inner"><div class="brand-line">${local(route(base,'index'),esc(db.title[l]),'brand')}</div><nav aria-label="${b('القائمة الرئيسية','Main menu')[l]}">${nav}</nav></div></header>
<main id="main-${l}" class="shell" tabindex="-1">${content(l)}</main>
<footer class="footer"><div class="shell footer-inner"><p>${esc(db.credits[l])}</p><p>${local(route(base,'about'),esc(`${b('تاريخ البحث','Research date')[l]}: ${dateLabel(db.researchDate,l)}`))}</p></div></footer>
</div>`;
  }).join('\n');
  return `<!doctype html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title.ar)}${id==='index'?'':` | ${esc(db.title.ar)}`}</title><link rel="icon" href="data:,"><link rel="stylesheet" href="${base}style.css"><script src="${base}site.js"></script></head>
<body data-page="${id}"><button type="button" class="language" id="language" hidden lang="en" dir="ltr">English</button>${views}</body></html>\n`;
}
function save(filename, ...args) {fs.writeFileSync(path.join(root, filename),render(...args));}
function linkSchool(i,l,label) {const s=schools.find(s=>s.number===i); return s?local(schoolHref('',s.slug),`<bdi>${esc(label||s.name[l])}</bdi>`):'';}
function start(l) {
  const [opening,...choices]=db.start[l].split('\n\n');
  return `<section class="start"><h2>${b('البداية من هنا','Start here')[l]}</h2><p>${rich(opening)}</p><ol class="start-grid">${choices.map((text,i)=>{
    const links=i===0?linkSchool(1,l,'Camp Rising Sun'):i===1?linkSchool(2,l,'AFS Global STEM Academies'):`${linkSchool(14,l,'Storm King')} <span class="or">${b('أو','or')[l]}</span> ${linkSchool(15,l,'NMH')}`;
    const plain=i<2?text.replace(/^\*\*\d+\. [^*]+?\*\*\s*[—:]?\s*/, ''):text;
    return `<li><h3>${links}</h3><p>${rich(plain)}</p></li>`;
  }).join('')}</ol></section>`;
}
save('index.html','index',db.title,'',l=>`<section class="hero"><p class="kicker">${b(`دليل التقديم · ${schools.length} فرصة`,`Application guide · ${schools.length} opportunities`)[l]}</p><h1>${esc(db.title[l])}</h1><p class="lead">${rich(db.intro[l].split('\n\n')[0])}</p><div class="actions">${local('opportunities.html',b('شوفوا كل الفرص','Explore all opportunities')[l],'button')}${local('calendar.html',b('شوفوا الديدلاينز','View deadlines')[l],'button secondary')}</div><p class="hero-date">${rich(db.tagline[l])}</p></section>${start(l)}`);
function pick(k,label,items,l) {
  return `<label>${esc(label[l])}<select name="${k}"><option value="">${b('الكل','All')[l]}</option>${Object.entries(items).map(([key,v])=>`<option value="${key}">${esc(v[l])}</option>`).join('')}</select></label>`;
}
function field(s,label) {const f=s.fields.find(f=>f.label.en===label);return f?f.text:b('','');}
function searchCard(s,l) {
  const text=[s.name,...s.fields.map(f=>f.text),...s.fields.map(f=>f.label),...s.countries.map(k=>db.countries[k]),status[s.status],...s.costs.map(k=>costs[k])].flatMap(x=>[x.ar,x.en]).map(strip).join(' ');
  return `<article class="school-card" data-school="${s.slug}" data-status="${s.status}" data-country="${s.countries.join(' ')}" data-cost="${s.costs.join(' ')}" data-search="${esc(text)}"><div class="card-meta"><span class="ordinal">${String(s.number).padStart(2,'0')}</span>${badge(s.status,status[s.status][l])}</div><h2>${local(schoolHref('',s.slug),`<bdi>${esc(s.name[l])}</bdi>`)}</h2><p class="country">${rich(field(s,'Country')[l])}</p><dl class="card-info"><div><dt>${b('الديدلاين','Deadline')[l]}</dt><dd>${rich(field(s,'Deadline')[l])}</dd></div><div><dt>${b('الفلوس في سطر','Cost at a glance')[l]}</dt><dd>${rich(field(s,'Cost at a glance')[l])}</dd></div></dl></article>`;
}
save('opportunities.html','opportunities',sections.opportunities,'',l=>`${titleBlock(b('دليل التقديم','Application guide')[l],b('المدارس والمنح','Schools and scholarships')[l],b('دوّروا بالاسم أو البلد أو أي كلمة في التفاصيل. الفلاتر بتشتغل مع بعض.','Search by name, country or anything in the details. You can combine filters.')[l])}
<form class="filters" data-filters role="search"><label>${b('البحث','Search')[l]}<input type="search" name="q" placeholder="${b('مثلاً: TOEFL أو جنوب أفريقيا','For example: TOEFL or South Africa')[l]}"></label>${pick('status',b('الحالة','Status'),status,l)}${pick('country',b('البلد','Country'),db.countries,l)}${pick('cost',b('التكلفة','Cost'),costs,l)}<button type="reset" class="button secondary">${b('امسحوا الفلاتر','Clear filters')[l]}</button></form>
<p class="index-note">${b('الحالة حسب دورة البحث. فلتر «مجاني» للفرص المؤكد إنها من غير رسوم. لو الرسوم مش منشورة، ده مش معناه إنها مجانية.','Statuses reflect the researched cycle. “Free” only includes opportunities confirmed to have no fees. An unpublished fee doesn’t mean it’s free.')[l]}</p><p class="results" data-results role="status" aria-live="polite" data-total="${schools.length}">${schools.length} / ${schools.length}</p><p class="empty" data-empty hidden>${b('مفيش نتائج بالفلاتر دي. جرّبوا تغيّروا البحث أو تشيلوا فلتر.','No matches. Try a different search or clear a filter.')[l]}</p><section class="school-grid" aria-label="${sections.opportunities[l]}">${schools.map(s=>searchCard(s,l)).join('')}</section>`);
fs.mkdirSync(path.join(root,'institutions'),{recursive:true});
for (const [i,s] of schools.entries()) {
  save(`institutions/${s.slug}.html`,'institution',s.name,'../',l=>{
    const neighbor=(n,label)=>n?local(schoolHref('../',n.slug),`<span>${esc(label)}</span><strong><bdi>${esc(n.name[l])}</bdi></strong>`):'';
    return `<article class="detail"><div class="backline">${local('../opportunities.html',b('كل الفرص','All opportunities')[l])}<span class="ordinal">${String(s.number).padStart(2,'0')} / ${schools.length}</span></div><header class="detail-title"><div>${badge(s.status,status[s.status][l])}<h1><bdi>${esc(s.name[l])}</bdi></h1><p class="lead">${rich(field(s,'Country')[l])}</p></div><a class="button" href="${esc(s.url)}">${official[l]}</a></header><dl class="detail-fields">${s.fields.map(f=>`<div><dt>${esc(f.label[l])}</dt><dd>${rich(f.text[l])}</dd></div>`).join('')}</dl>${note(l)}<nav class="neighbors" aria-label="${b('الفرص المجاورة','Adjacent opportunities')[l]}">${neighbor(schools[i-1],b('الفرصة اللي قبلها','Previous opportunity')[l])}${neighbor(schools[i+1],b('الفرصة اللي بعدها','Next opportunity')[l])}</nav></article>`;
  });
}
save('guides.html','guides',sections.guides,'',l=>`${titleBlock(sections.guides[l],b('إزاي تزوّدوا فرصكم','How to improve your chances')[l],db.guideIntro[l])}<article class="guide readable">${db.guide.map(g=>{
  const [heading,...rest]=g[l].split('**').slice(1); return `<section><h2>${esc(heading)}</h2>${prose(rest.join('**').trimStart())}</section>`;
}).join('')}${note(l)}</article>`);
const groups=new Map();
for (const s of [...schools].sort((x,y)=>x.calendar.date.localeCompare(y.calendar.date) || x.number-y.number)) {
  const key=s.calendar.date.slice(0,7); if(!groups.has(key)) groups.set(key,[]); groups.get(key).push(s);
}
save('calendar.html','calendar',sections.calendar,'',l=>`${titleBlock(sections.calendar[l],b('جدول الديدلاينز في نظرة واحدة','Deadlines at a glance')[l],db.calendarIntro[l])}<p class="index-note">${b('الحالة وقت البحث في عمود مستقل عن العدّ التنازلي. لو ساعة الإغلاق ومنطقتها الزمنية مش واضحين، العدّ بيحسب الأيام حسب تاريخ جهازك. اتأكدوا من الساعة على موقع الجهة.','The status as researched is separate from the countdown. If the cutoff time and time zone aren’t clear, the countdown uses calendar days on your device. Check the cutoff time on the institution’s site.')[l]}</p>${[...groups].map(([k,rows])=>{
  const [y,m]=k.split('-');
  return `<section class="month" aria-labelledby="month-${l}-${k}"><h2 id="month-${l}-${k}">${months[l][Number(m)-1]} ${y}</h2><ul class="dates">${rows.map(s=>`<li><div class="day"><time datetime="${s.calendar.date}">${Number(s.calendar.date.slice(-2))}</time></div><div class="date-detail"><h3>${local(schoolHref('',s.slug),`<bdi>${esc(s.calendar.name[l])}</bdi>`)}</h3><p>${rich(s.calendar.text[l])}</p></div><div class="date-state">${badge(s.status,s.calendar.status[l])}<span class="count" data-date="${s.calendar.date}"${s.calendar.endsAt?` data-ends="${esc(s.calendar.endsAt)}"`:''}></span></div></li>`).join('')}</ul></section>`;
}).join('')}${note(l)}`);
save('about.html','about',sections.about,'',l=>`${titleBlock(sections.about[l],b('المقدمة','Introduction')[l])}<article class="readable about">${prose(db.intro[l])}<p class="credit">${esc(db.credits[l])}</p><h2>${b('ملاحظة على المصادر','A note on sources')[l]}</h2>${prose(db.sourceNote[l])}${note(l)}${db.contactUrl?`<p><a class="button secondary" href="${esc(db.contactUrl)}">${b('ابعثوا تصحيح','Send a correction')[l]}</a></p>`:''}</article>`);
console.log(`Generated ${schools.length} institution pages and 5 main pages.`);
