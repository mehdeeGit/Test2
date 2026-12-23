// Builds the studio pages /services/, /process/, /start/ and /work/ (EN, AR, FR) from:
//   _studio/copy.json   AuressGrowth's copy (as written; do not edit terms here)
//   _studio/terms.json  THE ONE PLACE for the services terms and the WhatsApp number (overrides copy.json)
//   _studio/extra.json  small interface words (breadcrumbs, buttons, demo labels)
// The header menu, its translations and the footer come from solutions/family/index.html, so every page shares one menu.
// Usage: node _studio/build.mjs      (no dependencies; writes the four index.html files; commit them)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const rd = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const COPY = JSON.parse(rd('_studio/copy.json')), TERMS = JSON.parse(rd('_studio/terms.json')), EXTRA = JSON.parse(rd('_studio/extra.json'));
const LANGS = ['en', 'ar', 'fr'], ORIGIN = 'https://auresslabs.com';
const WA = String(TERMS.config.whatsapp || '').replace(/\D/g, '');
if (WA && !/^\d{8,15}$/.test(WA)) throw new Error('terms.json config.whatsapp must be 8 to 15 digits, international format');

// ---- copy: flatten, then apply the terms (same key, all three languages) ----
const flat = (o, p = '', r = {}) => { for (const [k, v] of Object.entries(o)) { if (k.startsWith('_')) continue; if (v && typeof v === 'object') flat(v, p + k + '.', r); else r[p + k] = v; } return r; };
const T = {}; // T[page][lang][key]
for (const pg of ['services', 'process', 'start', 'work']) { T[pg] = {}; for (const l of LANGS) T[pg][l] = Object.assign(flat(COPY[pg][l]), EXTRA[l]); }
for (const [key, v] of Object.entries(TERMS.copy)) { const [pg, ...k] = key.split('.'); for (const l of LANGS) { if (typeof v[l] !== 'string') throw new Error('terms.json ' + key + ' has no ' + l); if (!(k.join('.') in T[pg][l])) throw new Error('terms.json ' + key + ' is not a copy key'); T[pg][l][k.join('.')] = v[l]; } }
// AuressQA: also plural and French spellings (riyals, rials), "QR1500", other currencies, "pour cent", and Arabic digits with the Arabic percent sign
const PRICE = /\b(QAR|QR|riyals?|rials?|USD|EUR|GBP|dollars?|euros?)\b|\bQR\s?\d|ر\.ق|ريال|[€$£]\s?[\d٠-٩]|[\d٠-٩]+\s?(%|٪)|٪|pour\s?cent|بالمئة|في المئة|بالمائة/i;
for (const pg in T) for (const l of LANGS) for (const [k, v] of Object.entries(T[pg][l])) if (typeof v === 'string' && PRICE.test(v)) throw new Error('A price or percentage in ' + pg + '.' + l + '.' + k + ': prices never go on a page');

// ---- the shared menu and footer, from the family page ----
const FAM = rd('solutions/family/index.html');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('family page: ' + a + ' not found'); return s.slice(i, j + b.length); };
const HEADER = cut(FAM, '<header>', '</header>'), FOOTER = cut(FAM, '<footer>', '</footer>');
const N = JSON.parse(/const N=(\{.*?\});\n/.exec(FAM)[1]);
if (!HEADER.includes('href="/services/"')) throw new Error('family page menu has no Services link yet');
for (const l of ['ar', 'fr']) { if (!N[l].xServices) throw new Error('family page N has no xServices for ' + l); }

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const js = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

function page({ slug, t, jsonld, main, css = '', script = '' }) {
  const en = t.en, url = ORIGIN + '/' + slug + '/';
  const D = {}; for (const l of ['ar', 'fr']) D[l] = Object.assign({ title: t[l].seo_title, desc: t[l].seo_description }, t[l]);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(en.seo_title)}</title><meta name="description" content="${esc(en.seo_description)}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${url}"><link rel="alternate" hreflang="ar" href="${url}?lang=ar"><link rel="alternate" hreflang="fr" href="${url}?lang=fr"><link rel="alternate" hreflang="x-default" href="${url}">
<meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(en.seo_title)}"><meta property="og:description" content="${esc(en.seo_description)}"><meta property="og:site_name" content="Auress Labs">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;600;700;800&family=IBM+Plex+Sans+Arabic:wght@400;600;700&display=optional" rel="stylesheet"><link rel="stylesheet" href="/s.css">
<style>
[hidden]{display:none!important}
[dir=rtl] body{font-family:"IBM Plex Sans Arabic",var(--f)}
[dir=rtl] .hero::before{right:auto;left:-200px}[dir=rtl] .mm{left:auto;right:0}
@media(min-width:901px){.dd .mm:not(.two){grid-template-columns:repeat(4,minmax(0,1fr));min-width:780px}}
@media(min-width:901px) and (max-width:1180px){nav.m{margin-inline-start:4px}.dd>button,nav.m>a{padding:10px 8px;font-size:14px}header .w{gap:12px}}
.langs{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px}.langs a{min-height:48px;min-width:48px;display:inline-grid;place-items:center;padding:0 14px;border:1px solid var(--line);border-radius:999px;text-decoration:none;font-weight:700;background:var(--bg2)}.langs a[aria-current=true]{background:var(--acc);border-color:var(--acc);color:#fff}
@media(prefers-color-scheme:dark){.langs a[aria-current=true]{color:#14110F}}
.fg a,.crumb a,.mm a{min-height:24px}.crumb a{text-decoration:underline;text-underline-offset:3px}.fb{color:var(--ink2)!important}.fg h3{margin:0 0 12px;font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink2)}
.more{display:inline-flex;align-items:center;min-height:48px}
.honest{border-inline-start:4px solid var(--acc);background:var(--bg2);border-radius:16px;padding:22px 24px;max-width:820px}.honest h2{font-size:22px;letter-spacing:-.01em}.honest p{margin:8px 0 0;color:var(--ink2)}
.btn.sec{border-color:var(--ink);color:var(--ink);background:transparent}
.tag{display:inline-block;font-size:12.5px;font-weight:700;border:1px solid var(--line);border-radius:999px;padding:2px 10px;color:var(--ink2);background:var(--bg)}
.tag.acc{border-color:var(--acc);color:#A3461A}@media(prefers-color-scheme:dark){.tag.acc{color:var(--acc)}}
section{padding:64px 0}.hero{padding:64px 0 40px}
h1{font-size:clamp(34px,5.6vw,64px)}h2{font-size:clamp(26px,3.4vw,38px)}
.lead2{color:var(--ink2);font-size:18px;max-width:720px;margin:12px 0 0}
.skip{position:absolute;inset-inline-start:12px;top:-200px;z-index:100;display:inline-flex;align-items:center;min-height:48px;padding:0 18px;border-radius:12px;background:var(--ink);color:var(--bg);font-weight:700;text-decoration:none}.skip:focus{top:11px}#main:focus{outline:none}
.cta{margin-top:8px}.cta h2{color:inherit}
@media(max-width:620px){section{padding:44px 0}.hero{padding:40px 0 24px}.cta{padding:36px 24px;border-radius:24px}.c{padding:20px}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important;animation:none!important}}
${css}
</style>
<script type="application/ld+json">${js(jsonld)}</script>
</head><body><a class="skip" href="#main" data-t="skip">${esc(en.skip)}</a>
${HEADER}<main id="main" tabindex="-1">
<section class="hero"><div class="w"><div class="crumb"><a href="/" data-t="home">${esc(en.home)}</a> / <span data-t="crumb_${slug}">${esc(en['crumb_' + slug])}</span></div>
<div class="langs" role="group" aria-label="${esc(en.lang_group)}"><a href="?lang=ar" data-l="ar" lang="ar" hreflang="ar">العربية</a><a href="?lang=en" data-l="en" lang="en" hreflang="en" aria-current="true">English</a><a href="?lang=fr" data-l="fr" lang="fr" hreflang="fr">Français</a></div>
${main}
</main>${FOOTER}
<script>
document.querySelectorAll('.dd>button').forEach(b=>b.addEventListener('click',e=>{e.stopPropagation();const d=b.parentElement,o=!d.classList.contains('o');document.querySelectorAll('.dd').forEach(x=>{x.classList.remove('o');x.firstElementChild.setAttribute('aria-expanded','false')});if(o){d.classList.add('o');b.setAttribute('aria-expanded','true')}}));
const ddClose=()=>document.querySelectorAll('.dd').forEach(x=>{x.classList.remove('o');x.firstElementChild.setAttribute('aria-expanded','false')});
document.addEventListener('click',ddClose);
document.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const o=document.querySelector('.dd.o');if(o){ddClose();o.firstElementChild.focus();return}if(nv.classList.contains('o')){setM(false);bg.focus()}});
const ML={o:'Open menu',c:'Close menu'};const bg=document.getElementById('bg'),nv=document.getElementById('nav');const setM=o=>{nv.classList.toggle('o',o);bg.setAttribute('aria-expanded',o);bg.textContent=o?'✕':'☰';bg.setAttribute('aria-label',o?ML.c:ML.o);document.body.style.overflow=o?'hidden':''};bg.onclick=e=>{e.stopPropagation();setM(!nv.classList.contains('o'))};nv.addEventListener('click',e=>{e.stopPropagation();if(e.target.closest('a'))setM(false)});document.addEventListener('click',()=>setM(false));
const D=${js(D)};
const N=${js(N)};
const hasL=k=>Object.prototype.hasOwnProperty.call(D,k);let l=new URLSearchParams(location.search).get('lang');if(!hasL(l)&&l!=='en'){l=(navigator.language||'').slice(0,2);if(!hasL(l))l='en'}
const LANG=l,TX=Object.assign({},${js(t.en)},hasL(l)?Object.assign({},N[l],D[l]):{});
document.querySelectorAll('.langs a').forEach(a=>a.setAttribute('aria-current',a.dataset.l===l?'true':'false'));
// links to the contact form, the other studio pages and the category pages keep the language
document.querySelectorAll('a[href^="/contact/"],a[href^="/services/"],a[href^="/process/"],a[href^="/start/"],a[href^="/work/"],a[href^="/privacy/"],a[href^="/solutions/accessibility/"],a[href^="/solutions/family/"],a[href^="/solutions/communities/"],a[href^="/b/"],a[href^="/s/"]').forEach(a=>{if(a.hasAttribute('data-app')||a.closest('.langs'))return;const u=new URL(a.href);if(l!=='en'||u.searchParams.has('lang')){u.searchParams.set('lang',l);a.href=u.pathname+u.search+u.hash}});
if(hasL(l)){const d=TX;ML.o=d.xOpen;ML.c=d.xClose;bg.setAttribute('aria-label',d.xOpen);
document.querySelectorAll('[data-ta]').forEach(e=>{const p=e.dataset.ta.split(':'),v=d[p[1]];if(v!=null)e.setAttribute(p[0],v)});document.documentElement.lang=l;if(l==='ar')document.documentElement.dir='rtl';document.title=d.title;
const md=document.querySelector('meta[name=description]');if(md)md.setAttribute('content',d.desc);const cn=document.querySelector('link[rel=canonical]');if(cn)cn.href=cn.href.split('?')[0]+'?lang='+l;
document.querySelectorAll('[data-t]').forEach(e=>{const v=d[e.dataset.t];if(v==null)return;e.textContent=v})}
${script}
</script></body></html>
`;
}
const tAll = (pg) => ({ en: T[pg].en, ar: T[pg].ar, fr: T[pg].fr });
// one translatable element: <tag data-t="key">English</tag>
const tx = (t, key, tag = 'span', attrs = '') => { if (!(key in t)) throw new Error('missing copy key ' + key); return `<${tag}${attrs ? ' ' + attrs : ''} data-t="${key}">${esc(t[key])}</${tag}>`; };
const PROVIDER = { '@type': 'Organization', name: 'Auress Labs', url: ORIGIN + '/', address: { '@type': 'PostalAddress', addressLocality: 'Doha', addressCountry: 'QA' } };
const QATAR = { '@type': 'Country', name: 'Qatar' };
const crumbs = (name, slug) => ({ '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN + '/' }, { '@type': 'ListItem', position: 2, name, item: ORIGIN + '/' + slug + '/' }] });

// ================= /services/ =================
{
  const t = T.services.en, s = (k, tag, a) => tx(t, k, tag, a);
  const line = (L, need, extra = '') => `<article class="c line" aria-labelledby="t-${L}">${L === 'C' ? `<p><span class="tag acc" data-t="C_badge">${esc(t.C_badge)}</span></p>` : ''}<h3 id="t-${L}" data-t="${L}_title">${esc(t[L + '_title'])}</h3>
