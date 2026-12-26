# -*- coding: utf-8 -*-
"""Record, for every entry, the grades it publishes that it takes students into.

`basis` says what kind of statement the record rests on:
  entry - the institution says which grades applicants are applying into
  range - the institution says which grades the school serves
  none  - it publishes neither
`source` is the page read, `note` is the sentence it rests on.
"""
import json

def d(ar, en): return {"ar": ar, "en": en}

ADMIT = {
 "groton": dict(grades=[8,9,10,11,12], basis="range",
   source="https://www.groton.org/",
   note=d("الموقع بيوصف المدرسة بأنها مدرسة صفوف 8-12.", "The site describes the school as grades 8-12.")),
 "deerfield": dict(grades=[9,10,11,12], basis="entry",
   source="https://deerfield.edu/admission/start-your-application",
   note=d("صفحة التقديم بتتكلم عن متقدمين للصف 9 أو 10، وللصف 11، وللصف 12 أو سنة ما بعد التخرج.", "The application page addresses candidates applying for grade 9 or 10, for grade 11, and for grade 12 or a postgraduate year.")),
 "milton": dict(grades=[9,10,11], basis="entry",
   source="https://www.milton.edu/admission/faqs",
   note=d("بيقولوا إن البوردينج بيقبل في الصفوف 9 و10 و11، وإن آخر نقطة قبول هي الصف 11.", "They say boarding admission is at grades 9, 10 and 11, and that the last point of admission is grade 11.")),
 "loomis-chaffee": dict(grades=[9,10,11,12], basis="range",
   source="https://www.loomischaffee.org/admission",
   note=d("صفحة الحقائق بتقول إن المدرسة بتخدم صفوف 9-12 وسنة ما بعد التخرج.", "Their key facts say the school serves grades 9-12 and a postgraduate year.")),
 "st-pauls": None,
 "st-andrews": dict(grades=[9,10,11], basis="entry",
   source="https://www.standrews-de.org/admission/10th-11th-grade-admission",
   note=d("عندهم صفحة قبول للصفين 10 و11، والمدرسة صفوفها 9-12.", "They run an admission page for 10th and 11th grade entry, and the school is grades 9-12.")),
 "blair": dict(grades=[9,10,11], basis="entry",
   source="https://www.blair.edu/admission/application-process/faqs-about-blair-admission",
   note=d("بيتكلموا عن متقدمين للصفوف 9 و10 و11 في شروط الامتحانات.", "Their test requirements speak of applicants for 9th, 10th and 11th grades.")),
 "masters": dict(grades=[9,10,11], basis="entry",
   source="https://www.mastersny.org/admission/faq",
   note=d("بيقولوا إنهم مش بيقبلوا في الصف 12 ومفيش عندهم سنة ما بعد التخرج.", "They say they do not admit into grade 12 and have no postgraduate year.")),
 "thacher": dict(grades=[9,10,11], basis="entry",
   source="https://www.thacher.org/admission/how-to-apply",
   note=d("بيقولوا إنهم بيرحبوا بطلبات الطلبة الداخلين للصفوف 9-11.", "They say they welcome applications from students entering grades 9-11.")),
 "webb": dict(grades=[9,10,11,12], basis="range",
   source="https://www.webb.org/about",
   note=d("بيوصفوا المدرسة بأن طلبتها في صفوف 9-12.", "They describe the school as having students in grades 9-12.")),
 "westminster": dict(grades=[9,10,11,12], basis="range",
   source="https://www.westminster-school.org/admissions",
   note=d("بيوصفوا المدرسة بأنها لصفوف 9-12 وسنة ما بعد التخرج.", "They describe the school as serving grades 9-12 and postgraduates.")),
 "storm-king": dict(grades=[8,9,10,11,12], basis="range",
   source="https://sks.org/admissions/",
   note=d("بيقولوا إن المدرسة للصفوف 8-12 وسنة ما بعد التخرج، بوردينج أو نهاري.", "They say the school is grades 8 through 12 plus a postgraduate year, boarding or day.")),
 "northfield-mount-hermon": dict(grades=[9,10,11,12], basis="range",
   source="https://www.nmhschool.org/",
   note=d("بيوصفوا المدرسة بأنها لصفوف 9-12 وسنة ما بعد التخرج.", "They describe the school as serving grades 9 through 12 plus a postgraduate year.")),
 "exeter": dict(grades=[9,10,11], basis="entry",
   source="https://exeter.edu/admissions/apply/",
   note=d("صفحة التقديم فيها أقسام للمتقدمين للصف 9، وللصفين 10 و11.", "The application page has sections for applicants to grade 9 and for applicants to grades 10 and 11.")),
 "choate": dict(grades=[9,10,11], basis="entry",
   source="https://www.choate.edu/admission/frequently-asked-questions",
   note=d("شروط الامتحانات عندهم مكتوبة للمتقدمين للصفوف 9 و10 و11.", "Their test requirements are written for applicants to grades 9, 10 and 11.")),
 "hotchkiss": dict(grades=[9,10,11,12], basis="range",
   source="https://www.hotchkiss.org/",
   note=d("بيقولوا إن الطلبة على الكامبس في صفوف 9-12 وسنة ما بعد التخرج.", "They say students on campus are in grades 9-12 and a postgraduate year.")),
 "lawrenceville": dict(grades=[9,10,11,12], basis="range",
   source="https://www.lawrenceville.org/admission",
   note=d("بيوصفوا المدرسة بأنها لصفوف 9-12.", "They describe the school as for grades 9-12.")),
 "andover": None,
 "madeira": dict(grades=[9,10,11,12], basis="range",
   source="https://www.madeira.org/admissions/about-us",
   note=d("بيوصفوا المدرسة بأنها للبنات في صفوف 9-12.", "They describe the school as for girls in grades 9-12.")),
 "emma-willard": dict(grades=[9,10,11,12], basis="range",
   source="https://www.emmawillard.org/admissions",
   note=d("بيوصفوا المدرسة بأنها للبنات في صفوف 9-12.", "They describe the school as a girls' school, grades 9 to 12.")),
 "cate": dict(grades=[9,10,11], basis="entry",
   source="https://www.cate.org/admission/apply/",
   note=d("صفحة التقديم بتتكلم عن الدخول في الصفوف 9-11.", "The application page addresses entry in grades 9-11.")),
 "kingswood": dict(grades=[5,6,8,10], basis="entry",
   source="https://kingswoodcollege.com/admissions/scholarships/",
   note=d("المنح متاحة للداخلين في الصفوف 5 و6 و8 و10.", "Scholarships are offered to pupils entering Grades 5, 6, 8 or 10.")),
 "techgirls": dict(grades=None, basis="none",
   source="https://techgirlsglobal.org/apply/eligibility-and-application-2/",
   note=d("دورة 2026 كانت بتطلب مولودين بين 12 يوليو 2008 و11 يوليو 2011، والصف مش مذكور.", "The 2026 cycle asked for applicants born between 12 July 2008 and 11 July 2011; no grade is stated.")),
}

db = json.load(open('data.json'))
moved = []
for s in db['institutions']:
    slug = s['slug']
    el = s.get('eligibility') or {}
    a = ADMIT.get(slug)
    if a:
        if a['grades']:
            el['entryGrades'] = a['grades']
        el['basis'] = a['basis']
        el['source'] = a['source']
        el['note'] = a['note']
        if slug == 'techgirls':
            el['birthFrom'] = '2008-07-12'
            el['birthTo'] = '2011-07-11'
        s['eligibility'] = el
        if el.get('entryGrades') or el.get('birthFrom') or el.get('currentGrades') or el.get('minCompletedGrade'):
            moved.append(slug)
json.dump(db, open('data.json', 'w'), ensure_ascii=False, indent=2)
print('recorded:', len(moved))
print('still empty:', [s['slug'] for s in db['institutions'] if not s.get('eligibility')])
