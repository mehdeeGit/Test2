#!/usr/bin/env python3
# Adds the Awraqi notice to _privacy/build.mjs and awraqi_updated to config.json. Idempotent. Usage: patch_privacy.py <site-root>
import sys, os, json, re
R = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
p = os.path.join(R, '_privacy/build.mjs'); s = open(p, encoding='utf-8').read()
block = open(os.path.join(HERE, 'privacy-block.mjs'), encoding='utf-8').read()
if 'const AWRAQI' in s:  # already there: refresh the notice text from privacy-block.mjs
    i = s.index('// ---- /privacy/awraqi/'); j = s.index('\nconst out = (rel, html)', i)
    s = s[:i] + block + s[j:]; open(p, 'w', encoding='utf-8').write(s)
if 'const AWRAQI' not in s:
    s = s.replace("\nconst out = (rel, html)", "\n" + block + "\nconst out = (rel, html)", 1)
    # anchors that survive other apps being added beside Awraqi (e.g. Tanbih): the end of the date-key list and the xZak word
    s = re.sub(r"('zakati_updated'[^\]]*)\]\) if \(!/", lambda m: m.group(1) + ", 'awraqi_updated']) if (!/", s, count=1)
    s = re.sub(r"(xZak: '(?:Zakati|زكاتي)')", lambda m: m.group(1) + (", xAwr: 'أوراقي'" if 'زكاتي' in m.group(1) else ", xAwr: 'Awraqi'"), s)
    s = s.replace('<li><a href="/privacy/zakati/">Zakati privacy notice</a></li>', '<li><a href="/privacy/zakati/">Zakati privacy notice</a></li><li><a href="/privacy/awraqi/">Awraqi privacy notice</a></li>', 1)
    s = s.replace('<li><a href="/privacy/zakati/?lang=ar">إشعار الخصوصية في زكاتي</a></li>', '<li><a href="/privacy/zakati/?lang=ar">إشعار الخصوصية في زكاتي</a></li><li><a href="/privacy/awraqi/?lang=ar">إشعار الخصوصية في أوراقي</a></li>', 1)
    s = s.replace('<li><a href="/privacy/zakati/?lang=fr">Politique de confidentialité de Zakati</a></li>', '<li><a href="/privacy/zakati/?lang=fr">Politique de confidentialité de Zakati</a></li><li><a href="/privacy/awraqi/?lang=fr">Politique de confidentialité d’Awraqi</a></li>', 1)
    s = s.rstrip('\n') + "\nout('privacy/awraqi/index.html', page('privacy/awraqi/', '<a href=\"/privacy/\" data-t=\"privacy\">Privacy</a> / <span data-t=\"xAwr\">Awraqi</span>', AWRAQI, 'awraqi_updated'));\n"
    for need in ("'awraqi_updated'])", "xAwr: 'أوراقي'", 'href="/privacy/awraqi/">', 'privacy/awraqi/?lang=ar', 'privacy/awraqi/?lang=fr'):
        assert need in s, need
    open(p, 'w', encoding='utf-8').write(s)
c = os.path.join(R, '_privacy/config.json'); t = open(c, encoding='utf-8').read()
if '"awraqi_updated"' not in t:
    t = t.replace('  "reply_days"', '  "awraqi_updated": "2026-12-22",\n  "reply_days"', 1); json.loads(t); open(c, 'w', encoding='utf-8').write(t)
print('privacy patched')
