# -*- coding: utf-8 -*-
import json
d = json.load(open('data.json', encoding='utf-8'))
src = json.load(open('sources.json', encoding='utf-8'))
def F(a,b,ar,en): return {'label':{'ar':a,'en':b},'text':{'ar':ar,'en':en}}
def cal(date,name,ar,en,ends=None):
    return {'date':date,'name':{'ar':name,'en':name},'text':{'ar':ar,'en':en},'status':{'ar':'مفتوح','en':'Open'},**({'endsAt':ends} if ends else {})}
N=[]
N.append({'number':38,'award':'prize','type':'competition','slug':'blue-planet-awareness',
 'name':{'ar':'Blue Planet Awareness Contest','en':'Blue Planet Awareness Contest'},
 'url':'https://bowseat.org/programs/blue-planet-awareness-contest/how-to-enter/','status':'open',
 'eligibility':{'ageMin':11,'ageMax':18,'basis':'entry','source':'https://bowseat.org/programs/blue-planet-awareness-contest/how-to-enter/',
  'note':{'ar':'من 11 لـ18 سنة، ولازم يكون المتقدم مقيد في إعدادي أو ثانوي أو تعليم منزلي. قسم Junior من 11 لـ14، وقسم Senior من 15 لـ18. طلبة الجامعة مش مؤهلين.',
          'en':'Ages 11 to 18, enrolled in middle school, high school or home school. Junior division 11 to 14, Senior 15 to 18. Students who have started college are not eligible.'}},
 'money':{'ar':'مجاني بالكامل، مفيش رسوم اشتراك.','en':'Completely free, no entry fee.'},
 'coverage':{'ar':'جوايز كاش لكل الفئات: 1000 دولار Gold، و750 Silver، و500 Bronze، و250 Pearl، و100 Distinguished Honorable Mention، و50 Honorable Mention. مفيش سفر ومفيش منحة دراسة.',
             'en':'Cash awards in every category: $1,000 Gold, $750 Silver, $500 Bronze, $250 Pearl, $100 Distinguished Honorable Mention, $50 Honorable Mention. No travel and no study scholarship.'},
 'countries':['online'],'costs':['free'],
 'fields':[F('البلد','Country','أونلاين (Bow Seat، بوسطن، أمريكا).','Online (Bow Seat, Boston, USA).'),
   F('الديدلاين','Deadline','7 يونيو 2027، 11:59 مساءً بتوقيت الساحل الشرقي = 6:59 صباح 8 يونيو بتوقيت القاهرة.','7 June 2027, 11:59 pm Eastern = 6:59 am on 8 June in Cairo.'),
   F('الفلوس في سطر','Cost at a glance','مجاني بالكامل.','Completely free.'),
   F('المطلوب','What you need','عمل فني أو كتابة أو فيلم أو موسيقى أو أداء أو مالتيميديا، وسبع فئات. موضوع 2027 هو Nature of Truth عن التضليل البيئي.','An artwork, piece of writing, film, music, performance or multimedia piece, in seven categories. The 2027 theme is Nature of Truth, about environmental disinformation.'),
   F('تحذير','Heads up','ممنوع الذكاء الاصطناعي: "The use of AI-generators, like ChatGPT or DALL-E, is considered plagiarism." ولازم Adult Sponsor ببياناته.','No AI: "The use of AI-generators, like ChatGPT or DALL-E, is considered plagiarism." An adult sponsor with their details is required.'),
   F('الحالة','Status','مفتوح.','Open.')],
 'calendar':cal('2027-06-07','Blue Planet Awareness Contest','7 يونيو 2027، 11:59 مساءً EST = 6:59 صباح 8 يونيو بالقاهرة','7 June 2027, 11:59 pm EST = 6:59 am on 8 June in Cairo','2027-06-08T06:59:00+02:00'),
 'fit':{'suits':{'ar':'لو بتحب ترسم أو تكتب أو تعمل فيديو، والموضوع البيئي يهمك.','en':'If you like drawing, writing or making films, and environmental issues matter to you.'},
   'weighs':{'ar':'بيقيّموا العمل نفسه وأصالته، مش الدرجات.','en':'They judge the work itself and its originality, not grades.'},
   'step':{'ar':'اعمل عمل واحد عن حقيقة بيئية مزيفة شوفتها، واكتب جنبه مصدرك.','en':'Make one piece about a false environmental claim you have seen, and write your source next to it.'}},
 'timeline':{'opens':None,'deadline':{'ar':'7 يونيو 2027.','en':'7 June 2027.'},'decision':None}})