${s(L + '_summary', 'p', 'class="sum"')}${s(L + '_body', 'p')}${extra}${t[L + '_for'] ? s(L + '_for', 'p', 'class="for"') : ''}${t[L + '_time'] ? s(L + '_time', 'p', 'class="time"') : ''}${L === 'D' ? s('D_note', 'p', 'class="time"') : ''}
<a class="btn ${L === 'C' ? 'sec' : 'bp'}" href="/start/?need=${need}" data-t="${L}_cta">${esc(t[L + '_cta'])}</a></article>`;
  const main = `<span class="k" data-t="k_services">${esc(t.k_services)}</span>${s('h1', 'h1')}${s('lead', 'p', 'class="l1"')}
<div class="cr"><a class="btn bp" href="/start/" data-t="cta_primary">${esc(t.cta_primary)}</a><a class="btn sec" href="/work/" data-t="cta_secondary">${esc(t.cta_secondary)}</a></div></div></section>
<section style="padding-top:0"><div class="w"><div class="honest">${s('honest_title', 'h2')}${s('honest_body', 'p')}</div></div></section>
<section style="padding-top:0"><div class="w"><div class="sh">${s('lines_title', 'h2')}</div><div class="g2 lines">
${line('A', 'brand_app', `<p class="demos"><a href="/b/demo-salon"><span data-t="demo_mawid">${esc(t.demo_mawid)}</span> →</a><a href="/s/demo-shop"><span data-t="demo_souq">${esc(t.demo_souq)}</span> →</a></p>`)}
${line('B', 'website', s('B_hosting', 'p'))}
${line('D', 'care')}
${line('C', 'custom_app')}
</div></div></section>
<section style="padding-top:0"><div class="w"><div class="sh">${s('promise_title', 'h2')}</div><ul class="prom">${[1, 2, 3, 4].map((i) => `<li>${s('promise_' + i)}</li>`).join('')}</ul>
<p style="margin-top:18px"><a class="more" href="/process/"><span data-t="see_process">${esc(t.see_process)}</span>&nbsp;→</a></p></div></section>
<section style="padding-top:0"><div class="w"><div class="honest no">${s('no_title', 'h2')}${s('no_body', 'p')}</div></div></section>
<section style="padding-top:0"><div class="w"><div class="cta"><div>${s('final_title', 'h2')}${s('final_body', 'p')}</div><a class="btn" href="/start/" data-t="final_cta">${esc(t.final_cta)}</a></div></div></section>`;
  const svc = (L, type) => ({ '@type': 'Service', '@id': ORIGIN + '/services/#' + L, name: t[L + '_title'], serviceType: type, description: t[L + '_summary'] + ' ' + t[L + '_body'], provider: { '@id': ORIGIN + '/#org' }, areaServed: QATAR, availableLanguage: ['ar', 'en', 'fr'], url: ORIGIN + '/services/' });
  const jsonld = { '@context': 'https://schema.org', '@graph': [Object.assign({ '@id': ORIGIN + '/#org' }, PROVIDER),
    { '@type': 'WebPage', name: t.seo_title, url: ORIGIN + '/services/', description: t.seo_description, inLanguage: ['en', 'ar', 'fr'] }, crumbs('Services', 'services'),
    svc('A', 'Branded booking, shop and invoice apps'), svc('B', 'Business website design'), svc('D', 'Website and app care plan'), svc('C', 'Custom web app development')] };
  const css = `.lines .line{gap:10px}.line h3{font-size:22px}.line .sum{color:var(--ink);font-weight:600;font-size:16px}.line .for,.line .time{font-size:14.5px}.line .btn{margin-top:auto;align-self:flex-start}
