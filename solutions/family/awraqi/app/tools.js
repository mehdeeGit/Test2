/* Awraqi tools: the document scanner (find the page, straighten it, clean it, make a PDF), the camera reading of the
   passport or ID card code (OCR on this phone with Tesseract, then the ICAO check digits) and the procuration page.
   Pictures stay in memory until you save them; frames used for reading are wiped as soon as they are read. */
(function () {
  'use strict';
  const Aw = window.Aw, t = Aw.t, esc = Aw.esc, ic = Aw.ic, $ = Aw.$, $$ = Aw.$$, SC = window.AwScan;
  const abs = (p) => new URL(p, location.href).href.replace(/\/$/, '');
  const wipe = (c) => { if (!c) return; try { c.getContext('2d').clearRect(0, 0, c.width, c.height); } catch (e) { /* ignore */ } c.width = 1; c.height = 1; };
  const stopCam = (v) => { if (v && v.srcObject) { v.srcObject.getTracks().forEach((tr) => tr.stop()); v.srcObject = null; } };
  const camOK = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  async function openCam(video) { const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } } }); video.srcObject = s; video.setAttribute('playsinline', ''); video.muted = true; await video.play(); await new Promise((r) => (video.videoWidth ? r() : video.addEventListener('loadedmetadata', r, { once: true }))); return s; }
  // decode a picture file to a canvas, at most `max` pixels on its longest side
  async function fileToCanvas(file, max) {
    let bmp; try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { bmp = await new Promise((res, rej) => { const im = new Image(); const u = URL.createObjectURL(file); im.onload = () => { URL.revokeObjectURL(u); res(im); }; im.onerror = () => { URL.revokeObjectURL(u); rej(new Error('img')); }; im.src = u; }); }
    const w = bmp.width, h = bmp.height, s = Math.min(1, max / Math.max(w, h)); const c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); if (bmp.close) bmp.close(); return c;
  }
  const toImg = (c) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height);
  const fromImg = (img) => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d').putImageData(new ImageData(img.data, img.width, img.height), 0, 0); return c; };
  const jpeg = (c, q) => new Promise((res) => c.toBlob((b) => b.arrayBuffer().then((a) => res(new Uint8Array(a))), 'image/jpeg', q || 0.86));

  /* ================= camera reading of the MRZ ================= */
  let engine = null, gen = 0; // gen changes when the sheet closes: a reader still starting up is then thrown away
  async function getEngine(onProgress) {
    if (engine) return engine;
    const g = gen;
    await Aw.lazy('vendor/ocr7/tesseract.min.js');
    if (g !== gen) throw new Error('closed');
    const w = await window.Tesseract.createWorker('eng', 1, { workerPath: abs('vendor/ocr7/worker.min.js'), corePath: abs('vendor/ocr7/'), langPath: abs('vendor/ocr7/'), workerBlobURL: false, gzip: true, cacheMethod: 'none',
      logger: (m) => { if (onProgress && m && typeof m.progress === 'number') onProgress(m.status, m.progress); } });
    if (g !== gen) { try { await w.terminate(); } catch (x) { /* gone */ } throw new Error('closed'); }
    await w.setParameters({ tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<', tessedit_pageseg_mode: '6', preserve_interword_spaces: '0' });
    if (g !== gen) { try { await w.terminate(); } catch (x) { /* gone */ } throw new Error('closed'); }
    if (engine) { try { await w.terminate(); } catch (x) { /* gone */ } return engine; } // two callers raced: keep one reader
    engine = w; return w;
  }
  Aw.ocrEngine = getEngine;
  const dropEngine = async () => { gen++; if (engine) { const e = engine; engine = null; try { await e.terminate(); } catch (x) { /* gone */ } } };
  // grey, contrast stretched, scaled so a character is about 40 px tall: what Tesseract reads best
  function prep(src, sx, sy, sw, sh, target) {
    const c = document.createElement('canvas'), s = Math.max(0.6, Math.min(3, (target || 1500) / sw)); c.width = Math.round(sw * s); c.height = Math.round(sh * s);
    const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, sx, sy, sw, sh, 0, 0, c.width, c.height);
    const out = SC.enhance(toImg(c), 'gray'); g.putImageData(new ImageData(out.data, out.width, out.height), 0, 0); return c;
  }
  const score = (r) => (r && r.ok ? Object.values(r.checks).filter(Boolean).length * 10 - (r.repaired || 0) : -1);
  // never post work to a reader that was closed (the sheet shut mid-read): it is refused here instead
  async function readCanvas(w, c) { if (w !== engine) { wipe(c); throw new Error('closed'); } let res; try { res = await w.recognize(c); } finally { wipe(c); } if (w !== engine) throw new Error('closed'); return AwMRZ.parse(res.data.text); }

  Aw.mrzSheet = (onResult) => {
    let alive = true, best = null, tries = 0;
    const sh = Aw.sheet(t('Scan the code'), '<div class="cam" id="mcam"><video id="mv" aria-label="' + esc(t('Camera')) + '"></video><div class="frame" aria-hidden="true"></div><div class="scanline" aria-hidden="true"></div></div>' +
      '<p id="mst" class="mute" role="status" aria-live="polite" style="margin:12px 0 6px">' + esc(t('Starting the camera…')) + '</p><div class="bar" id="mbar" hidden><i style="width:0%"></i></div>' +
      '<p class="small mute" style="margin-top:10px">' + ic('lock', 'sm') + ' ' + esc(t('Read on this phone. The picture is wiped as soon as it is read.')) + '</p>' +
      '<div class="btns" style="margin-top:10px"><label class="btn" for="mfile">' + ic('upload') + esc(t('Use a photo instead')) + '</label><input id="mfile" type="file" accept="image/*" class="sr"><button class="btn" type="button" id="muse" hidden>' + ic('check') + esc(t('Use what was read')) + '</button></div>',
      { onClose: () => { alive = false; stopCam($('#mv')); dropEngine(); } });
    const st = (m) => { const e = $('#mst', sh.el); if (e) e.textContent = m; };
    const prog = (status, p) => { const b = $('#mbar', sh.el); if (!b) return; b.hidden = false; b.firstChild.style.width = Math.round(p * 100) + '%'; if (/load|initializ/i.test(status)) st(t('Getting the reader ready (about 7 MB, the first time only)…')); };
    const done = (r) => { alive = false; sh.close(); onResult(r); };
    const consider = (r) => { tries++; if (r.ok && score(r) > score(best)) best = r; if (r.ok && r.valid) { done(r); return true; } if (best) { const u = $('#muse', sh.el); if (u) u.hidden = false; } return false; };
    const video = $('#mv', sh.el);
    async function loop() {
      let w; try { w = await getEngine(prog); } catch (e) { if (alive) st(t('The reader could not start. Type the lines instead.')); return; }
      $('#mbar', sh.el) && ($('#mbar', sh.el).hidden = true);
      while (alive) {
        if (!video.videoWidth) { await new Promise((r) => setTimeout(r, 250)); continue; }
        st(tries < 3 ? t('Hold the code inside the frame, flat and lit…') : tries < 8 ? t('Closer, and avoid reflections…') : t('Still trying. You can also type the lines.'));
        const box = $('#mcam', sh.el).getBoundingClientRect(), vw = video.videoWidth, vh = video.videoHeight, s = Math.max(box.width / vw, box.height / vh), ox = (vw * s - box.width) / 2, oy = (vh * s - box.height) / 2;
        const fx = box.width * 0.03, fy = box.height * (1 - 0.12 - 0.3), fw = box.width * 0.94, fh = box.height * 0.32;
        const c = prep(video, (fx + ox) / s, (fy + oy) / s, fw / s, fh / s, [1500, 1150, 1850, 1300][tries % 4]); // a new scale each frame: OCR slips rarely repeat
        let r; try { r = await readCanvas(w, c); } catch (e) { break; }
        if (!alive || consider(r)) return;
        await new Promise((res) => setTimeout(res, 120));
      }
    }
    $('#muse', sh.el).onclick = () => { if (best) done(best); };
    $('#mfile', sh.el).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; stopCam(video); st(t('Reading the photo…')); const c0 = await fileToCanvas(f, 2600);
      try { const w = await getEngine(prog); for (const [a, b, z] of [[0.55, 0.45, 1500], [0.66, 0.34, 1500], [0.55, 0.45, 1150], [0.66, 0.34, 1850], [0, 1, 1500], [0.4, 0.6, 1300]]) { if (!alive) break; const r = await readCanvas(w, prep(c0, 0, c0.height * a, c0.width, c0.height * b, z)); if (consider(r)) { wipe(c0); return; } } } catch (x) { /* reported below */ }
      wipe(c0); if (alive) st(best ? t('Read, but not every check digit matches. Use what was read and correct it, or try a sharper photo.') : t('No code found in this photo. Try a sharper, straight photo of the photo page.')); };
    if (camOK()) openCam(video).then(() => { if (alive) loop(); else stopCam(video); }).catch(() => { $('#mcam', sh.el).hidden = true; st(t('No camera here (or it was refused). Use a photo, or type the lines.')); });
    else { $('#mcam', sh.el).hidden = true; st(t('No camera here. Use a photo, or type the lines.')); }
  };

  /* ================= scanner ================= */
  Aw.views.scan = async (main, parts, q) => {
    const forDoc = q.get('doc'); const pages = []; let src = null, corners = null, mode = 'bw', camStream = null;
    Aw.onLeave(() => { stopCam($('#sv')); pages.forEach((p) => URL.revokeObjectURL(p.url)); if (src) wipe(src); });
    const doc = forDoc && Aw.isOpen() ? Aw.vs.docs.find((d) => d.id === forDoc) : null;
    main.innerHTML = '<a class="back" href="' + (doc ? '#/doc/' + esc(doc.id) : '#/wallet') + '">' + ic('back') + esc(doc ? Aw.kindName(doc.kind) : t('My papers')) + '</a>' +
      '<span class="kicker">' + esc(t('Scanner')) + '</span><h1>' + esc(t('A clean PDF of any paper')) + '</h1>' +
      '<div id="sstart" class="grid2" style="align-items:center"><div><p class="mute">' + esc(t('Photograph each page on a dark table. Awraqi finds the edges, straightens the page and makes it crisp, then builds one PDF, named the way consulates like it.')) + '</p>' +
      '<div class="btns"><label class="btn p" for="sfile">' + ic('camera') + esc(t('Take a photo')) + '</label><input id="sfile" class="sr" type="file" accept="image/*" capture="environment"><label class="btn" for="sfile2">' + ic('upload') + esc(t('Choose a photo')) + '</label><input id="sfile2" class="sr" type="file" accept="image/*">' + (camOK() ? '<button class="btn" type="button" id="slive">' + ic('scan') + esc(t('Live camera')) + '</button>' : '') + '</div>' +
      '<p class="small mute" style="margin-top:10px">' + ic('lock', 'sm') + ' ' + esc(t('Pages stay on this phone. Nothing is uploaded.')) + '</p></div><div>' + Aw.ill('scan').replace('<svg', '<svg class="ill sm"') + '</div></div>' +
      '<div id="slv" hidden class="card"><div class="cam"><video id="sv" aria-label="' + esc(t('Camera')) + '"></video><div class="page" aria-hidden="true"></div></div><div class="btns" style="margin-top:12px"><button class="btn p" type="button" id="sshot">' + ic('camera') + esc(t('Capture')) + '</button><button class="btn" type="button" id="sstop">' + esc(t('Close the camera')) + '</button></div></div>' +
      '<section id="sedit" hidden class="card" style="margin-top:16px"><h2>' + esc(t('Adjust the corners')) + '</h2><p class="mute small">' + esc(t('Drag the four circles onto the corners of the page (or focus one and use the arrow keys).')) + '</p><div class="edit" id="sed"></div>' +
      '<div class="row" style="margin-top:12px"><div class="seg" role="group" aria-label="' + esc(t('Look')) + '">' + [['bw', 'Black and white'], ['gray', 'Grey'], ['color', 'Colour']].map(([v, l]) => '<button type="button" data-md="' + v + '" aria-pressed="' + (v === mode) + '">' + esc(t(l)) + '</button>').join('') + '</div><button class="ibtn" type="button" id="srot" aria-label="' + esc(t('Turn a quarter')) + '">' + ic('rotate') + '</button></div>' +
      '<div class="btns" style="margin-top:12px"><button class="btn p" type="button" id="skeep">' + ic('check') + esc(t('Keep this page')) + '</button><button class="btn" type="button" id="sdrop">' + esc(t('Retake')) + '</button></div></section>' +
      '<section id="spages" hidden class="card" style="margin-top:16px"><h2 id="spc"></h2><div class="thumbs" id="sth"></div>' +
      '<div class="fld" style="margin-top:12px"><label class="f" for="sname">' + esc(t('File name')) + '</label><input class="in" id="sname" dir="ltr"></div>' +
      '<div class="btns"><button class="btn p" type="button" id="spdf">' + ic('pdf') + esc(t('Download the PDF')) + '</button><button class="btn" type="button" id="sshare">' + ic('share') + esc(t('Share')) + '</button>' + (Aw.isOpen() ? '<button class="btn sand" type="button" id="ssave">' + ic('lock') + esc(t('Save in my safe')) + '</button>' : '') + '</div>' +
      (Aw.isOpen() && Aw.vs.docs.length ? '<div class="fld" style="margin-top:12px"><label class="f" for="sdoc">' + esc(t('Attach to')) + '</label><select class="in" id="sdoc">' + Aw.vs.docs.map((d) => '<option value="' + esc(d.id) + '"' + (d.id === forDoc ? ' selected' : '') + '>' + esc(Aw.kindName(d.kind) + ' · ' + (d.holder || t('Me'))) + '</option>').join('') + '</select></div>' : '') + '</section>';
    const base = doc ? t(Aw.KINDS[doc.kind].n).replace(/\s*\(.*\)/, '') : t('Document');
    $('#sname').value = AwPDF.fileName(base, doc && doc.surname, doc && doc.given);
    const handles = [];
    const edit = () => {
      $('#sedit').hidden = false; const ed = $('#sed'); ed.innerHTML = ''; ed.appendChild(src); src.setAttribute('aria-hidden', 'true');
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 ' + src.width + ' ' + src.height); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = '<polygon id="spoly" fill="rgba(15,107,82,.18)" stroke="#2FD69F" stroke-width="' + Math.max(2, src.width / 300) + '"/>'; ed.appendChild(svg);
      handles.length = 0; const names = ['Corner: top left', 'Corner: top right', 'Corner: bottom right', 'Corner: bottom left'];
      corners.forEach((c, i) => { const h = document.createElement('button'); h.type = 'button'; h.className = 'handle'; h.setAttribute('aria-label', t(names[i])); ed.appendChild(h); handles.push(h);
        h.onpointerdown = (e) => { e.preventDefault(); h.setPointerCapture(e.pointerId); const mv = (ev) => { const r = src.getBoundingClientRect(); corners[i] = [Math.max(0, Math.min(src.width, ((ev.clientX - r.left) / r.width) * src.width)), Math.max(0, Math.min(src.height, ((ev.clientY - r.top) / r.height) * src.height))]; place(); };
          h.onpointermove = mv; h.onpointerup = h.onpointercancel = () => { h.onpointermove = null; }; };
        h.onkeydown = (e) => { const st = src.width / 100, d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[e.key]; if (!d) return; e.preventDefault(); corners[i] = [Math.max(0, Math.min(src.width, corners[i][0] + d[0])), Math.max(0, Math.min(src.height, corners[i][1] + d[1]))]; place(); }; });
      place(); $('#sedit').scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
    };
    const place = () => { $('#spoly').setAttribute('points', corners.map((c) => c.join(',')).join(' ')); handles.forEach((h, i) => { h.style.left = (corners[i][0] / src.width) * 100 + '%'; h.style.top = (corners[i][1] / src.height) * 100 + '%'; }); };
    const load = (canvas) => { if (src) wipe(src); src = canvas; corners = SC.detect(toImg(src)).corners; edit(); };
    const onFile = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { load(await fileToCanvas(f, 2200)); } catch (x) { Aw.toast(t('This picture could not be opened.')); } };
    $('#sfile').onchange = onFile; $('#sfile2').onchange = onFile;
    const lv = $('#slive'); if (lv) lv.onclick = async () => { $('#slv').hidden = false; try { camStream = await openCam($('#sv')); } catch (x) { $('#slv').hidden = true; Aw.toast(t('The camera was refused. Use “Take a photo”.')); } };
    $('#sstop').onclick = () => { stopCam($('#sv')); $('#slv').hidden = true; };
    $('#sshot').onclick = () => { const v = $('#sv'); if (!v.videoWidth) return; const c = document.createElement('canvas'), s = Math.min(1, 2200 / Math.max(v.videoWidth, v.videoHeight)); c.width = Math.round(v.videoWidth * s); c.height = Math.round(v.videoHeight * s); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); load(c); };
    $$('[data-md]').forEach((b) => { b.onclick = () => { mode = b.dataset.md; $$('[data-md]').forEach((x) => x.setAttribute('aria-pressed', x === b)); }; });
    $('#srot').onclick = () => { if (!src) return; const r = fromImg(SC.rotate90(toImg(src))); load(r); };
    $('#sdrop').onclick = () => { if (src) wipe(src); src = null; $('#sedit').hidden = true; };
    $('#skeep').onclick = async () => { if (!src) return; const b = $('#skeep'); b.disabled = true;
      await new Promise((r) => setTimeout(r, 20)); const flat = SC.enhance(SC.warp(toImg(src), corners, 1800), mode); const c = fromImg(flat); const bytes = await jpeg(c, mode === 'bw' ? 0.8 : 0.86);
      pages.push({ jpeg: bytes, w: c.width, h: c.height, url: URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' })) }); wipe(c); wipe(src); src = null; b.disabled = false; $('#sedit').hidden = true; drawPages(); Aw.toast(t('Page {0} kept.', pages.length)); };
    const drawPages = () => { $('#spages').hidden = !pages.length; $('#spc').textContent = t(pages.length === 1 ? '{0} page' : '{0} pages', pages.length);
      $('#sth').innerHTML = pages.map((p, i) => '<div class="thumb"><img src="' + p.url + '" alt="' + esc(t('Page {0}', i + 1)) + '"><span class="n">' + (i + 1) + '</span><div class="row"><button class="ibtn" type="button" data-mv="' + i + '" data-d="-1" aria-label="' + esc(t('Move earlier')) + '"' + (i ? '' : ' disabled') + '>' + ic('back', 'sm flip') + '</button><button class="ibtn" type="button" data-mv="' + i + '" data-d="1" aria-label="' + esc(t('Move later')) + '"' + (i < pages.length - 1 ? '' : ' disabled') + '>' + ic('chev', 'sm flip') + '</button><button class="ibtn" type="button" data-rm="' + i + '" aria-label="' + esc(t('Remove page {0}', i + 1)) + '">' + ic('trash', 'sm') + '</button></div></div>').join('');
      $$('[data-mv]').forEach((b) => { b.onclick = () => { const i = +b.dataset.mv, j = i + +b.dataset.d; [pages[i], pages[j]] = [pages[j], pages[i]]; drawPages(); }; });
      $$('[data-rm]').forEach((b) => { b.onclick = () => { const [p] = pages.splice(+b.dataset.rm, 1); URL.revokeObjectURL(p.url); drawPages(); }; }); };
    const name = () => { let n = $('#sname').value.trim().replace(/[^A-Za-z0-9._-]+/g, '-'); if (!/\.pdf$/i.test(n)) n += '.pdf'; return n; };
    const pdf = () => new Blob([AwPDF.make(pages, { title: name().replace(/\.pdf$/i, '') })], { type: 'application/pdf' });
    $('#spdf').onclick = () => Aw.download(pdf(), name());
    $('#sshare').onclick = async () => { if (!(await Aw.shareFile(pdf(), name(), name()))) { Aw.download(pdf(), name()); Aw.toast(t('Sharing is not available here: the PDF was downloaded instead.')); } };
    const sv = $('#ssave'); if (sv) sv.onclick = async () => { const sel = $('#sdoc'); let d = sel ? Aw.vs.docs.find((x) => x.id === sel.value) : null;
      if (!d) { d = { id: 'd' + Aw.uid(), kind: 'other', holder: t('Me'), label: name().replace(/\.pdf$/i, '').replace(/[-_]+/g, ' ') }; }
      const ids = []; for (const p of pages) ids.push({ id: await Aw.savePage(p.jpeg), w: p.w, h: p.h }); d.pages = (d.pages || []).concat(ids); await Aw.saveDoc(d); Aw.toast(t('Saved in your safe, encrypted.')); location.hash = '#/doc/' + d.id; };
  };

  /* ================= procuration ================= */
  const AR = /[\u0600-\u06FF]/, LAT = /[A-Za-zÀ-ÿ]/;
  const FORBID = /(passe?port|جواز|carte\s+(nationale\s+)?d.?identit|بطاقة\s+التعريف|\bCNIB?E?\b|\bCCR\b|بطاقة\s+التعريف\s+الوطنية|non[\s-]+mariage|عدم\s+الزواج|changement\s+de\s+r[ée]sidence|تغيير\s+الإقامة|certificat\s+de\s+r[ée]sidence|شهادة\s+الإقامة|c[ée]libat|العزوبة)/i;
  const W = {
    ar: { title: 'وكالة', i: 'أنا الموقّع(ة) أدناه', born: 'المولود(ة) بتاريخ', at: 'بـ', holder: 'الحامل(ة) لـ', num: 'رقم', live: 'الساكن(ة) بـ', give: 'أوكّل بموجب هذه الوكالة السيد(ة)', for: 'وذلك من أجل', made: 'حُرّر بـ', on: 'في', sig: 'إمضاء الموكِّل (أمام العون القنصلي)', fp: 'بصمة السبابة اليسرى', adm: 'إطار خاص بالإدارة',
      doc: { passport: 'جواز السفر', cni: 'بطاقة التعريف الوطنية' }, veh: (v) => 'المركبة: العلامة ' + v.make + '، رقم التسجيل ' + v.plate + '، الرقم التسلسلي ' + v.serial, bank: (v) => 'الحساب رقم ' + v.account + ' لدى ' + v.bank + '، وكالة ' + v.branch + '، بمبلغ ' + v.amount + ' دج بالضبط', com: (v) => 'السجل التجاري: ' + v.trade + '، رقم ' + v.rc },
    fr: { title: 'PROCURATION', i: 'Je soussigné(e)', born: 'né(e) le', at: 'à', holder: 'titulaire du', num: 'n°', live: 'demeurant à', give: 'donne par la présente procuration à M./Mme', for: 'afin de', made: 'Fait à', on: 'le', sig: 'Signature du mandant (devant l’agent consulaire)', fp: 'Empreinte de l’index gauche', adm: 'Cadre réservé à l’administration',
      doc: { passport: 'passeport', cni: 'carte nationale d’identité' }, veh: (v) => 'véhicule de marque ' + v.make + ', immatriculé ' + v.plate + ', n° de série ' + v.serial, bank: (v) => 'compte n° ' + v.account + ' ouvert auprès de ' + v.bank + ', agence ' + v.branch + ', pour un montant exact de ' + v.amount + ' DA', com: (v) => 'commerce ' + v.trade + ', registre du commerce n° ' + v.rc },
  };
  const PURP = { admin: 'Papers from an administration', vehicle: 'A vehicle', bank: 'A bank account', commerce: 'A business (trade register)', other: 'Something else' };
  Aw.views.proc = async (main) => {
    const v = { lang: Aw.lang === 'fr' ? 'fr' : 'ar', purpose: 'admin', mdoc: 'passport', pdoc: 'cni', place: '', date: Aw.iso(Aw.today()) };
    const pass = Aw.isOpen() ? Aw.vs.docs.find((d) => d.kind === 'passport' && !d.sample) || Aw.vs.docs.find((d) => d.kind === 'passport') : null;
    const fld = (k, l, o) => '<div class="fld"><label class="f" for="p-' + k + '">' + esc(t(l)) + '</label>' + (o && o.area ? '<textarea class="in" id="p-' + k + '" data-k="' + k + '" rows="3"></textarea>' : '<input class="in" id="p-' + k + '" data-k="' + k + '" type="' + ((o && o.type) || 'text') + '"' + (o && o.ltr ? ' dir="ltr"' : '') + ' autocomplete="off">') + (o && o.hint ? '<div class="hint">' + esc(t(o.hint)) + '</div>' : '') + '</div>';
    const sel = (k, l, opts) => '<div class="fld"><label class="f" for="p-' + k + '">' + esc(t(l)) + '</label><select class="in" id="p-' + k + '" data-k="' + k + '">' + opts.map(([a, b]) => '<option value="' + a + '">' + esc(t(b)) + '</option>').join('') + '</select></div>';
    main.innerHTML = '<a class="back" href="#/guide/procuration">' + ic('back') + esc(t('Procuration guide')) + '</a><span class="kicker">' + esc(t('Procuration')) + '</span><h1>' + esc(t('Prepare your procuration')) + '</h1>' +
      '<div class="note warn" style="margin-bottom:14px">' + ic('alert') + '<div>' + esc(t('A model text made by Awraqi from the rules the Paris consulate publishes (one page, one language, no empty field). It is not an official form: your consulate may ask for its own. You sign it and give your fingerprint in front of the consular officer.')) + '</div></div>' +
      '<div class="grid2" style="align-items:start"><form class="card" id="pf" novalidate>' +
      '<div class="f" id="pl-l">' + esc(t('Language (one only)')) + '</div><div class="seg" role="group" aria-labelledby="pl-l" style="margin-bottom:16px"><button type="button" data-pl="ar" lang="ar" aria-pressed="' + (v.lang === 'ar') + '">العربية</button><button type="button" data-pl="fr" lang="fr" aria-pressed="' + (v.lang === 'fr') + '">Français</button></div>' +
      '<h2>' + esc(t('You (the person giving the power)')) + '</h2>' + (pass ? '<button class="btn sm" type="button" id="pfill" style="margin-bottom:12px">' + ic('passport') + esc(t('Fill in from my passport')) + '</button>' : '') +
      '<div class="fgrid">' + fld('mname', 'Full name') + fld('mbirth', 'Date of birth', { type: 'date' }) + fld('mbplace', 'Place of birth') + sel('mdoc', 'Your ID', [['passport', 'Biometric passport'], ['cni', 'National ID card']]) + fld('mnum', 'Its number', { ltr: 1 }) + fld('maddr', 'Your address abroad') + '</div>' +
      '<h2 style="margin-top:8px">' + esc(t('The person you appoint')) + '</h2><div class="fgrid">' + fld('pname', 'Full name') + fld('pbirth', 'Date of birth', { type: 'date' }) + fld('pbplace', 'Place of birth') + sel('pdoc', 'Their ID', [['cni', 'National ID card'], ['passport', 'Biometric passport']]) + fld('pnum', 'Its number', { ltr: 1 }) + fld('paddr', 'Their address in Algeria') + '</div>' +
      '<h2 style="margin-top:8px">' + esc(t('For what')) + '</h2>' + sel('purpose', 'Purpose (one procuration per purpose)', Object.entries(PURP)) +
      '<div id="pextra"></div>' + fld('act', 'What exactly may they do?', { area: 1, hint: 'Be precise: for example, collect your birth certificates at the town hall of …' }) +
      '<div class="fgrid">' + fld('place', 'Signed in (city)') + fld('date', 'Date', { type: 'date' }) + '</div></form>' +
      '<div class="stack" style="position:sticky;top:84px"><section class="card"><h2>' + esc(t('Checks')) + '</h2><ul class="list issues" id="piss" aria-live="polite"></ul></section><section class="card"><h2>' + esc(t('Preview')) + '</h2><canvas id="pcv" class="pv" width="1240" height="1754" role="img" aria-label="' + esc(t('Preview of the procuration page')) + '"></canvas>' +
      '<div class="btns" style="margin-top:12px"><button class="btn p" type="button" id="ppdf">' + ic('pdf') + esc(t('Download the PDF')) + '</button><button class="btn" type="button" id="pprint">' + ic('printer') + esc(t('Print')) + '</button></div></section></div></div>';
    const extra = () => { const p = v.purpose; $('#pextra').innerHTML = p === 'vehicle' ? '<div class="fgrid">' + fld('make', 'Make') + fld('plate', 'Registration number', { ltr: 1 }) + fld('serial', 'Serial number (chassis)', { ltr: 1 }) + '</div><label class="row nw" style="min-height:48px;margin-bottom:12px"><input type="checkbox" id="pnoccr" style="width:24px;height:24px;accent-color:var(--acc)"><span>' + esc(t('This vehicle was not imported under the change-of-residence (CCR) scheme. Bring a clear copy of the carte grise.')) + '</span></label>'
      : p === 'bank' ? '<div class="fgrid">' + fld('bank', 'Bank') + fld('branch', 'Branch') + fld('account', 'Account number', { ltr: 1 }) + fld('amount', 'Exact amount (DA)', { ltr: 1, hint: 'The Paris consulate asks for the exact amount.' }) + '</div>'
        : p === 'commerce' ? '<div class="fgrid">' + fld('trade', 'Trade name') + fld('rc', 'Trade register (RC) number', { ltr: 1 }) + '</div>' : ''; bind(); };
    const bind = () => { $$('#pf [data-k]').forEach((e) => { if (v[e.dataset.k] != null && e.value !== v[e.dataset.k]) e.value = v[e.dataset.k]; e.oninput = e.onchange = () => { v[e.dataset.k] = e.value; if (e.dataset.k === 'purpose') extra(); draw(); }; }); const n = $('#pnoccr'); if (n) n.onchange = () => { v.noccr = n.checked; draw(); }; };
    $$('[data-pl]').forEach((b) => { b.onclick = () => { v.lang = b.dataset.pl; $$('[data-pl]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); }; });
    const pf = $('#pfill'); if (pf) pf.onclick = () => { v.mname = [pass.surname, pass.given].filter(Boolean).join(' '); v.mbirth = pass.birth || ''; v.mnum = pass.number || ''; v.mdoc = 'passport'; bind(); draw(); Aw.toast(t('Filled in from your safe. Check every field.')); };
    const text = () => { const w = W[v.lang], ar = v.lang === 'ar', c = ar ? '، ' : ', ', end = ar ? '،' : ',', col = ar ? ': ' : ' : ', dash = ar ? ' — ' : ' : ';
      const f = (d) => (Aw.parseISO(d) ? d.split('-').reverse().join('/') : ''), x = (s) => (String(s || '').trim() || '…');
      let obj = x(v.act); if (v.purpose === 'vehicle') obj += dash + w.veh(v); if (v.purpose === 'bank') obj += dash + w.bank(v); if (v.purpose === 'commerce') obj += dash + w.com(v);
      const who = (n, b, bp, doc, num, addr) => x(n) + c + w.born + ' ' + x(f(b)) + ' ' + w.at + ' ' + x(bp) + c + w.holder + ' ' + w.doc[doc] + ' ' + w.num + ' ' + x(num) + c + w.live + ' ' + x(addr) + end;
      return [w.i + ' ' + who(v.mname, v.mbirth, v.mbplace, v.mdoc, v.mnum, v.maddr), w.give + ' ' + who(v.pname, v.pbirth, v.pbplace, v.pdoc, v.pnum, v.paddr), w.for + col + obj + '.', w.made + ' ' + x(v.place) + c + w.on + ' ' + x(f(v.date))]; };
    const issues = () => { const out = []; const req = ['mname', 'mbirth', 'mbplace', 'mnum', 'maddr', 'pname', 'pbirth', 'pbplace', 'pnum', 'paddr', 'act', 'place', 'date'].concat({ vehicle: ['make', 'plate', 'serial'], bank: ['bank', 'branch', 'account', 'amount'], commerce: ['trade', 'rc'] }[v.purpose] || []);
      const empty = req.filter((k) => !String(v[k] || '').trim()); if (empty.length) out.push(['bad', t('{0} empty fields: the page must have none.', empty.length)]);
      const words = req.filter((k) => !/birth|date|num|plate|serial|account|amount|rc/.test(k)).map((k) => v[k] || '').join(' ');
      if (v.lang === 'fr' && AR.test(words)) out.push(['bad', t('There is Arabic text in a French procuration: one language only.')]);
      if (v.lang === 'ar' && LAT.test(words)) out.push(['warn', t('There are Latin letters in an Arabic procuration. Names may stay as on the passport; write the rest in Arabic.')]);
      // strict on purpose: any mention blocks the page, and the person is told which words and why
      const hit = req.filter((k) => !/^[mp](name|birth|bplace|num|addr|doc)$|^(place|date)$/.test(k)).map((k) => String(v[k] || '').match(FORBID)).find(Boolean);
      if (hit) out.push(['bad', t('The purpose mentions “{0}”. Consulates do not accept a procuration for this: a passport, an ID card, a change-of-residence certificate (CCR), a residence certificate and a single-status certificate are handed only to the person concerned, in person (for a passport, after the fingerprint check). Take it out of the purpose, or ask your consulate how to proceed.', hit[0].trim())]);
      if (v.purpose === 'vehicle' && !v.noccr) out.push(['bad', t('Confirm the vehicle was not imported under the CCR scheme: those cannot be handled by procuration.')]);
      if (v.purpose === 'bank' && v.amount && !/^\d[\d\s.,]*$/.test(v.amount)) out.push(['bad', t('Write the amount in figures.')]);
      if (fits === false) out.push(['bad', t('Too long for one page: shorten the purpose.')]);
      if (!out.length) out.push(['ok', t('Ready: one page, one language, every field filled.')]);
      return out; };
    let fits = true;
    const draw = () => { const c = $('#pcv'), g = c.getContext('2d'), Wd = 1240, Ht = 1754, M = 120, rtl = v.lang === 'ar', w = W[v.lang];
      const fam = rtl ? '"Noto Naskh Arabic","Noto Sans Arabic","Geeza Pro","Segoe UI",Tahoma,"DejaVu Sans",sans-serif' : '"Times New Roman","Liberation Serif","DejaVu Serif",Georgia,serif';
      g.fillStyle = '#fff'; g.fillRect(0, 0, Wd, Ht); g.fillStyle = '#111'; g.direction = rtl ? 'rtl' : 'ltr';
      g.font = '700 54px ' + fam; g.textAlign = 'center'; g.fillText(w.title, Wd / 2, M + 60);
      g.fillRect(Wd / 2 - 90, M + 84, 180, 3);
      const paras = text(); let size = 32, lines, lh;
      const wrap = (s, max) => { const ws = s.split(/\s+/), out = []; let cur = ''; for (const x of ws) { const tryS = cur ? cur + ' ' + x : x; if (g.measureText(tryS).width > max && cur) { out.push(cur); cur = x; } else cur = tryS; } if (cur) out.push(cur); return out; };
      for (;;) { g.font = size + 'px ' + fam; lh = size * (rtl ? 1.9 : 1.6); lines = paras.map((p) => wrap(p, Wd - 2 * M)); const tot = lines.reduce((a, l) => a + l.length * lh + lh * 0.7, 0); if (tot < Ht - M - 210 - 430 || size <= 22) { fits = tot < Ht - M - 210 - 430; break; } size -= 1; }
      let y = M + 200; g.textAlign = rtl ? 'right' : 'left'; const x = rtl ? Wd - M : M;
      lines.forEach((ls, i) => { if (i === 3) { g.textAlign = rtl ? 'left' : 'right'; } ls.forEach((l) => { g.fillText(l, i === 3 ? (rtl ? M : Wd - M) : x, y); y += lh; }); y += lh * 0.7; g.textAlign = rtl ? 'right' : 'left'; });
      const by = Ht - M - 330; g.strokeStyle = '#555'; g.lineWidth = 2; g.font = '24px ' + fam;
      const box = (bx, bw, label) => { g.strokeRect(bx, by, bw, 230); g.textAlign = 'center'; g.fillText(label, bx + bw / 2, by + 270); };
      if (rtl) { box(Wd - M - 500, 500, w.sig); box(M + 230, 240, w.fp); } else { box(M, 500, w.sig); box(Wd - M - 470, 240, w.fp); }
      g.setLineDash([8, 8]); g.strokeStyle = '#999'; const ax = rtl ? M : Wd - M - 200; g.strokeRect(ax, by, 200, 230); g.setLineDash([]); g.font = '20px ' + fam; g.fillStyle = '#666'; g.fillText(w.adm, ax + 100, by + 270); g.fillStyle = '#111';
      const iss = issues(); $('#piss').innerHTML = iss.map(([k, m]) => '<li><span class="chip ' + k + '">' + ic(k === 'ok' ? 'check' : 'alert') + '</span><span>' + esc(m) + '</span></li>').join('');
      const blocked = iss.some((i) => i[0] === 'bad'); $('#ppdf').disabled = blocked; $('#pprint').disabled = blocked; };
    const out = async () => { const c = $('#pcv'); const b = await jpeg(c, 0.92); return new Blob([AwPDF.make([{ jpeg: b, w: c.width, h: c.height }], { title: W[v.lang].title, margin: 0 })], { type: 'application/pdf' }); };
    $('#ppdf').onclick = async () => Aw.download(await out(), AwPDF.fileName('Procuration', (v.mname || '').split(' ')[0], (v.mname || '').split(' ').slice(1).join(' ')));
    $('#pprint').onclick = () => { const d = document.createElement('div'); d.className = 'printme'; const im = new Image(); im.alt = ''; im.src = $('#pcv').toDataURL('image/png'); d.appendChild(im); document.body.appendChild(d); im.onload = () => { window.print(); setTimeout(() => d.remove(), 500); }; };
    $('#p-purpose').value = v.purpose; $('#p-mdoc').value = v.mdoc; $('#p-pdoc').value = v.pdoc; extra(); draw();
  };
})();