N.append({'number':39,'award':'prize','type':'competition','slug':'breakthrough-junior',
 'name':{'ar':'Breakthrough Junior Challenge','en':'Breakthrough Junior Challenge'},
 'url':'https://breakthroughjuniorchallenge.org/','status':'upcoming',
 'statusLabel':{'ar':'بيفتح 11 مايو 2027','en':'Opens 11 May 2027'},
 'eligibility':{'ageMin':13,'ageMax':18,'basis':'entry','source':'https://breakthroughjuniorchallenge.org/',
  'note':{'ar':'من 13 لـ18 سنة: لازم تكمل 13 يوم 11 مايو، ومتكونش 19 يوم 1 أكتوبر. الصفحة بتقول high school students، بس قواعد المسابقة بتحدد السن بس، فالأحسن تسألهم في إيميل قبل ما تصور.',
          'en':'Ages 13 to 18: you must be 13 by 11 May and not yet 19 by 1 October. The page says high-school students, but the rules set only the age, so email them before you film.'}},
 'money':{'ar':'مجاني، مفيش رسوم.','en':'Free, no fee.'},
 'coverage':{'ar':'منحة دراسية 250 ألف دولار للجامعة، و50 ألف للمدرس، و100 ألف لمعمل علوم في مدرستك. الجايزة للجامعة، مش كاش في إيدك، ومش بتغطي سفر.',
             'en':'A $250,000 post-secondary scholarship, $50,000 for your teacher and $100,000 for a science lab at your school. The prize is a scholarship, not cash in hand, and does not cover travel.'},
 'countries':['online'],'costs':['free'],
 'fields':[F('البلد','Country','أونلاين (Breakthrough Prize Foundation، أمريكا).','Online (Breakthrough Prize Foundation, USA).'),
   F('الديدلاين','Deadline','التسجيل بيفتح 11 مايو 2027، والتسليم 15 سبتمبر 2027، 11:59 مساءً بتوقيت الساحل الغربي = 9:59 صباح اليوم اللي بعده بالقاهرة. المواعيد دي بتتكرر كل سنة، ودورة 2026 قفلت.','Registration opens 11 May 2027; submission 15 September 2027, 11:59 pm Pacific = 9:59 am the next day in Cairo. These dates repeat yearly, and the 2026 cycle has closed.'),
   F('الفلوس في سطر','Cost at a glance','مجاني.','Free.'),
   F('المطلوب','What you need','فيديو علمي قصير بيشرح فكرة، ومراجعة فيديوهات ناس تانية مشاركة.','A short science video explaining an idea, plus reviewing other entrants’ videos.'),
   F('الحالة','Status','بيفتح 11 مايو 2027.','Opens 11 May 2027.')],
 'calendar':cal('2027-05-11','Breakthrough Junior Challenge','بيفتح 11 مايو 2027، والتسليم 15 سبتمبر 2027','Opens 11 May 2027; submission 15 September 2027'),
 'fit':{'suits':{'ar':'لو بتفهم فكرة علمية وتقدر تشرحها في 3 دقايق قدام كاميرا.','en':'If you understand a science idea and can explain it in three minutes on camera.'},
   'weighs':{'ar':'بيقيّموا الشرح والوضوح والخيال، مش الدرجات.','en':'They judge the explanation, clarity and imagination, not grades.'},
   'step':{'ar':'اختار فكرة من منهجك وصور 3 دقايق تشرحها من غير كلام محفوظ.','en':'Pick an idea from your curriculum and film three minutes explaining it without a script.'}},
 'timeline':{'opens':{'ar':'11 مايو 2027.','en':'11 May 2027.'},'deadline':{'ar':'15 سبتمبر 2027.','en':'15 September 2027.'},'decision':None}})
