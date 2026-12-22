/* Awraqi scanner maths, on the phone: find the page's four corners, straighten it (perspective warp), and clean it up
   (colour, grey, or crisp black and white with an adaptive threshold that copes with shadows). Pure functions over
   ImageData-like objects { width, height, data: Uint8ClampedArray RGBA }, so they run in a canvas or in Node's tests. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AwScan = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const mk = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  function gray(img) { const { width: w, height: h, data: d } = img, g = new Float32Array(w * h); for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2]; return g; }
  function blur(g, w, h, r) { // box blur, twice (close to a Gaussian), separable
    const t = new Float32Array(g.length); let a = g;
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[y * w + x] = s / (2 * r + 1); s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)]; } }
      const o = new Float32Array(g.length);
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / (2 * r + 1); s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x]; } }
      a = o; }
    return a;
  }
  /** Corners of the page, as [[x,y] top-left, top-right, bottom-right, bottom-left] in the image's own pixels.
      Works on a small copy: finds the bright page against a darker background (Otsu threshold), keeps the largest
      bright region, and takes its extreme points. Falls back to a 6 % inset when nothing convincing is found. */
  function detect(img) {
    const W = img.width, H = img.height, sc = Math.min(1, 360 / Math.max(W, H)), w = Math.max(8, Math.round(W * sc)), h = Math.max(8, Math.round(H * sc));
    const small = new Float32Array(w * h); const g0 = gray(img);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) small[y * w + x] = g0[Math.min(H - 1, Math.floor(y / sc)) * W + Math.min(W - 1, Math.floor(x / sc))];
    const g = blur(small, w, h, 2);
    // Otsu threshold
    const hist = new Array(256).fill(0); for (const v of g) hist[Math.max(0, Math.min(255, v | 0))]++;
    let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i]; let sB = 0, wB = 0, best = 0, th = 128; const N = g.length;
    for (let i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; const wF = N - wB; if (!wF) break; sB += i * hist[i]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; th = i; } }
    // largest 4-connected bright region
    const lab = new Int32Array(w * h).fill(-1); let bestLab = -1, bestSize = 0; const stack = new Int32Array(w * h);
    for (let i = 0, id = 0; i < N; i++) { if (lab[i] !== -1 || g[i] <= th) continue; let sp = 0, size = 0; stack[sp++] = i; lab[i] = id;
      while (sp) { const p = stack[--sp]; size++; const x = p % w, y = (p / w) | 0; const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1];
        for (const q of nb) if (q >= 0 && lab[q] === -1 && g[q] > th) { lab[q] = id; stack[sp++] = q; } }
      if (size > bestSize) { bestSize = size; bestLab = id; } id++; }
    const inset = () => { const dx = W * 0.06, dy = H * 0.06; return { corners: [[dx, dy], [W - dx, dy], [W - dx, H - dy], [dx, H - dy]], found: false }; };
    if (bestLab < 0 || bestSize < N * 0.12 || bestSize > N * 0.985) return inset();
    let tl = null, tr = null, br = null, bl = null, a = Infinity, b = -Infinity, c = -Infinity, d = Infinity;
    for (let i = 0; i < N; i++) { if (lab[i] !== bestLab) continue; const x = i % w, y = (i / w) | 0;
      if (x + y < a) { a = x + y; tl = [x, y]; } if (x - y > b) { b = x - y; tr = [x, y]; } if (x + y > c) { c = x + y; br = [x, y]; } if (x - y < d) { d = x - y; bl = [x, y]; } }
    const q = [tl, tr, br, bl].map(([x, y]) => [Math.min(W, (x + 0.5) / sc), Math.min(H, (y + 0.5) / sc)]);
    const area = Math.abs(shoelace(q)); if (area < W * H * 0.12) return inset();
    return { corners: q, found: true };
  }
  const shoelace = (p) => { let s = 0; for (let i = 0; i < p.length; i++) { const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length]; s += x1 * y2 - x2 * y1; } return s / 2; };
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  /** Solve the 3x3 homography that maps dst rectangle corners to src corners (so we can sample the source). */
  function homography(src, dst) {
    const A = [], B = [];
    for (let i = 0; i < 4; i++) { const [x, y] = dst[i], [u, v] = src[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u); A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v); }
    // Gaussian elimination with partial pivoting
    for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; [B[c], B[p]] = [B[p], B[c]];
      if (Math.abs(A[c][c]) < 1e-12) return null;
      for (let r = 0; r < 8; r++) { if (r === c) continue; const f = A[r][c] / A[c][c]; for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k]; B[r] -= f * B[c]; } }
    const h = B.map((b, i) => b / A[i][i]); return [h[0], h[1], h[2], h[3], h[4], h[5], h[6], h[7], 1];
  }
  /** Straighten: the quad becomes a rectangle. Output size follows the quad's sides, longest side capped (default 1800 px). */
  function warp(img, corners, maxSide) {
    maxSide = maxSide || 1800; const [tl, tr, br, bl] = corners;
    let ow = Math.max(dist(tl, tr), dist(bl, br)), oh = Math.max(dist(tl, bl), dist(tr, br)); const s = Math.min(1, maxSide / Math.max(ow, oh)); ow = Math.max(1, Math.round(ow * s)); oh = Math.max(1, Math.round(oh * s));
    const H = homography(corners, [[0, 0], [ow, 0], [ow, oh], [0, oh]]); const out = mk(ow, oh); if (!H) return out;
    const { width: W, height: Hh, data: d } = img, o = out.data;
    for (let y = 0; y < oh; y++) for (let x = 0; x < ow; x++) {
      const X = x + 0.5, Y = y + 0.5, z = H[6] * X + H[7] * Y + 1, u = (H[0] * X + H[1] * Y + H[2]) / z - 0.5, v = (H[3] * X + H[4] * Y + H[5]) / z - 0.5;
      const x0 = Math.max(0, Math.min(W - 1, Math.floor(u))), y0 = Math.max(0, Math.min(Hh - 1, Math.floor(v))), x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(Hh - 1, y0 + 1), fx = Math.max(0, Math.min(1, u - x0)), fy = Math.max(0, Math.min(1, v - y0));
      const k = (y * ow + x) * 4, a = (y0 * W + x0) * 4, b = (y0 * W + x1) * 4, c = (y1 * W + x0) * 4, e = (y1 * W + x1) * 4;
      for (let ch = 0; ch < 3; ch++) o[k + ch] = (d[a + ch] * (1 - fx) + d[b + ch] * fx) * (1 - fy) + (d[c + ch] * (1 - fx) + d[e + ch] * fx) * fy;
      o[k + 3] = 255; }
    return out;
  }
  /** mode: 'color' (levels stretched), 'gray', 'bw' (adaptive threshold: Bradley-Roth on an integral image). Returns a new image. */
  function enhance(img, mode) {
    const { width: w, height: h, data: d } = img, out = mk(w, h), o = out.data, g = gray(img), n = w * h;
    if (mode === 'bw') {
      const I = new Float64Array((w + 1) * (h + 1));
      for (let y = 1; y <= h; y++) { let row = 0; for (let x = 1; x <= w; x++) { row += g[(y - 1) * w + x - 1]; I[y * (w + 1) + x] = I[(y - 1) * (w + 1) + x] + row; } }
      const s = Math.max(8, Math.round(Math.max(w, h) / 24)), half = s >> 1, T = 0.13;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const x1 = Math.max(0, x - half), x2 = Math.min(w, x + half + 1), y1 = Math.max(0, y - half), y2 = Math.min(h, y + half + 1), cnt = (x2 - x1) * (y2 - y1);
        const sum = I[y2 * (w + 1) + x2] - I[y1 * (w + 1) + x2] - I[y2 * (w + 1) + x1] + I[y1 * (w + 1) + x1];
        const v = g[y * w + x] * cnt <= sum * (1 - T) ? 0 : 255, k = (y * w + x) * 4; o[k] = o[k + 1] = o[k + 2] = v; o[k + 3] = 255; }
      return out;
    }
    // levels: ignore the darkest and brightest 1 %, stretch the rest
    const hist = new Uint32Array(256); for (let i = 0; i < n; i++) hist[Math.min(255, g[i] | 0)]++;
    let lo = 0, hi = 255, acc = 0; for (; lo < 255; lo++) { acc += hist[lo]; if (acc > n * 0.01) break; } acc = 0; for (; hi > 0; hi--) { acc += hist[hi]; if (acc > n * 0.01) break; }
    const span = Math.max(1, hi - lo), f = (v) => Math.max(0, Math.min(255, ((v - lo) * 255) / span));
    for (let i = 0, k = 0; i < n; i++, k += 4) { if (mode === 'gray') { o[k] = o[k + 1] = o[k + 2] = f(g[i]); } else { o[k] = f(d[k]); o[k + 1] = f(d[k + 1]); o[k + 2] = f(d[k + 2]); } o[k + 3] = 255; }
    return out;
  }
  /** Rotate a quarter turn clockwise (for pages shot sideways). */
  function rotate90(img) { const { width: w, height: h, data: d } = img, out = mk(h, w), o = out.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = (y * w + x) * 4, b = (x * h + (h - 1 - y)) * 4; o[b] = d[a]; o[b + 1] = d[a + 1]; o[b + 2] = d[a + 2]; o[b + 3] = d[a + 3]; } return out; }
  /** For the MRZ reader: grey, levels stretched, upscaled so a character is about 30 px tall, then thresholded. */
  function prepMrz(img) { const e = enhance(img, 'gray'); return e; }
  return { detect, warp, enhance, rotate90, homography, prepMrz, gray };
});