.demos{display:flex;flex-wrap:wrap;gap:4px 18px}.demos a{display:inline-flex;align-items:center;min-height:48px;font-weight:700;color:var(--acc);text-decoration:underline;text-underline-offset:3px}
.prom{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:1fr 1fr;gap:12px}.prom li{background:var(--bg2);border:1px solid var(--line);border-radius:16px;padding:16px 18px 16px 48px;position:relative;font-weight:600}
.prom li::before{content:"✓";position:absolute;inset-inline-start:18px;top:15px;color:var(--acc);font-weight:800}[dir=rtl] .prom li{padding:16px 48px 16px 18px}
@media(max-width:620px){.prom{grid-template-columns:1fr}}`;
  fs.mkdirSync(path.join(ROOT, 'services'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'services/index.html'), page({ slug: 'services', t: tAll('services'), jsonld, main, css }));
}

// ================= /process/ =================
{
  const t = T.process.en, s = (k, tag, a) => tx(t, k, tag, a);
  const steps = [1, 2, 3, 4, 5, 6, 7].map((i) => `<li class="c">${s('s' + i + '_title', 'h3')}${s('s' + i + '_body', 'p')}</li>`).join('');
  const list = (pre, n) => `<ul class="ticks">${Array.from({ length: n }, (_, i) => `<li>${s(pre + (i + 1))}</li>`).join('')}</ul>`;
  const main = `<span class="k" data-t="k_process">${esc(t.k_process)}</span>${s('h1', 'h1')}${s('lead', 'p', 'class="l1"')}
<div class="cr"><a class="btn bp" href="/start/" data-t="cta">${esc(t.cta)}</a></div></div></section>
<section style="padding-top:0"><div class="w"><div class="sh">${s('steps_title', 'h2')}</div><ol class="steps">${steps}</ol></div></section>
<section style="padding-top:0"><div class="w"><div class="sh">${s('timeline_title', 'h2')}${s('timeline_note', 'p')}</div><ul class="ticks tl">${['A', 'B', 'C', 'D'].map((k) => `<li>${s('t_' + k)}</li>`).join('')}</ul></div></section>
<section style="padding-top:0"><div class="w"><div class="sh">${s('roles_title', 'h2')}</div><div class="g2"><div class="c">${s('we_title', 'h3')}${list('we_', 4)}</div><div class="c">${s('you_title', 'h3')}${list('you_', 4)}</div></div></div></section>
<section style="padding-top:0"><div class="w"><div class="g2"><div class="c">${s('provide_title', 'h3')}${list('provide_', 5)}${s('provide_note', 'p', 'class="note"')}</div>
<div class="stack"><div class="c">${s('own_title', 'h3')}${s('own_body', 'p')}</div><div class="c">${s('data_title', 'h3')}${s('data_body', 'p')}</div></div></div></div></section>
<section style="padding-top:0"><div class="w"><div class="honest">${s('honest_title', 'h2')}${s('honest_body', 'p')}</div></div></section>
<section style="padding-top:0"><div class="w faq">${s('faq_title', 'h2')}<div style="margin-top:18px">${[1, 2, 3, 4].map((i) => `<details><summary data-t="q${i}">${esc(t['q' + i])}</summary>${s('a' + i, 'p')}</details>`).join('')}</div></div></section>
<section style="padding-top:0"><div class="w"><div class="cta"><div>${tx(T.services.en, 'final_title', 'h2')}${tx(T.services.en, 'final_body', 'p')}</div><a class="btn" href="/start/" data-t="cta">${esc(t.cta)}</a></div></div></section>`;
  // the CTA band borrows two lines from the services copy
  const tt = tAll('process'); for (const l of LANGS) { tt[l] = Object.assign({}, tt[l], { final_title: T.services[l].final_title, final_body: T.services[l].final_body }); }
  const jsonld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: t.seo_title, url: ORIGIN + '/process/', description: tt.en.seo_description, inLanguage: ['en', 'ar', 'fr'] }, crumbs('How a project works', 'process'),
    { '@type': 'HowTo', name: t.h1, description: t.lead, step: [1, 2, 3, 4, 5, 6, 7].map((i) => ({ '@type': 'HowToStep', position: i, name: tt.en['s' + i + '_title'], text: tt.en['s' + i + '_body'] })) },
    { '@type': 'FAQPage', mainEntity: [1, 2, 3, 4].map((i) => ({ '@type': 'Question', name: t['q' + i], acceptedAnswer: { '@type': 'Answer', text: t['a' + i] } })) }] };
  const css = `.steps{list-style:none;counter-reset:st;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px}