N.append({'number':40,'award':'full','type':'program','slug':'afs-stem-accelerators',
 'name':{'ar':'AFS Global STEM Accelerators','en':'AFS Global STEM Accelerators'},
 'url':'https://afs.org/global-stem/accelerators/','status':'tba',
 'eligibility':{'ageMin':15,'ageMax':17.5,'basis':'entry','source':'https://afs.org/global-stem/accelerators/',
  'note':{'ar':'بنات من 15 لـ17.5 سنة وقت بداية البرنامج، ومفيش شرط صف. الأرقام من آخر دورة منشورة، والدورة الجديدة لسه مش معلنة.',
          'en':'Girls aged 15 to 17.5 when the programme starts, with no grade requirement. The numbers come from the last published cycle; the new cycle is not announced.'}},
 'money':{'ar':'منحة كاملة، والبرنامج أونلاين من غير سفر.','en':'Full scholarship; the programme is online with no travel.'},
 'coverage':{'ar':'منحة كاملة 100%، و300 منحة. البرنامج أونلاين، فمفيش سفر ولا سكن.','en':'A full scholarship, with 300 places. The programme is online, so there is no travel or housing.'},
 'countries':['online'],'costs':['free'],
 'fields':[F('البلد','Country','أونلاين (AFS مع جامعة بنسلفانيا).','Online (AFS with the University of Pennsylvania).'),
   F('الديدلاين','Deadline','آخر دورة منشورة: التقديم من 13 فبراير لـ15 أبريل، والبرنامج من 30 مايو لـ30 أغسطس. دورة 2027 لسه مش معلنة.','Last published cycle: applications 13 February to 15 April, programme 30 May to 30 August. The 2027 cycle is not announced.'),
   F('الفلوس في سطر','Cost at a glance','منحة كاملة، مفيش رسوم على الطالب.','Full scholarship, no cost to the student.'),
   F('المطلوب','What you need','12 أسبوع أونلاين، حوالي 3–4 ساعات في الأسبوع، ومشروع اجتماعي بتعمله بنفسك.','Twelve online weeks, about three to four hours a week, and a social project you build yourself.'),
   F('الحالة','Status','الدورة الجديدة مش معلنة.','The new cycle is not announced.')],
 'calendar':{'date':None,'name':{'ar':'AFS Global STEM Accelerators','en':'AFS Global STEM Accelerators'},'text':{'ar':'الدورة الجديدة مش معلنة. آخر دورة: التقديم من 13 فبراير لـ15 أبريل.','en':'New cycle not announced. Last cycle: applications 13 February to 15 April.'},'status':{'ar':'مفتوح','en':'Open'}},
 'fit':{'suits':{'ar':'لو إنجليزيك كويس، وعايزة شهادة من جامعة بنسلفانيا من غير سفر ولا فلوس.','en':'If your English is solid and you want a University of Pennsylvania certificate with no travel and no cost.'},
   'weighs':{'ar':'بيختاروا بنات عندها اهتمام حقيقي بـ STEM ومشروع مجتمعي.','en':'They pick girls with a real interest in STEM and a community project.'},
   'step':{'ar':'اكتب مشروع اجتماعي واحد تقدري تعمليه في مدرستك، في صفحة.','en':'Write one page on a social project you could run in your school.'}},
 'timeline':{'opens':None,'deadline':{'ar':'الدورة الجديدة مش معلنة.','en':'New cycle not announced.'},'decision':None}})
