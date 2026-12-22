#!/usr/bin/env python3
# Adds Awraqi to the /work/ page sources (_studio/build.mjs, copy.json, extra.json) by small text insertions, so the
# files keep their layout. Idempotent. Usage: patch_studio.py <site-root>
import sys, json, re
R = sys.argv[1]
b = R + '/_studio/build.mjs'; s = open(b, encoding='utf-8').read()
if 'awraqi:' not in s:
    a = "lgk: 'work_langs_zakati' },\n"; assert a in s
    s = s.replace(a, a + "    awraqi: { name: 'Awraqi', nk: 'xAwr', icon: '/solutions/family/awraqi/icon.svg', try: '/solutions/family/awraqi/app/', page: '/solutions/family/awraqi/', free: 1, isNew: 1, lgk: 'work_langs_awraqi' },\n", 1)
    open(b, 'w', encoding='utf-8').write(s)
c = R + '/_studio/copy.json'; s = open(c, encoding='utf-8').read()
if '"awraqi"' not in s:
    W = {'en': 'A private safe for Algerians abroad: the camera reads your passport, reminders come before anything expires, a scanner makes clean PDFs and every consular procedure links to its official source. Encrypted on your phone.',
         'ar': 'خزنة خاصة للجزائريين في الخارج: تقرأ الكاميرا جواز سفرك، وتصلك التذكيرات قبل انتهاء أي وثيقة، ويصنع الماسح ملفات PDF نظيفة، وكل إجراء قنصلي مرتبط بمصدره الرسمي. مشفّر على هاتفك.',
         'fr': 'Un coffre privé pour les Algériens de l’étranger : l’appareil photo lit votre passeport, les rappels arrivent avant chaque expiration, le scanner fait des PDF nets et chaque démarche consulaire renvoie à sa source officielle. Chiffré sur votre téléphone.'}
    lines = s.split('\n'); n = 0
    for i, l in enumerate(lines):
        m = re.match(r'^(\s*)"zakati": "(.*)",?$', l)
        if m and not l.rstrip().endswith('['):
            lang = 'ar' if re.search('[\u0600-\u06FF]', m.group(2)) else ('fr' if 'calculateur' in m.group(2) else 'en')
            if not l.endswith(','): lines[i] = l + ','
            lines.insert(i + 1, m.group(1) + '"awraqi": ' + json.dumps(W[lang], ensure_ascii=False) + (',' if l.endswith(',') else '')); n += 1
            break
    s = '\n'.join(lines)
    # the other two languages
    for _ in range(2):
        lines = s.split('\n')
        for i, l in enumerate(lines):
            m = re.match(r'^(\s*)"zakati": "(.*)",?$', l)
            if m and '"awraqi"' not in lines[i + 1]:
                lang = 'ar' if re.search('[\u0600-\u06FF]', m.group(2)) else ('fr' if 'calculateur' in m.group(2) else 'en')
                if not l.endswith(','): lines[i] = l + ','
                lines.insert(i + 1, m.group(1) + '"awraqi": ' + json.dumps(W[lang], ensure_ascii=False) + (',' if l.endswith(',') else '')); n += 1
                break
        s = '\n'.join(lines)
    assert n == 3, n
    s2 = re.sub(r'("everyday": \[\n(?:\s*"[a-z_]+",\n)*\s*"zakati")', r'\1,\n        "awraqi"', s, count=1); assert s2 != s; s = s2
    json.loads(s); open(c, 'w', encoding='utf-8').write(s)
x = R + '/_studio/extra.json'; s = open(x, encoding='utf-8').read()
if 'work_langs_awraqi' not in s:
    for old, new in (('"xZak": "Zakati", "work_langs_zakati": "11, including العربية, English and Français"', '"xAwr": "Awraqi", "work_langs_awraqi": "العربية, Français, English"'),
                     ('"xZak": "زكاتي", "work_langs_zakati": "11، منها العربية والإنجليزية والفرنسية"', '"xAwr": "أوراقي", "work_langs_awraqi": "العربية والفرنسية والإنجليزية"'),
                     ('"xZak": "Zakati", "work_langs_zakati": "11, dont العربية, English et Français"', '"xAwr": "Awraqi", "work_langs_awraqi": "العربية, Français, English"')):
        assert old in s, old; s = s.replace(old, old + ', ' + new, 1)
    json.loads(s); open(x, 'w', encoding='utf-8').write(s)
print('studio patched')