.steps li{counter-increment:st;position:relative;padding-top:64px}.steps li::before{content:counter(st);position:absolute;top:20px;inset-inline-start:26px;width:34px;height:34px;border-radius:50%;background:var(--acc);color:#fff;display:grid;place-items:center;font-weight:800}
@media(prefers-color-scheme:dark){.steps li::before{color:#14110F}}
.steps h3{font-size:19px}.ticks{list-style:none;padding:0;margin:4px 0 0;display:grid;gap:8px}.ticks li{position:relative;padding-inline-start:26px;color:var(--ink2)}.ticks li::before{content:"✓";position:absolute;inset-inline-start:0;color:var(--acc);font-weight:800}
.tl li{color:var(--ink)}.note{font-size:14.5px;margin-top:10px!important}.stack{display:grid;gap:18px}.c h3{margin-bottom:4px}
@media(max-width:620px){.steps li{padding-top:60px}.steps li::before{inset-inline-start:20px}}`;
  fs.mkdirSync(path.join(ROOT, 'process'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'process/index.html'), page({ slug: 'process', t: tt, jsonld, main, css }));
}

// ================= /start/ =================
{
  const t = T.start.en, s = (k, tag, a) => tx(t, k, tag, a);
  const Q = [['q1', 'service'], ['q2', 'business_type'], ['q3', 'languages'], ['q4', 'timeline'], ['q5', 'budget']];
  const opts = (q) => Object.keys(COPY.start.en[q + '_opts']);
  const fs1 = Q.map(([q], i) => `<fieldset class="step" data-step="${i + 1}"${i ? ' hidden' : ''}><legend tabindex="-1">${s(q, 'h2')}</legend>${q === 'q5' ? s('q5_hint', 'p', 'class="hint" id="q5h"') : ''}
<div class="opts">${opts(q).map((o) => `<label class="opt"><input type="radio" name="${q}" value="${o}"${q === 'q5' ? ' aria-describedby="q5h"' : ''}><span data-t="${q}_opts.${o}">${esc(t[q + '_opts.' + o])}</span></label>`).join('')}</div></fieldset>`).join('\n');
  const main = `<span class="k" data-t="k_start">${esc(t.k_start)}</span>${s('h1', 'h1')}${s('lead', 'p', 'class="l1"')}</div></section>
<section style="padding-top:0"><div class="w"><div class="flow c">
<noscript><p>${esc(t.start_noscript)} <a href="/contact/">/contact/</a></p></noscript>
<div class="bar" aria-hidden="true"><i id="barI"></i></div><p class="prog" id="prog" aria-live="polite"></p>
<form id="sf" novalidate>
${fs1}
<fieldset class="step" data-step="6" hidden><legend tabindex="-1">${s('q6', 'h2')}</legend>
<label class="fl"><span data-t="q6_label">${esc(t.q6_label)}</span><input id="nm" name="name" autocomplete="name" maxlength="60" placeholder="${esc(t.q6_placeholder)}" data-ta="placeholder:q6_placeholder" aria-describedby="nmErr" required></label>
<p class="err" id="nmErr" hidden data-t="q6_error">${esc(t.q6_error)}</p>
<label class="fl"><span data-t="q6_business_label">${esc(t.q6_business_label)}</span><input id="bz" name="business" autocomplete="organization" maxlength="60"></label>
<div class="nav2"><button type="submit" class="btn bp" data-t="next">${esc(t.next)}</button></div></fieldset>
<div class="step" data-step="7" hidden><h2 tabindex="-1" id="revH" data-t="review_title">${esc(t.review_title)}</h2>${s('review_hint', 'p', 'class="hint"')}
<pre class="msg" id="msg" dir="auto"></pre>
<div class="send" id="send"></div>
<p class="hint">${s('privacy')}</p><p class="hint">${s('capacity_note')}</p></div>
<div class="nav2 back"><button type="button" class="btn sec" id="back" hidden data-t="back">${esc(t.back)}</button><button type="button" class="btn sec" id="edit" hidden data-t="edit">${esc(t.edit)}</button></div>
</form></div></div></section>`;
  const script = `
// ---- the six-tap project starter. Nothing is stored or sent by this page: the message leaves the phone only if the visitor sends it.
// The WhatsApp number comes from _studio/terms.json (config.whatsapp). Empty: the last step offers the contact form and a copy button.
const WHATSAPP=${js(WA)};
const f=document.getElementById('sf'),steps=[...f.querySelectorAll('.step')],prog=document.getElementById('prog'),barI=document.getElementById('barI'),back=document.getElementById('back'),edit=document.getElementById('edit');
const Q=${js(Q)};let cur=1;
// the label of the shared link that opened this page (?src=, letters, digits and hyphens only) ends the message as "(ref: <label>)";
// in Arabic it goes on its own line inside a left-to-right isolate (U+2066 ... U+2069), so the right-to-left text does not jumble it
const SRC=new URLSearchParams(location.search).get('src'),REF=SRC&&/^[a-z0-9-]{1,40}$/.test(SRC)?SRC:'';
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function show(n,focus){cur=n;steps.forEach(s=>s.hidden=+s.dataset.step!==n);back.hidden=n===1||n===7;edit.hidden=n!==7;
 prog.textContent=n<=6?TX.progress.replace('{n}',n):'';barI.style.width=(Math.min(n,6)/6*100)+'%';
 if(n===7)build();if(focus!==false){const h=steps[n-1].querySelector('legend,h2');if(h)h.focus()}}
f.addEventListener('change',e=>{const r=e.target;if(r.type!=='radio')return;const n=Q.findIndex(q=>q[0]===r.name)+1;if(n&&n===cur)setTimeout(()=>show(n+1),RM?0:180)});
// a tap on the option that is already chosen still moves on (after Back)
f.addEventListener('click',e=>{const r=e.target.closest('input[type=radio]');if(!r||!r.checked)return;const n=Q.findIndex(q=>q[0]===r.name)+1;if(n===cur&&e.detail!==0)setTimeout(()=>{if(cur===n)show(n+1)},RM?0:180)});
f.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.type==='radio'){e.preventDefault();const n=Q.findIndex(q=>q[0]===e.target.name)+1;if(n===cur&&e.target.checked)show(n+1)}});
back.onclick=()=>show(Math.max(1,cur-1));edit.onclick=()=>show(1);
const nm=document.getElementById('nm'),bz=document.getElementById('bz'),nmErr=document.getElementById('nmErr');
f.addEventListener('submit',e=>{e.preventDefault();if(nm.value.trim().length<2){nmErr.hidden=false;nm.setAttribute('aria-invalid','true');nm.focus();return}nmErr.hidden=true;nm.removeAttribute('aria-invalid');show(7)});
nm.addEventListener('input',()=>{if(nm.value.trim().length>=2){nmErr.hidden=true;nm.removeAttribute('aria-invalid')}});
const val=q=>{const r=f.querySelector('input[name='+q+']:checked');return r?TX[q+'_opts.'+r.value]:'-'};
function message(){const b=bz.value.trim().replace(/\\s+/g,' ');const name=nm.value.trim().replace(/\\s+/g,' ');
 const v={name,business_part:b?TX.business_part.replace('{business}',b):'',service:val('q1'),business_type:val('q2'),languages:val('q3'),timeline:val('q4'),budget:val('q5')};
 return TX.message_template.replace(/\\{(\\w+)\\}/g,(m,k)=>Object.prototype.hasOwnProperty.call(v,k)?v[k]:m)}