N.append({'number':41,'award':'free','type':'program','slug':'experiment-digital',
 'name':{'ar':'The Experiment Digital — Leadership in STEM','en':'The Experiment Digital — Leadership in STEM'},
 'url':'https://www.experiment.org/apply/','status':'tba',
 'eligibility':{'ageMin':14,'ageMax':19,'basis':'entry','source':'https://www.experiment.org/apply/',
  'note':{'ar':'من 14 لـ19 سنة، ومفيش شرط صف. مصر مذكورة بالاسم في منطقة MENA المؤهلة. الأرقام من آخر دورة منشورة.',
          'en':'Ages 14 to 19, with no grade requirement. Egypt is named in the eligible MENA region. The numbers come from the last published cycle.'}},
 'money':{'ar':'مجاني بالكامل، والبرنامج أونلاين.','en':'Fully funded, and the programme is online.'},
 'coverage':{'ar':'"fully funded" — مجاني بالكامل. مفيش سفر، ومفيش سكن.','en':'"Fully funded". No travel and no housing.'},
 'countries':['online'],'costs':['free'],
 'fields':[F('البلد','Country','أونلاين (World Learning، أمريكا).','Online (World Learning, USA).'),
   F('الديدلاين','Deadline','آخر دورة على صفحتهم 2025، ومفيش مواعيد 2027 منشورة.','The last cycle on their page is 2025, and no 2027 dates are published.'),
   F('الفلوس في سطر','Cost at a glance','مجاني بالكامل.','Fully funded.'),
   F('المطلوب','What you need','6 أسابيع في الصيف، 2–4 ساعات في الأسبوع، وإنجليزي أساسي وإنترنت.','Six summer weeks, two to four hours a week, basic English and internet.'),
   F('الحالة','Status','الدورة الجديدة مش معلنة.','The new cycle is not announced.')],
 'calendar':{'date':None,'name':{'ar':'The Experiment Digital','en':'The Experiment Digital'},'text':{'ar':'الدورة الجديدة مش معلنة. آخر دورة منشورة 2025.','en':'New cycle not announced. The last published cycle was 2025.'},'status':{'ar':'مفتوح','en':'Open'}},
 'fit':{'suits':{'ar':'لو عايز تتعلم قيادة ومشروع STEM من غير سفر، وبإنجليزي أساسي.','en':'If you want leadership and a STEM project without travel, with basic English.'},
   'weighs':{'ar':'بيختاروا طلبة عندهم وقت يلتزموا بيه ومشروع مجتمعي.','en':'They pick students who can commit the time and have a community project.'},
   'step':{'ar':'اكتب مشروع STEM صغير تقدري تعمليه في مدرستك في 6 أسابيع.','en':'Write a small STEM project you could run in your school in six weeks.'}},
 'timeline':{'opens':None,'deadline':{'ar':'الدورة الجديدة مش معلنة.','en':'New cycle not announced.'},'decision':None}})
