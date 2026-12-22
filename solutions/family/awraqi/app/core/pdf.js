/* Awraqi PDF writer: builds a multi-page A4 PDF from JPEG images, entirely on the phone (no library, no network).
   Each page holds one image, scaled to fit with a small margin and centred. The title is stored as UTF-16, so Arabic and
   French titles show correctly in the reader. PDF 1.4, images as DCTDecode streams (the JPEG bytes as they are). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AwPDF = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const A4 = [595.28, 841.89];
  const te = new TextEncoder();
  const utf16 = (s) => { let h = 'FEFF'; for (const ch of String(s)) { const c = ch.codePointAt(0); if (c > 0xffff) { const v = c - 0x10000; h += (0xd800 + (v >> 10)).toString(16).padStart(4, '0') + (0xdc00 + (v & 0x3ff)).toString(16).padStart(4, '0'); } else h += c.toString(16).padStart(4, '0'); } return '<' + h.toUpperCase() + '>'; };
  const pdfDate = (d) => { const p = (n) => String(n).padStart(2, '0'); return '(D:' + d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + p(d.getUTCSeconds()) + 'Z)'; };
  // JPEG size from its SOF marker (so callers can pass bytes alone)
  function jpegSize(b) {
    if (b[0] !== 0xff || b[1] !== 0xd8) throw new Error('not_jpeg');
    let i = 2; while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; const len = (b[i + 2] << 8) | b[i + 3];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: (b[i + 5] << 8) | b[i + 6], w: (b[i + 7] << 8) | b[i + 8], comps: b[i + 9] };
      i += 2 + len; }
    throw new Error('no_sof');
  }
  /** pages: [{ jpeg: Uint8Array, w?, h?, size?: [wPt, hPt] }], opts: { title, margin } -> Uint8Array */
  function make(pages, opts) {
    opts = opts || {}; const margin = opts.margin == null ? 18 : opts.margin;
    const parts = [], offs = []; let len = 0;
    const push = (x) => { const u = typeof x === 'string' ? te.encode(x) : x; parts.push(u); len += u.length; };
    const obj = (n, body) => { offs[n] = len; push(n + ' 0 obj\n'); if (Array.isArray(body)) body.forEach(push); else push(body); push('\nendobj\n'); };
    push('%PDF-1.4\n'); push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])); // binary marker line
    const n = pages.length, kids = []; let next = 4; const plan = pages.map((p) => { const ids = { page: next, cont: next + 1, img: next + 2 }; next += 3; kids.push(ids.page + ' 0 R'); return ids; });
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + n + ' /Kids [' + kids.join(' ') + '] >>');
    obj(3, '<< /Title ' + utf16(opts.title || 'Awraqi') + ' /Producer ' + utf16('Awraqi (on device)') + ' /CreationDate ' + pdfDate(opts.date || new Date()) + ' >>');
    pages.forEach((p, i) => {
      const sz = p.w && p.h ? { w: p.w, h: p.h, comps: p.comps || 3 } : jpegSize(p.jpeg);
      const [PW, PH] = p.size || A4; const s = Math.min((PW - 2 * margin) / sz.w, (PH - 2 * margin) / sz.h);
      const dw = +(sz.w * s).toFixed(2), dh = +(sz.h * s).toFixed(2), dx = +((PW - dw) / 2).toFixed(2), dy = +((PH - dh) / 2).toFixed(2);
      const ids = plan[i]; const cs = sz.comps === 1 ? '/DeviceGray' : sz.comps === 4 ? '/DeviceCMYK' : '/DeviceRGB';
      obj(ids.page, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + PW + ' ' + PH + '] /Resources << /XObject << /Im' + i + ' ' + ids.img + ' 0 R >> >> /Contents ' + ids.cont + ' 0 R >>');
      const cont = 'q ' + dw + ' 0 0 ' + dh + ' ' + dx + ' ' + dy + ' cm /Im' + i + ' Do Q';
      obj(ids.cont, '<< /Length ' + te.encode(cont).length + ' >>\nstream\n' + cont + '\nendstream');
      obj(ids.img, ['<< /Type /XObject /Subtype /Image /Width ' + sz.w + ' /Height ' + sz.h + ' /ColorSpace ' + cs + ' /BitsPerComponent 8 /Filter /DCTDecode /Length ' + p.jpeg.length + ' >>\nstream\n', p.jpeg, '\nendstream']);
    });
    const xref = len; const total = next;
    let x = 'xref\n0 ' + total + '\n0000000000 65535 f \n'; for (let k = 1; k < total; k++) x += String(offs[k]).padStart(10, '0') + ' 00000 n \n';
    push(x); push('trailer\n<< /Size ' + total + ' /Root 1 0 R /Info 3 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    const out = new Uint8Array(len); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
  }
  // A clear, ASCII file name: procedure_SURNAME_Given_YYYY-MM-DD.pdf (accents dropped, nothing else kept)
  function fileName(proc, surname, given, d) {
    const clean = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const day = (d || new Date()).toISOString().slice(0, 10);
    return [clean(proc) || 'document', clean(surname).toUpperCase(), clean(given)].filter(Boolean).join('_') + '_' + day + '.pdf';
  }
  return { make, jpegSize, fileName, utf16, A4 };
});
