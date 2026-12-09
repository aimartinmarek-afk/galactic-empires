// Mini knihovna pro procedurální pixel art: výšková mapa + albedo + dopočet světla/stínů/obrysů pro libovolný úhel.
export function hex(c) { if (Array.isArray(c)) return c; if (typeof c === 'number') return [c, c, c]; const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function mix(a, b, t) { a = hex(a); b = hex(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
export function shade(c, f) { c = hex(c); return [Math.min(255, c[0] * f), Math.min(255, c[1] * f), Math.min(255, c[2] * f)]; }
export function rgb(c) { c = hex(c); return `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`; }
export function h2(x, y, s = 0) { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 2147483647); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }
export function vn(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); const a = h2(xi, yi, s), b = h2(xi + 1, yi, s), c = h2(xi, yi + 1, s), d = h2(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
export function fbm(x, y, s, o = 4) { let v = 0, a = .5, f = 1, n = 0; for (let i = 0; i < o; i++) { v += a * vn(x * f, y * f, s + i * 17); n += a; a *= .5; f *= 2; } return v / n; }

export class Mask {
  constructor(w, h) { this.w = w; this.h = h; this.m = new Uint8Array(w * h); this.v = 1; }
  set(x, y) { x = x | 0; y = y | 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.m[y * this.w + x] = this.v; }
  rect(x, y, w, h) { for (let j = Math.round(y); j < Math.round(y + h); j++) for (let i = Math.round(x); i < Math.round(x + w); i++) this.set(i, j); return this; }
  ell(cx, cy, rx, ry = rx) { for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) { const dx = (i + .5 - cx) / rx, dy = (j + .5 - cy) / ry; if (dx * dx + dy * dy <= 1) this.set(i, j); } return this; }
  poly(pts) {
    let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const xs = []; const yy = y + .5;
      for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yy && b[1] > yy) || (b[1] <= yy && a[1] > yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
      xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y);
    }
    return this;
  }
  line(x0, y0, x1, y1, t = 1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) + 1; for (let i = 0; i <= n; i++) { const k = i / n, x = x0 + (x1 - x0) * k, y = y0 + (y1 - y0) * k; if (t <= 1) this.set(x, y); else this.ell(x, y, t / 2, t / 2); } return this; }
  rrect(x, y, w, h, r) { this.rect(x + r, y, w - 2 * r, h); this.rect(x, y + r, w, h - 2 * r); this.ell(x + r, y + r, r); this.ell(x + w - r, y + r, r); this.ell(x + r, y + h - r, r); this.ell(x + w - r, y + h - r, r); return this; }
  erase() { this.v = 0; return this; }
  draw() { this.v = 1; return this; }
}