N.append({'number':42,'award':'free','type':'program','slug':'yyas',
 'name':{'ar':'Yale Young African Scholars (YYAS)','en':'Yale Young African Scholars (YYAS)'},
 'url':'https://africanscholars.yale.edu/admissions/how-apply','status':'open',
 'eligibility':{'ageMin':14,'ageMax':18,'basis':'entry','source':'https://africanscholars.yale.edu/admissions/how-apply',
  'note':{'ar':'من 14 لـ18 سنة يوم 15 يوليو 2027، ولازم تكون في الصف 10 أو 11 (أولى أو تانية ثانوي)، ومش في آخر سنة ثانوي. ومواطن أو مقيم دائم في دولة أفريقية وبتدرس فيها.',
          'en':'Aged 14 to 18 on 15 July 2027, in grade 10 or 11, and not in your final year of secondary school. A citizen or permanent resident of an African country, studying there.'}},
 'money':{'ar':'مجاني: "there is no tuition cost to participate in the Program. YYAS is free for all admitted students."','en':'Free: "there is no tuition cost to participate in the Program. YYAS is free for all admitted students."'},
 'coverage':{'ar':'مجاني بالكامل لكل اللي بيتقبلوا. ورشة أونلاين 6 أيام، وسوميت 9 أيام في رواندا.','en':'Free for everyone admitted: a six-day online workshop and a nine-day summit in Rwanda.'},
 'who':{'ar':'مواطن أو مقيم دائم في دولة أفريقية، وبتدرس فيها. مصر دولة أفريقية.','en':'A citizen or permanent resident of an African country, studying there. Egypt is an African country.'},
 'countries':['multiple'],'costs':['free'],
 'fields':[F('البلد','Country','أونلاين 6 أيام + سوميت في رواندا 9 أيام.','Six days online plus a nine-day summit in Rwanda.'),
   F('الديدلاين','Deadline','20 يناير 2027، 11:59 مساءً بتوقيت الساحل الشرقي = 6:59 صباح 21 يناير بتوقيت القاهرة.','20 January 2027, 11:59 pm Eastern = 6:59 am on 21 January in Cairo.'),
   F('الفلوس في سطر','Cost at a glance','مجاني بالكامل.','Free for everyone admitted.'),
   F('المطلوب','What you need','الورشة 15–20 يوليو 2027، والسوميت 7–15 أغسطس 2027.','The workshop runs 15 to 20 July 2027; the summit 7 to 15 August 2027.'),
   F('الحالة','Status','مفتوح.','Open.')],
 'calendar':cal('2027-01-20','Yale Young African Scholars','20 يناير 2027، 11:59 مساءً EST = 6:59 صباح 21 يناير بالقاهرة','20 January 2027, 11:59 pm EST = 6:59 am on 21 January in Cairo','2027-01-21T06:59:00+02:00'),
 'fit':{'suits':{'ar':'لو في أولى أو تانية ثانوي وعندك إنجليزي وتفكير في التقديم لجامعة برة.','en':'If you are in grade 10 or 11 with solid English and are thinking about university abroad.'},
   'weighs':{'ar':'بيختاروا طلبة عندهم دافع أكاديمي واضح.','en':'They pick students with clear academic drive.'},
   'step':{'ar':'اكتب صفحة عن نشاط عملته في مدرستك وإيه اللي اتعلمته منه.','en':'Write one page about an activity you ran at school and what you learned from it.'}},
 'timeline':{'opens':{'ar':'الدورة العادية بتبدأ بعد قفل Early Action في 20 أكتوبر 2026.','en':'Regular decision opens after the Early Action deadline of 20 October 2026.'},'deadline':{'ar':'20 يناير 2027.','en':'20 January 2027.'},'decision':None}})
N.append({'number':43,'award':'prize','type':'competition','slug':'blue-ocean',
 'name':{'ar':'Blue Ocean Student Entrepreneur Competition','en':'Blue Ocean Student Entrepreneur Competition'},
 'url':'https://blueoceancompetition.org/register/','status':'open',
 'eligibility':{'ageMin':14,'ageMax':18,'basis':'entry','source':'https://blueoceancompetition.org/register/',
  'note':{'ar':'طالب ثانوي وقت التسجيل. ولو بتتعلم في البيت، من 14 لـ18 سنة. إعدادي مش داخل في وصفهم، فتنفع من أولى ثانوي.',
          'en':'A high-school student when registering. If you are home schooled, ages 14 to 18. Preparatory stage is not covered by their wording, so it starts at grade 10.'}},
 'money':{'ar':'مجاني: "The competition is completely free."','en':'Free: "The competition is completely free."'},
 'coverage':{'ar':'جوايز 1000 و750 و500 دولار، وPopular Choice 750 دولار، و6 جوايز إقليمية 500 دولار منها أفريقيا والشرق الأوسط.',
             'en':'Prizes of $1,000, $750 and $500, a $750 Popular Choice award, and six regional prizes of $500, including Africa and the Middle East.'},
 'countries':['online'],'costs':['free'],
 'fields':[F('البلد','Country','أونلاين، عالمي.','Online, worldwide.'),
   F('الديدلاين','Deadline','21 فبراير 2027، منتصف الليل بتوقيت القاهرة.','21 February 2027, midnight Cairo time.'),
   F('الفلوس في سطر','Cost at a glance','مجاني.','Free.'),
   F('المطلوب','What you need','كورس مجاني صغير + فيديو بيزنس 5 دقايق. فردي أو فريق لحد 5، وكل واحد في الفريق بيسجل لوحده.','A short free course plus a five-minute business video. Alone or in a team of up to five, and each member registers separately.'),
   F('الحالة','Status','مفتوح.','Open.')],
 'calendar':cal('2027-02-21','Blue Ocean','21 فبراير 2027، منتصف الليل بتوقيت القاهرة','21 February 2027, midnight Cairo time','2027-02-21T23:59:00+02:00'),
 'fit':{'suits':{'ar':'لو عندك فكرة مشروع بيحل مشكلة في البحر أو البيئة، وتقدر تعرضها في 5 دقايق.','en':'If you have a venture idea that helps the ocean or the environment and can pitch it in five minutes.'},
   'weighs':{'ar':'بيقيّموا الفكرة والجدوى والعرض، مش الدرجات.','en':'They judge the idea, its viability and the pitch, not grades.'},
   'step':{'ar':'اكتب فكرة في صفحة: المشكلة البحرية، الحل، ومين هيدفع.','en':'Write a one-page idea: the ocean problem, the solution and who pays.'}},
 'timeline':{'opens':None,'deadline':{'ar':'21 فبراير 2027.','en':'21 February 2027.'},'decision':None}})