function el(tag,cls,txt,attrs){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;for(const k in attrs||{})e.setAttribute(k,attrs[k]);return e}
function build(){const m=message()+(REF?(l==='ar'?'\\n\\u2066(ref: '+REF+')\\u2069':' (ref: '+REF+')'):''),sq=REF?'&src='+REF:'';document.getElementById('msg').textContent=m;const box=document.getElementById('send');box.textContent='';
 if(/^\\d{8,15}$/.test(WHATSAPP)){box.append(el('a','btn bp big',TX.send,{href:'https://wa.me/'+WHATSAPP+'?text='+encodeURIComponent(m),target:'_blank',rel:'noopener'}));
  const p=el('p','hint');p.append(el('a','more',TX.fallback,{href:'/contact/?topic=project'+(l!=='en'?'&lang='+l:'')+sq+'&m='+encodeURIComponent(m.slice(0,800))}));box.append(p);return}
 box.append(el('a','btn bp big',TX.start_form,{href:'/contact/?topic=project'+(l!=='en'?'&lang='+l:'')+sq+'&m='+encodeURIComponent(m.slice(0,800))}));
 const c=el('button','btn sec',TX.start_copy,{type:'button'});c.onclick=async()=>{try{await navigator.clipboard.writeText(m)}catch(e){const r=document.createRange();r.selectNodeContents(document.getElementById('msg'));const s=getSelection();s.removeAllRanges();s.addRange(r);document.execCommand('copy')}c.textContent=TX.start_copied;setTimeout(()=>c.textContent=TX.start_copy,2500)};
 box.append(c,el('p','hint',TX.start_form_hint))}
// ?need=<option> (from the Services page) answers the first question
const need=new URLSearchParams(location.search).get('need');const pre=need&&f.querySelector('input[name=q1][value="'+CSS.escape(need)+'"]');
if(pre){pre.checked=true;show(2,false)}else show(1,false);
`;
  const css = `.flow{max-width:720px;padding:28px}.bar{height:6px;border-radius:99px;background:var(--bg3);overflow:hidden}.bar i{display:block;height:100%;width:0;background:var(--acc);border-radius:inherit;transition:width .25s}