const LX = -.5, LY = -.62, LZ = .6;
export class Pix {
  constructor(w, h) {
    this.w = w; this.h = h; const n = w * h;
    this.cr = new Uint8Array(n); this.cg = new Uint8Array(n); this.cb = new Uint8Array(n); this.a = new Uint8Array(n);
    this.z = new Float32Array(n); this.em = new Uint8Array(n); this.tm = new Uint8Array(n); this.ao = new Float32Array(n); this.nl = new Uint8Array(n);
  }
  mask() { return new Mask(this.w, this.h); }
  // vyplní masku barvou s fazetou (bevel) – výška se použije pro výpočet osvětlení
  fill(mk, color, o = {}) {
    const { w, h } = this, m = mk.m, bevel = o.bevel ?? 3, z0 = o.z ?? 0, bh = o.bh ?? 2.5, noise = o.noise ?? .05, c = hex(color);
    const d = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) d[i] = m[i] ? 99 : 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x === 0 || y === 0) v = 1; else v = Math.min(v, d[i - 1] + 1, d[i - w] + 1, d[i - w - 1] + 1.4, (x < w - 1 ? d[i - w + 1] : 0) + 1.4); d[i] = v; }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (!d[i]) continue; let v = d[i]; if (x === w - 1 || y === h - 1) v = 1; else v = Math.min(v, d[i + 1] + 1, d[i + w] + 1, d[i + w + 1] + 1.4, (x > 0 ? d[i + w - 1] : 0) + 1.4); d[i] = v; }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!m[i]) continue;
      const t = Math.min(d[i], bevel) / bevel; const prof = o.round ? Math.sqrt(1 - (1 - t) * (1 - t)) : t;
      this.z[i] = z0 + prof * bh;
      const nz = (h2(x, y, 7) - .5) * 2 * noise + 1;
      if (o.team) { const g = c[0]; this.cr[i] = Math.min(255, g * nz); this.cg[i] = this.cr[i]; this.cb[i] = this.cr[i]; this.tm[i] = 1; }
      else { this.cr[i] = Math.min(255, c[0] * nz); this.cg[i] = Math.min(255, c[1] * nz); this.cb[i] = Math.min(255, c[2] * nz); this.tm[i] = 0; }
      this.a[i] = 255; this.em[i] = o.em ? 1 : 0; this.nl[i] = o.noline ? 1 : 0;
    }
    return this;
  }
  px(x, y, color, o = {}) { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x, c = hex(color); if (o.onlyOpaque && !this.a[i]) return; this.cr[i] = c[0]; this.cg[i] = c[1]; this.cb[i] = c[2]; this.a[i] = 255; if (o.em) this.em[i] = 1; if (o.z !== undefined) this.z[i] = o.z; else if (o.dz) this.z[i] += o.dz; if (o.team) this.tm[i] = 1; }
  // linka detailu (panelové spáry apod.) – nemění tvar, pouze barvu / hloubku
  dline(x0, y0, x1, y1, color, o = {}) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)) + 1; for (let i = 0; i <= n; i++) { const k = i / n; this.px(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, color, { onlyOpaque: true, dz: o.dz ?? -.8, em: o.em }); } }
  drect(x, y, w, h, color, o = {}) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, color, { onlyOpaque: o.onlyOpaque !== false, dz: o.dz, em: o.em, team: o.team }); }
  glow(x, y, r, color) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) this.px(x + i, y + j, color, { em: true, z: 5 }); }
  finalize() { // ambient occlusion z výškové mapy
    const { w, h } = this, z = this.z, ao = this.ao;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!this.a[i]) continue; let s = 0, n = 0;
      for (let dy = -3; dy <= 3; dy += 1) for (let dx = -3; dx <= 3; dx += 1) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (this.a[j]) { s += z[j]; n++; } }
      const avg = s / n; ao[i] = Math.max(0, Math.min(.38, (avg - z[i]) * .07));
    }
    return this;
  }
  // upečení do canvasu pro daný úhel a barvu týmu; light vždy shora-zleva
  bake(angle = 0, team = [255, 255, 255], o = {}) {
    const { w, h } = this, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const ctx = cv.getContext('2d'), img = ctx.createImageData(w, h), D = img.data;
    const ca = Math.cos(-angle), sa = Math.sin(-angle), cx = w / 2, cy = h / 2;
    const n = w * h, R = new Float32Array(n * 3), Z = new Float32Array(n), A = new Uint8Array(n), E = new Uint8Array(n), AO = new Float32Array(n), NL = new Uint8Array(n);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x + .5 - cx, dy = y + .5 - cy; const sx = Math.floor(cx + dx * ca - dy * sa), sy = Math.floor(cy + dx * sa + dy * ca);
      if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue; const si = sy * w + sx; if (!this.a[si]) continue;
      const i = y * w + x; A[i] = 1; Z[i] = this.z[si]; E[i] = this.em[si]; AO[i] = this.ao[si]; NL[i] = this.nl[si];
      if (this.tm[si]) { const g = this.cr[si] / 255; R[i * 3] = team[0] * g; R[i * 3 + 1] = team[1] * g; R[i * 3 + 2] = team[2] * g; } else { R[i * 3] = this.cr[si]; R[i * 3 + 1] = this.cg[si]; R[i * 3 + 2] = this.cb[si]; }
    }
    const ll = Math.hypot(LX, LY, LZ), lx = LX / ll, ly = LY / ll, lz = LZ / ll;
    const out = new Uint8Array(n * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (!A[i]) continue;
      const zl = x > 0 && A[i - 1] ? Z[i - 1] : Z[i], zr = x < w - 1 && A[i + 1] ? Z[i + 1] : Z[i], zu = y > 0 && A[i - w] ? Z[i - w] : Z[i], zd = y < h - 1 && A[i + w] ? Z[i + w] : Z[i];
      let nx = (zl - zr) * .55, ny = (zu - zd) * .55, nz = 1; const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
      const lam = Math.max(0, nx * lx + ny * ly + nz * lz);
      let f = .5 + .72 * lam - AO[i]; const sp = Math.pow(Math.max(0, lam - .86) / .14, 2) * .28;
      let r = R[i * 3], g = R[i * 3 + 1], b = R[i * 3 + 2];
      if (E[i]) { r = Math.min(255, r * 1.15 + 25); g = Math.min(255, g * 1.15 + 25); b = Math.min(255, b * 1.15 + 25); }
      else {
        const sh = 1 - Math.min(1, f);  // stín → chladný tón, světlo → teplý
        r = r * f * (1 - .05 * sh) + 255 * sp + (f > 1 ? (f - 1) * 14 : 0); g = g * f + 255 * sp * .95; b = b * f * (1 + .07 * sh) + 255 * sp * .9 + (f < .8 ? 6 : 0);
      }
      out[i * 4] = Math.max(0, Math.min(255, r)); out[i * 4 + 1] = Math.max(0, Math.min(255, g)); out[i * 4 + 2] = Math.max(0, Math.min(255, b)); out[i * 4 + 3] = 255;
    }
    // obrys
    const oc = o.outline ?? .22;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (A[i]) continue; let best = -1;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const j = yy * w + xx; if (A[j] && !NL[j]) { best = j; break; } }
      if (best >= 0 && oc > 0) { out[i * 4] = out[best * 4] * oc; out[i * 4 + 1] = out[best * 4 + 1] * oc; out[i * 4 + 2] = out[best * 4 + 2] * oc + 4; out[i * 4 + 3] = 230; }
    }
    D.set(out); ctx.putImageData(img, 0, 0); return cv;
  }
}
export function silhouette(cv, color = '#000') { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.drawImage(cv, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height); return c; }
export function newCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