d['institutions'].extend(N)
for it in d['institutions']:
    if it['slug']=='techgirls':
        it['status']='tba'; it['award']='unpublished'
        it['coverage']={'ar':'صفحة البرنامج مش ناشرة قائمة بالتغطية، فمفيش تأكيد إنها كاملة.','en':'The programme page does not publish a coverage list, so a full award is not confirmed.'}
        it['calendar']={'date':None,'name':it['calendar']['name'],'text':{'ar':'الدورة الجديدة مش معلنة. صفحة الوزارة بتقول التقديم من نوفمبر لـيناير كل سنة، وصفحة البرنامج لسه بتقول دورة 2026 مقفولة.','en':'New cycle not announced. The State Department page says applications run November to January each year; the programme page still shows the 2026 cycle as closed.'},'status':{'ar':'مفتوح','en':'Open'}}
        it['fields'].append(F('تحذير','Heads up','ممنوع الذكاء الاصطناعي: "Candidates are prohibited from using any artificial intelligence (AI) tool, including but not limited to ChatGPT, to aid in their written responses."','No AI: "Candidates are prohibited from using any artificial intelligence (AI) tool, including but not limited to ChatGPT, to aid in their written responses."'))
    if it['slug']=='yes-egypt':
        it['status']='tba'
        it['calendar']={'date':None,'name':it['calendar']['name'],'text':{'ar':'الدورة الجديدة مش معلنة. آخر دورة سفرها يناير 2027، يعني التقديم عليها قفل.','en':'New cycle not announced. The last cycle travelled in January 2027, so its applications are closed.'},'status':{'ar':'مفتوح','en':'Open'}}
        it['coverage']={'ar':'مغطى بالكامل: تذاكر الطيران ذهاب وعودة، وتوجيه ما قبل السفر، والسكن مع عيلة، ومصروف شهري بسيط، والتأمين الصحي، ومصاريف الأنشطة. مش مغطى: الباسبور، والفحوصات والتطعيمات، ومصروف الجيب الزيادة.','en':'Fully covered: round-trip airfare, pre-departure orientation, host family, a modest monthly stipend, health insurance and programme activities. Not covered: passport, medical examinations and immunisations, extra pocket money.'}
