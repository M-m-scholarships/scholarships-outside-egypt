# -*- coding: utf-8 -*-
"""Adds two things to data.json: a type for every entry, and a published-dates timeline."""
import json

TYPES = {
 "camp-rising-sun":"summer", "afs-global-stem":"program", "groton":"school",
 "deerfield":"school", "milton":"school", "loomis-chaffee":"school",
 "st-pauls":"school", "st-andrews":"school", "blair":"school",
 "masters":"school", "thacher":"school", "webb":"school",
 "westminster":"school", "storm-king":"school", "northfield-mount-hermon":"school",
 "exeter":"school", "choate":"school", "hotchkiss":"school",
 "lawrenceville":"school", "andover":"school", "african-leadership-academy":"school",
 "kingswood":"school", "uwc-egypt":"school", "think-global-school":"program",
 "madeira":"school", "emma-willard":"school", "cate":"school",
 "flex-global":"school", "yes-egypt":"school", "techgirls":"summer", "aiglon":"school",
}

def d(ar, en):
    return {"ar": ar, "en": en}

T = {
 "camp-rising-sun": dict(opens=None,
   deadline=d("31 ديسمبر 2026، وهو آخر يوم للمناطق اللي مش مذكورة في ليستتهم، ومصر منها.", "31 December 2026, the deadline for every region not named in their list, Egypt among them."),
   decision=d("الإنترفيوهات بين يناير ومارس، والقرارات بتتبعت من مارس، والميعاد بالظبط بيعتمد على البلد اللي بتقدموا منه.", "Interviews run from January to March, decisions go out from March, and the exact date depends on where you apply from.")),
 "afs-global-stem": dict(opens=None,
   deadline=d("10 يناير 2027.", "10 January 2027."),
   decision=None),
 "groton": dict(opens=None,
   deadline=d("15 يناير 2027، والمساعدات نفس اليوم.", "15 January 2027, financial aid the same day."),
   decision=d("10 مارس 2027، وخطاب المساعدات بييجي مع قرار القبول.", "10 March 2027, with the aid award letter alongside the admission decision.")),
 "deerfield": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس 2027، وقرار المساعدات نفس اليوم.", "10 March 2027, with the aid decision the same day.")),
 "milton": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس 2027.", "10 March 2027.")),
 "loomis-chaffee": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس 2027.", "10 March 2027.")),
 "st-pauls": dict(opens=d("1 يوليو.", "1 July."),
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس، والقرار بينشر أونلاين.", "10 March, posted online.")),
 "st-andrews": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس.", "10 March.")),
 "blair": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=None),
 "masters": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس 2027 لقرار البوردينج 7 أيام في الأسبوع.", "10 March 2027 for 7-day boarding decisions.")),
 "thacher": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس.", "10 March.")),
 "webb": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس 2027، والقرار بيظهر في بوابة المتقدم.", "10 March 2027, in the applicant portal.")),
 "westminster": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس.", "10 March.")),
 "storm-king": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=None),
 "northfield-mount-hermon": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس 2027.", "10 March 2027.")),
 "exeter": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس.", "10 March.")),
 "choate": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس.", "10 March.")),
 "hotchkiss": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس 2027، والقرار بينشر أونلاين وبيتبعت بالبريد.", "10 March 2027, released online and mailed.")),
 "lawrenceville": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("10 مارس، والقرار بيظهر على بوابة القبول.", "10 March, in the admission portal.")),
 "andover": dict(opens=None,
   deadline=d("1 فبراير 2027.", "1 February 2027."),
   decision=d("10 مارس.", "10 March.")),
 "african-leadership-academy": dict(opens=d("15 يوليو 2026.", "15 July 2026."),
   deadline=d("15 يناير 2027 للقرار العادي.", "15 January 2027 for regular decision."),
   decision=d("أبريل 2027 للقرار العادي، والقرار المبكر كان بينشر في يناير 2027.", "April 2027 for regular decision; early decision was released in January 2027.")),
 "kingswood": dict(opens=None,
   deadline=d("22 يناير 2027.", "22 January 2027."),
   decision=d("المقابلات والتقييم في 19 فبراير 2027، والنتيجة النهائية بتوصل قبل 31 مارس 2027.", "Interviews and assessments on 19 February 2027, and final recipients are notified no later than 31 March 2027.")),
 "uwc-egypt": dict(opens=None,
   deadline=d("19 نوفمبر 2026.", "19 November 2026."),
   decision=None),
 "think-global-school": dict(opens=None,
   deadline=d("1 ديسمبر 2026.", "1 December 2026."),
   decision=None),
 "madeira": dict(opens=None,
   deadline=d("15 يناير 2027.", "15 January 2027."),
   decision=d("أوائل مارس لمتقدمي البوردينج، والمساعدات بتظهر مع القرار.", "Early March for boarding applicants, with the aid decision at the same time.")),
 "emma-willard": dict(opens=None,
   deadline=d("15 يناير 2027 للمتقدمين الدوليين.", "15 January 2027 for international applicants."),
   decision=d("10 مارس.", "10 March.")),
 "cate": dict(opens=None,
   deadline=d("15 يناير 2027، وطلب المساعدات 1 فبراير.", "15 January 2027, with the financial assistance application on 1 February."),
   decision=d("10 مارس.", "10 March.")),
 "flex-global": dict(opens=None,
   deadline=d("31 أكتوبر 2026، 5 مساءً.", "31 October 2026, 5 pm."),
   decision=None),
 "yes-egypt": dict(opens=None,
   deadline=d("15 سبتمبر 2026.", "15 September 2026."),
   decision=None),
 "techgirls": dict(opens=None,
   deadline=None,
   decision=d("منتصف أبريل 2026 لدورة 2026 اللي قفلت.", "Mid-April 2026 for the 2026 cycle that closed.")),
 "aiglon": dict(opens=d("منتصف نوفمبر 2027 للدخول في أغسطس 2028.", "Mid-November 2027 for August 2028 entry."),
   deadline=None,
   decision=None),
}

db = json.load(open('data.json'))
n = 0
for s in db['institutions']:
    slug = s['slug']
    if slug not in TYPES:
        raise SystemExit('missing type: ' + slug)
    s['type'] = TYPES[slug]
    t = T[slug]
    s['timeline'] = {k: t[k] for k in ('opens', 'deadline', 'decision')}
    n += 1
json.dump(db, open('data.json', 'w'), ensure_ascii=False, indent=2)
print('updated', n)
from collections import Counter
print(Counter(s['type'] for s in db['institutions']))
print('with timeline', sum(1 for s in db['institutions'] if s.get('timeline')))
