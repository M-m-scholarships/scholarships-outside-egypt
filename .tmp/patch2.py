# -*- coding: utf-8 -*-
import json, re, sys
sys.path.insert(0, '.tmp')
from cov import COV, WHO

d = json.load(open('data.json', encoding='utf-8'))

# ---------- per-entry coverage + who may apply ----------
for it in d['institutions']:
    slug = it['slug']
    if slug in COV:
        a, e = COV[slug]
        it['coverage'] = {'ar': a, 'en': e}
    if slug in WHO:
        a, e = WHO[slug]
        it['who'] = {'ar': a, 'en': e}

# ---------- singular address, site-wide ----------
sys.path.insert(0, '.tmp')
from sing import SING
MAP = list(SING.items())
changed = []
AR = re.compile(r'[\u0600-\u06FF\u0750-\u077F]+')
SKIP = ('بي', 'هي', 'يت')
def fix(s, path):
    def repl(m):
        w = m.group(0)
        core = w.rstrip('\u060c\u061b\u061f\u066b\u066c\u0640\u0610\u0611\u0612\u0613\u0614\u0615')
        tail = w[len(core):]
        return SING.get(core, core) + tail
    out = AR.sub(repl, s)
    if out != s:
        changed.append((path, s, out))
    return out
def walk(o, path=''):
    if isinstance(o, str):
        return fix(o, path)
    if isinstance(o, list):
        return [walk(v, f'{path}[{i}]') for i, v in enumerate(o)]
    if isinstance(o, dict):
        return {k: walk(v, f'{path}.{k}') for k, v in o.items()}
    return o
d = walk(d, 'data')

# ---------- item 2: the English score is not the only lever ----------
g0 = d['guide'][0]
g0['detail']['ar'][0] = ('درجة الإنجليزي مش الحاجة الوحيدة اللي في إيدك قبل الديدلاين. المقالات وتحضير الإنترفيو وتجميع الورق '
                         'والتوصيات كلهم في إيدك برضه، والدرجة واحدة منهم مش الوحيدة.')
g0['detail']['en'][0] = ('The English score is not the only thing in your hands before the deadline. The essays, interview '
                         'preparation, documents and recommendations are yours to work on too; the score is one of them, not the only one.')

# ---------- item 4: headings in Modern Standard Arabic ----------
HEADS = [
    ('1. درجة الإنجليزي', '1. درجة اختبار اللغة الإنجليزية', '1. Your English test score'),
    ('2. علاقتك بالمدرسين', '2. العلاقة بالمدرسين', '2. Your relationship with teachers'),
    ('3. التقديم على أكتر من مدرسة، من بروفايل واحد', '3. التقديم على أكثر من مدرسة من ملف واحد', '3. Applying to more than one school from one profile'),
    ('4. ديدلاين المساعدات مش دايماً نفس ديدلاين الأبليكيشن', '4. موعد المساعدات المالية لا يتطابق دائمًا مع موعد التقديم', '4. The financial aid deadline is not always the application deadline'),
    ('5. المدارس اللي سياسة المساعدات للدوليين فيها مكتوبة ومعلنة', '5. المدارس التي تنشر سياسة المساعدات للطلبة الدوليين', '5. Schools that publish their aid policy for international students'),
    ('6. الرسوم نفسها بتتحكم في عدد المحاولات', '6. الرسوم تحدد عدد المحاولات', '6. Fees decide how many attempts you get'),
    ('7. الحاجة اللي مش في إيدك، لازم تتقال بصراحة', '7. ما لا تملكه يجب أن يُقال بصراحة', '7. What is out of your hands has to be said plainly'),
]
for item in d['guide']:
    for ar_old, ar_new, en_new in HEADS:
        if item['heading']['ar'] == ar_old:
            item['heading']['ar'] = ar_new
            item['heading']['en'] = en_new

# ---------- items 1 and 5: plain words about aid, full vs partial ----------
d['aidNote'] = {
    'ar': ('المساعدات على حسب الحاجة (need-based) مش منحة كاملة لكل واحد. المدارس بتقول إنها بتغطي الحاجة الكاملة للطلبة اللي بتقبلهم، '
           'بس القبول نفسه هو الصعب، ومفيش حاجة بتضمن إن كل متقدم بياخد 100%. إنك تقدم، أو إنك تكتب إن وضع البيت صعب، مش معناه إنك هتاخد منحة كاملة.\n\n'
           'والمنحة الكاملة (full scholarship) غير الجزئية (partial). الكاملة بتغطي التكاليف اللي الجهة بتسميها: ساعات الدراسة بس، '
           'وساعات الدراسة مع السكن والأكل. الجزئية بتغطي جزء منها. الطيران والتأمين والفيزا والمصروف الشخصي مش مضمونين في أي من الاتنين '
           'إلا لو صفحة الجهة قالت كده، وكل فرصة هنا مكتوب تحتها بتغطي إيه.'),
    'en': ('Need-based aid is not a full scholarship for every applicant. Schools say they meet the full need of the students they admit, '
           'but admission itself is the hard part, and nothing guarantees an applicant 100%. Applying, or saying your family situation is difficult, '
           'does not mean you will get a full award.\n\n'
           'A full scholarship is not a partial one. Full covers the costs the organisation names: sometimes tuition only, sometimes tuition with room and board. '
           'Partial covers part of it. Flights, insurance, visa and pocket money are not included in either unless the page says so, '
           'and every entry here states what its award covers.'),
}

json.dump(d, open('data.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('coverage:', len(COV), 'who:', len(WHO))
print('singular rewrites:', len(changed))
for p, a, b in changed[:40]:
    print('  ', p, '\n     -', a[:110], '\n     +', b[:110])