d['rejected']=[
 {'name':'International Essay Contest for Young People (Goi Peace Foundation)','reason':{'ar':'اتلغت خلاص: "we are hereby ending the International Essay Contest for Young People, with 2024 being the final year of the program."','en':'Ended: "we are hereby ending the International Essay Contest for Young People, with 2024 being the final year of the program."'}},
 {'name':'English Access Microscholarship (AMIDEAST مصر)','reason':{'ar':'مجانية لـ13–20 سنة، بس مقفولة دلوقتي: "We are not currently accepting applications."','en':'Free for ages 13 to 20, but closed right now: "We are not currently accepting applications."'}},
 {'name':'African Science Academy (غانا)','reason':{'ar':'منحها حسب دخل الأسرة مش مضمونة: "Means-tested scholarships and bursaries are available to all students"، والرسوم مش متنازل عنها لكل حد.','en':'Its awards are means-tested, not guaranteed: "Means-tested scholarships and bursaries are available to all students", and fees are not waived for everyone.'}},
 {'name':'Yale Young Global Scholars (YYGS)','reason':{'ar':'فيها مصاريف، والمساعدة المالية مش مضمونة لكل حد.','en':'It has fees, and financial aid is not guaranteed for everyone.'}},
 {'name':'Rise (Schmidt Futures + Rhodes Trust)','reason':{'ar':'مفيش مواعيد دورة 2027 على الموقع الرسمي، والمساعدة فيها need-based مش مضمونة.','en':'No 2027 dates on the official site, and its help is need-based, not guaranteed.'}},
 {'name':'Zayed Sustainability Prize — Global High Schools','reason':{'ar':'المدرسة هي اللي بتقدم، مش الطالب.','en':'The school applies, not the student.'}},
 {'name':'UWC (لجنة مصر الوطنية)','reason':{'ar':'ميعاد التقديم في نوفمبر عدّى، والدورة الجاية نوفمبر 2027.','en':'The November application window has passed; the next is November 2027.'}},
 {'name':'Kode With Klossy / Girls Who Code / Congressional App Challenge','reason':{'ar':'أمريكا بس.','en':'United States only.'}}]
SRC={
 'blue-planet-awareness':('«This is an international Contest and is open to students ages 11-18 who are enrolled in middle school or high school (or the homeschool equivalent) worldwide.»','«Students ages 11-14 may enter the Junior Division. Students ages 15-18 may enter the Senior Division.»','«All submissions must be received by June 7, 2027, at 11:59 PM Eastern Time (ET).»','«Cash awards are presented to winners in all of the categories at both the Junior and Senior Division levels.»'),
 'breakthrough-junior':('«individuals between the ages of 13 and 18 may participate.»','صفحتهم مش ناشرة شرط صف، ومكتوب high-school students بس.','«Application Submission Deadline September 15 ... 11:59 PM Pacific Daylight Time»','«$250,000 Post-secondary scholarship» + «$50,000 Prize for your teacher» + «$100,000 Breakthrough Science Lab»'),
 'afs-stem-accelerators':('«Over 12 weeks, girls worldwide (ages 15-17.5) engage in a hands-on curriculum»','صفحتهم مش ناشرة شرط صف.','«13 February, 2026: Application opens» و «15 April, 2026: Application closes»','«An extraordinary, full scholarship program» و «The program is available only via scholarship award.»'),
 'experiment-digital':('«Are between the ages of 14–19 years old»','صفحتهم مش ناشرة شرط صف.','مفيش مواعيد 2027 منشورة؛ آخر دورة على الصفحة 2025.','«This fully funded six-week summer virtual experience»'),
 'yyas':('«You must be between the ages of 14-18 years old on the first day of the program (July 15) in 2027»','«You must be a current 10th or 11th grade student (or the international equivalents).»','«Application Deadline | 11:59 PM ET on 20 January 2027»','«there is no tuition cost to participate in the Program. YYAS is free for all admitted students.»'),
 'blue-ocean':('«open to students around the world who are at the high school or equivalent pre-university level»','«If you\u2019re homeschooled, you\u2019re welcome too. You can compete if you\u2019re between 14 and 18 years old.»','«Submit your pitch by February 21, 2027 at midnight in the time zone where you are located.»','«The competition is completely free.»'),
}
for slug,(a,gr,dl,mo) in SRC.items():
    src[slug]={'age':a,'grades':gr,'deadline':dl,'money':mo,'changed':{'ar':'','en':''}}
src['techgirls']['money']='صفحة البرنامج مش ناشرة قائمة تغطية.'
src['yes-egypt']['money']='«The YES program provides: round-trip airfare from your home country to the United States; the cost of a Pre-Departure Orientation; placement with a U.S. host family; a modest monthly stipend; health insurance; and the cost of program activities and materials.»'
json.dump(d,open('data.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
json.dump(src,open('sources.json','w',encoding='utf-8'),ensure_ascii=False,indent=1)
print('added',len(N))