.prog{margin:10px 0 0;font-weight:700;color:var(--ink2);font-size:14.5px;min-height:1.6em}
.step{border:0;padding:0;margin:14px 0 0;min-width:0}.step legend{padding:0;margin-bottom:14px;outline:none}.step legend h2{margin:0}.step h2{font-size:clamp(22px,3vw,28px);font-weight:800;letter-spacing:-.02em;line-height:1.2;padding:0;margin-bottom:14px;outline:none}
.opts{display:grid;gap:10px}.opt{position:relative;display:flex;align-items:center;min-height:56px;padding:12px 16px 12px 52px;border:1.5px solid var(--line);border-radius:16px;background:var(--bg2);cursor:pointer;font-weight:600;transition:border-color .15s,box-shadow .15s}
[dir=rtl] .opt{padding:12px 52px 12px 16px}
.opt input{position:absolute;inset-inline-start:16px;width:22px;height:22px;margin:0;accent-color:var(--acc);cursor:pointer}
.opt:hover{border-color:color-mix(in srgb,var(--acc) 50%,var(--line))}.opt:has(input:checked){border-color:var(--acc);box-shadow:0 0 0 3px color-mix(in srgb,var(--acc) 22%,transparent)}
.opt:has(input:focus-visible){outline:3px solid var(--acc);outline-offset:2px}
.hint{color:var(--ink2);font-size:14.5px;margin:6px 0 12px}.err{color:#B42318;font-weight:700;margin:6px 0 0}@media(prefers-color-scheme:dark){.err{color:#FDA29B}}
.fl{display:grid;gap:6px;font-weight:700;font-size:14.5px;margin-top:12px}.fl input{font:16px var(--f);color:var(--ink);background:var(--bg2);border:1.5px solid var(--line);border-radius:14px;padding:12px 14px;min-height:48px;width:100%}
.fl input:focus{outline:3px solid var(--acc);outline-offset:1px;border-color:var(--acc)}.fl input::placeholder{color:var(--ink3)}
.nav2{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}.btn{cursor:pointer;font:inherit;font-weight:700}
.msg{white-space:pre-wrap;word-break:break-word;font:15px/1.6 var(--f);background:var(--bg);border:1px solid var(--line);border-radius:14px;padding:16px;margin:0 0 16px}[dir=rtl] .msg{font-family:"IBM Plex Sans Arabic",var(--f)}
.send{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.send .hint{flex-basis:100%;margin:4px 0 0}.big{min-height:56px;padding:14px 26px;font-size:17px}
@media(max-width:620px){.flow{padding:20px}.send .btn{width:100%;justify-content:center}}`;
  const jsonld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage', name: t.seo_title, url: ORIGIN + '/start/', description: t.seo_description, inLanguage: ['en', 'ar', 'fr'] }, crumbs('Start a project', 'start')] };
  fs.mkdirSync(path.join(ROOT, 'start'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'start/index.html'), page({ slug: 'start', t: tAll('start'), jsonld, main, css, script }));
}

// ================= /work/ =================
{
  const t = T.work.en, s = (k, tag, a) => tx(t, k, tag, a);
  // every app here was checked live on auresslabs.com on 14 Dec 2026 (product page and app both answer 200)
  // try: the app itself (or the demo business); page: its product page. names: N keys where the menu already translates them.
  const APPS = {
    beenatna: { name: 'Beenatna', icon: '/beenatna-icon.png', try: 'https://beenatna.pplx.app/', page: '/solutions/sports/beenatna/', free: 1 },
    omnisports: { name: 'OmniSports', icon: '/solutions/sports/omnisports/app/icons/icon.svg', try: '/solutions/sports/omnisports/app/', page: '/solutions/sports/omnisports/' },
    cuatropadel: { name: 'CuatroPadel', icon: '/solutions/sports/cuatropadel/app/icon.svg', try: '/solutions/sports/cuatropadel/app/', page: '/solutions/sports/cuatropadel/' },
    kickabout: { name: 'Kickabout', icon: '/solutions/sports/kickabout/app/icon.svg', try: '/solutions/sports/kickabout/app/', page: '/solutions/sports/kickabout/' },
    over_by_over: { name: 'Over-by-Over', icon: '/solutions/sports/over-by-over/app/icon.svg', try: '/solutions/sports/over-by-over/app/', page: '/solutions/sports/over-by-over/' },
    digisports: { name: 'DigiSports', icon: '', try: '/digisports/', page: '/solutions/sports/digisports/', free: 1 },
    mawid: { name: 'Mawid', icon: '/solutions/business/mawid/icon.svg', try: '/b/demo-salon', demo: 1, page: '/solutions/business/mawid/' },
    mawid_care: { name: 'Mawid Care', icon: '/solutions/business/mawid/icon.svg', try: '', page: '/solutions/business/mawid/#care' },
    souq_link: { name: 'Souq Link', icon: '/solutions/business/souq-link/icon.svg', try: '/s/demo-shop', demo: 1, page: '/solutions/business/souq-link/' },
    fatoora_lite: { name: 'Fatoora Lite', icon: '/solutions/business/fatoora/icon.svg', try: '/solutions/business/fatoora/app/', page: '/solutions/business/fatoora/' },
    // ea: Early access (shown instead of Live). No try link: a new restaurant needs a setup code from us, so the card goes to the product page.
    sandouq: { name: 'Sandouq', icon: '/solutions/business/sandouq/icon.svg', try: '', page: '/solutions/business/sandouq/', ea: 1 },
    tanbih: { name: 'Tanbih', icon: '/solutions/business/tanbih/icon.svg', try: '/solutions/business/tanbih/app/', page: '/solutions/business/tanbih/', free: 1, isNew: 1 },
    sawti: { name: 'Sawti', nk: 'xSaw', icon: '/solutions/accessibility/sawti/icon.svg', try: '/solutions/accessibility/sawti/app/', page: '/solutions/accessibility/sawti/', free: 1 },
    jadwali: { name: 'Jadwali', nk: 'xJad', icon: '/solutions/accessibility/jadwali/icon.svg', try: '/solutions/accessibility/jadwali/app/', page: '/solutions/accessibility/jadwali/', free: 1 },
    qissati: { name: 'Qissati', nk: 'xQis', icon: '/solutions/accessibility/qissati/icon.svg', try: '/solutions/accessibility/qissati/app/', page: '/solutions/accessibility/qissati/', free: 1, isNew: 1 },
    jawazi: { name: 'Jawazi', nk: 'xJaw', icon: '/solutions/accessibility/jawazi/icon.svg', try: '/solutions/accessibility/jawazi/app/', page: '/solutions/accessibility/jawazi/', free: 1, isNew: 1 },
    waqti: { name: 'Waqti', nk: 'xWaq', icon: '/solutions/accessibility/waqti/icon.svg', try: '/solutions/accessibility/waqti/app/', page: '/solutions/accessibility/waqti/', free: 1, isNew: 1 },
    counter_talk: { name: 'Counter Talk', nk: 'xCt', icon: '/solutions/accessibility/counter-talk/icon.svg', try: '/solutions/accessibility/counter-talk/app/', page: '/solutions/accessibility/counter-talk/', free: 1 },
    waslah_check: { name: 'Waslah Check', nk: 'xWas', icon: '/solutions/accessibility/waslah/icon.svg', try: '/solutions/accessibility/waslah/app/', page: '/solutions/accessibility/waslah/', free: 1 },
    daftar_bayti: { name: 'Daftar Bayti', nk: 'xDb', icon: '/solutions/family/daftar-bayti/icon.svg', try: '/solutions/family/daftar-bayti/app/', page: '/solutions/family/daftar-bayti/', free: 1, isNew: 1 },
    lammah: { name: 'Lammah', nk: 'xLam', icon: '/solutions/communities/lammah/icon.svg', try: '/solutions/communities/lammah/app/', page: '/solutions/communities/lammah/', free: 1, isNew: 1 },
    nawbah: { name: 'Nawbah', nk: 'xNaw', icon: '/solutions/productivity/nawbah/icon.svg', try: '/solutions/productivity/nawbah/app/', page: '/solutions/productivity/nawbah/', isNew: 1 },
    wirdna: { name: 'Wirdna', nk: 'xWird', icon: '/solutions/faith/wirdna/icon.svg', try: '/solutions/faith/wirdna/app/', page: '/solutions/faith/wirdna/', free: 1, isNew: 1 },
    zakati: { name: 'Zakati', nk: 'xZak', icon: '/solutions/faith/zakati/icon.svg', try: '/solutions/faith/zakati/app/', page: '/solutions/faith/zakati/', free: 1, isNew: 1, lgk: 'work_langs_zakati' },
    awraqi: { name: 'Awraqi', nk: 'xAwr', icon: '/solutions/family/awraqi/icon.svg', try: '/solutions/family/awraqi/app/', page: '/solutions/family/awraqi/', free: 1, isNew: 1, lgk: 'work_langs_awraqi' },
  };
  const G = COPY.work._groups;
  for (const g of ['sports', 'business', 'access', 'everyday']) for (const id of G[g]) if (!APPS[id] || !(('apps.' + id) in t)) throw new Error('work: app ' + id);
  const card = (id) => { const a = APPS[id]; const ext = /^https:/.test(a.try);
    return `<article class="c app" aria-labelledby="w-${id}"><div class="top">${a.icon ? `<img src="${a.icon}" alt="" width="52" height="52" loading="lazy">` : `<span class="ini" aria-hidden="true">${esc(a.name[0])}</span>`}
<div><h3 id="w-${id}"${a.nk ? ` data-t="${a.nk}"` : ''}>${esc(a.name)}</h3><p class="badges"><span class="tag" data-t="badge_live">${esc(t.badge_live)}</span>${a.isNew ? ` <span class="tag acc" data-t="badge_new">${esc(t.badge_new)}</span>` : ''}${a.free ? ` <span class="tag" data-t="badge_free">${esc(t.badge_free)}</span>` : ''}${a.demo ? ` <span class="tag acc" data-t="demo_badge">${esc(t.demo_badge)}</span>` : ''}</p></div></div>
${s('apps.' + id, 'p')}<p class="lg"><span data-t="langs">${esc(t.langs)}</span>: <span lang="mul"${a.lgk ? ` data-t="${a.lgk}"` : ''}>${esc(a.lgk ? t[a.lgk] : t.work_langs)}</span></p>
<div class="acts">${a.try ? `<a class="btn bp" href="${a.try}"${ext ? ' target="_blank" rel="noopener"' : ''} data-app data-t="${a.demo ? 'work_try_demo' : 'try'}">${esc(a.demo ? t.work_try_demo : t.try)}</a>` : ''}<a class="btn sec" href="${a.page}" data-t="details">${esc(t.details)}</a></div></article>`; };
  const eaCard = (id) => APPS[id].ea ? card(id).replace(`<span class="tag" data-t="badge_live">${esc(t.badge_live)}</span>`, `<span class="tag acc" data-t="badge_ea">${esc(t.badge_ea)}</span>`) : card(id);
  const group = (g, key) => `<section style="padding-top:0"><div class="w"><div class="sh">${s(key, 'h2')}</div><div class="g3">${G[g].map(eaCard).join('\n')}</div></div></section>`;
  const main = `<span class="k" data-t="k_work">${esc(t.k_work)}</span>${s('h1', 'h1')}${s('lead', 'p', 'class="l1"')}${s('body', 'p', 'class="lead2"')}
<div class="cr" style="margin-top:24px"><a class="btn bp" href="/start/" data-t="cta">${esc(t.cta)}</a></div></div></section>
${group('business', 'group_business')}
${group('sports', 'group_sports')}
${group('access', 'group_access')}
${group('everyday', 'group_everyday')}
<section style="padding-top:0"><div class="w"><div class="cta"><div>${s('cta_title', 'h2')}${s('cta_body', 'p')}</div><a class="btn" href="/start/" data-t="cta">${esc(t.cta)}</a></div></div></section>`;
  const css = `.app .top{display:flex;gap:14px;align-items:center}.app img,.app .ini{width:52px;height:52px;border-radius:14px;flex:none}.app .ini{display:grid;place-items:center;background:var(--acc);color:#fff;font-weight:800;font-size:24px}
@media(prefers-color-scheme:dark){.app .ini{color:#14110F}}.app h3{font-size:19px}.badges{margin:4px 0 0!important;display:flex;flex-wrap:wrap;gap:6px}
.lg{font-size:13.5px!important}.acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;padding-top:8px}.acts .btn{padding:10px 16px;font-size:14.5px}`;
  // speed numbers: only ever from our own checker on the day (copy.json work._groups.note). The checker does not report per-page
  // scores today, so none are shown.
  const jsonld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: t.seo_title, url: ORIGIN + '/work/', description: t.seo_description, inLanguage: ['en', 'ar', 'fr'], publisher: PROVIDER }, crumbs('Our work', 'work'),
    { '@type': 'ItemList', itemListElement: ['business', 'sports', 'access', 'everyday'].flatMap((g) => G[g]).map((id, i) => ({ '@type': 'ListItem', position: i + 1, name: APPS[id].name, url: ORIGIN + APPS[id].page.replace(/#.*/, '') })) }] };
  fs.mkdirSync(path.join(ROOT, 'work'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'work/index.html'), page({ slug: 'work', t: tAll('work'), jsonld, main, css }));
}
console.log('Built services/, process/, start/, work/' + (WA ? ' (WhatsApp number set)' : ' (no WhatsApp number: /start/ ends with the contact form)'));
