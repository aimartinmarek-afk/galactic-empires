// Přesné pixelové kreslení: izometrické hrany přesně 2:1, barevné obrysy, „vymodelované“ organické tvary.
// Měřítko: 1 m ≈ 12 px (voják 24 px). Světlo zleva shora.
const HEX = new Map();
export const hex = c => { if (typeof c !== 'string') return c; let v = HEX.get(c); if (!v) HEX.set(c, v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]); return v; };
export const hash = (x, y = 0, s = 0) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export const vnoise = (x, y, s) => { const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
export const fbm = (x, y, s) => (vnoise(x, y, s) + vnoise(x * 2.2, y * 2.2, s + 1) * .5 + vnoise(x * 4.7, y * 4.7, s + 2) * .25) / 1.75;

// palety od nejtmavší (obrys) po nejsvětlejší (odlesk)
export const P = {
  steel: ['#1d2026', '#393e47', '#545a65', '#727984', '#949ba4', '#b8bdc3', '#e2e5e8'],
  slate: ['#15171b', '#23262c', '#32363d', '#434850', '#585e67', '#737982', '#969ba3'],
  blue: ['#0e1828', '#182942', '#223f62', '#2e5a86', '#467ca8', '#7ca6c8', '#d0e4f2'],
  gold: ['#3e260e', '#6a4414', '#9a661c', '#c8902c', '#e8b448', '#f8d880', '#fff4d0'],
  red: ['#30100e', '#581a16', '#842a20', '#ae402c', '#d06040', '#e89870', '#fadcc8'],
  pine: ['#0a120e', '#142218', '#1f3322', '#2c462b', '#405b34', '#59733f', '#808f52'],
  wood: ['#1a120e', '#302218', '#493424', '#654a32', '#836342', '#a08058', '#c0a278'],
  rock: ['#1e1a18', '#34302b', '#4c463e', '#665e52', '#827868', '#a09682', '#c4bba6'],
  xeno: ['#150b18', '#28142c', '#3d1f40', '#552b55', '#72406c', '#945e86', '#c496b2'],
  chitin: ['#0e080e', '#1e101c', '#32192c', '#48243c', '#62344c', '#824c62', '#ac7c8c'],
  glow: ['#3c1048', '#601868', '#882890', '#b040b4', '#d468d4', '#eca4ec', '#fde8fd'],
  crystal: ['#0c1e40', '#143866', '#1e5890', '#2c7cb4', '#50a4d0', '#94d0e8', '#ecfcff'],
  fire: ['#4a1408', '#8c2810', '#c84c14', '#ee7c1c', '#fcac30', '#ffdc68', '#fff8dc'],
  bone: ['#221a16', '#463830', '#6c5a4c', '#928070', '#b6a692', '#d8cab4', '#f4ecdc'],
};

export class Art {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint8ClampedArray(w * h * 4); this.x0 = w; this.y0 = h; this.x1 = -1; this.y1 = -1; }
  px(x, y, c, a = 255) {
    x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const [r, g, b] = hex(c), i = (y * this.w + x) * 4, d = this.d;
    if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
    if (a >= 255) { d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; return; }
    const k = a / 255; d[i] = d[i] * (1 - k) + r * k; d[i + 1] = d[i + 1] * (1 - k) + g * k; d[i + 2] = d[i + 2] * (1 - k) + b * k; d[i + 3] = Math.max(d[i + 3], a);
  }
  has(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && this.d[(y * this.w + x) * 4 + 3] > 200; }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); }
  line(x0, y0, x1, y1, c, th = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let err = dx + dy;
    for (;;) { if (th === 1) this.px(x0, y0, c); else this.rect(x0 - (th >> 1), y0 - (th >> 1), th, th, c); if (x0 === x1 && y0 === y1) break; const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; } }
  }
  poly(pts, c, a = 255) {
    let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const cy = y + .5, xs = [];
      for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= cy) !== (by <= cy)) xs.push(ax + (cy - ay) / (by - ay) * (bx - ax)); }
      xs.sort((m, n) => m - n);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.px(x, y, c, a);
    }
  }
  ell(cx, cy, rx, ry, c, a = 255) { for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + .5)) ** 2))); for (let x = -w; x <= w; x++) this.px(cx + x, cy + y, c, a); } }
  stamp(rows, x, y, map, flip = false) { const W = Math.max(...rows.map(r => r.length)); rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = map[row[i]]; if (c) this.px(x + (flip ? W - 1 - i : i), y + j, c); } }); }
  blit(src, dx, dy) { for (let y = src.y0; y <= src.y1; y++) for (let x = src.x0; x <= src.x1; x++) { const i = (y * src.w + x) * 4, a = src.d[i + 3]; if (a) this.px(dx + x, dy + y, [src.d[i], src.d[i + 1], src.d[i + 2]], a); } }
  // nakreslí díl zvlášť a obtáhne ho 1px obrysem
  part(fn, outline) {
    const t = new Art(this.w, this.h); fn(t);
    if (outline) { const add = []; for (let y = t.y0 - 1; y <= t.y1 + 1; y++) for (let x = t.x0 - 1; x <= t.x1 + 1; x++) if (!t.has(x, y) && (t.has(x - 1, y) || t.has(x + 1, y) || t.has(x, y - 1) || t.has(x, y + 1))) add.push([x, y]); for (const [x, y] of add) t.px(x, y, outline); }
    this.blit(t, 0, 0);
  }
  flip() { const a0 = this.x0; this.x0 = this.w - 1 - this.x1; this.x1 = this.w - 1 - a0; const s = this.d.slice(); for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) for (let c = 0; c < 4; c++) this.d[(y * this.w + x) * 4 + c] = s[(y * this.w + this.w - 1 - x) * 4 + c]; return this; }

  // ---------- izometrický kvádr: (x,y) přední spodní roh, a = šířka levé stěny, b = pravé, h = výška (a,b sudé) ----------
  block(x, y, a, b, h, pal, o = {}) {
    const half = n => Math.floor(n / 2);
    const f = {
      x, y, a, b, h, pal,
      // sloupec u (zleva) a výška v nad spodní hranou stěny
      L: (u, v) => [x - a + u, y - half(a - u) - v],
      R: (u, v) => [x + u, y - half(u) - 1 - v + 1],
    };
    const left = o.left || pal[4], right = o.right || pal[2], top = o.top || pal[5];
    this.part(t => {
      const frontY = X => X < x ? y - half(x - X) : y - half(X - x);
      for (let X = x - a; X < x + b; X++) {
        const yb = frontY(X), face = X < x ? left : right;
        for (let Y = yb - h; Y <= yb; Y++) t.px(X, Y, face);
        // horní stěna
        const back = X < x - a + b ? y - h - half(a) - half(X - (x - a)) : y - h - half(b) - half(x + b - 1 - X);
        for (let Y = back; Y < yb - h; Y++) t.px(X, Y, top);
        // hrany
        t.px(X, yb - h, X < x ? pal[6] : pal[4]);                    // světlá přední hrana
        if (h > 5) { t.px(X, yb - h + 1, X < x ? pal[5] : pal[3]); t.px(X, yb, X < x ? pal[2] : pal[1]); t.px(X, yb - 1, X < x ? pal[3] : pal[1]); }
        t.px(X, back, pal[6]);
      }
      for (let Y = y - h + 1; Y < y; Y++) { t.px(x - 1, Y, pal[5]); t.px(x, Y, pal[3]); }
    }, o.out ?? pal[0]);
    return f;
  }
  // obdélník na stěně (side 'L' nebo 'R'), sleduje sklon 2:1
  face(f, side, u, v, w, h, c) { for (let i = 0; i < w; i++) { const [X, Y] = f[side](u + i, v); for (let j = 0; j < h; j++) this.px(X, Y - j, c); } }
  // bod na horní stěně: i = od levého rohu dozadu doprava, j = od levého rohu dopředu doprava
  topPt(f, u, v) { return [f.x - u + v, f.y - f.h - Math.floor((u + v) / 2)]; }
  topQuad(f, u, v, du, dv, c) { const T = (a, b) => [f.x - a + b, f.y - f.h - (a + b) / 2]; this.poly([T(u, v), T(u + du, v), T(u + du, v + dv), T(u, v + dv)], c); }

  // ---------- válec ----------
  cyl(cx, by, r, h, pal, o = {}) {
    const tr = o.tr ?? r;
    this.part(t => {
      for (let x = -r; x <= r; x++) {
        const k = x / (r + .5), e = Math.sqrt(1 - k * k), tone = k < -.78 ? 2 : k < -.55 ? 4 : k < -.3 ? 6 : k < -.1 ? 5 : k < .25 ? 4 : k < .55 ? 3 : k < .82 ? 2 : 1;
        for (let y = Math.round(by - h - e * tr / 2); y <= Math.round(by + e * r / 2); y++) { const q = Math.max(0, Math.min(1, (by - y) / h)); if (Math.abs(x) <= r + (tr - r) * q + .01) t.px(cx + x, y, pal[tone]); }
      }
      const ry = Math.max(1, Math.round(tr / 2));
      t.ell(cx, by - h, tr, ry, pal[6]); t.ell(cx, by - h, tr - 1, ry - 1, o.cap || pal[4]); if (tr > 4) t.ell(cx + 1, by - h + 1, tr - 4, Math.max(0, ry - 3), o.cap2 || o.cap || pal[3]);
    }, o.out ?? pal[0]);
  }

  // ---------- organické tvary: sjednocení elipsoidů → normála → paleta ----------
  sculpt(blobs, pal, o = {}) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const b of blobs) { x0 = Math.min(x0, b[0] - b[2]); x1 = Math.max(x1, b[0] + b[2]); y0 = Math.min(y0, b[1] - b[3]); y1 = Math.max(y1, b[1] + b[3]); }
    x0 = Math.floor(x0) - 1; y0 = Math.floor(y0) - 1; x1 = Math.ceil(x1) + 1; y1 = Math.ceil(y1) + 1;
    const W = x1 - x0 + 1, H = y1 - y0 + 1, z = new Float32Array(W * H).fill(-1e9), id = new Int16Array(W * H).fill(-1);
    const bump = o.bump || 0, seed = o.seed || 1;
    blobs.forEach(([bx, by, rx, ry, bz = 0], k) => {
      for (let y = Math.floor(by - ry); y <= by + ry; y++) for (let x = Math.floor(bx - rx); x <= bx + rx; x++) {
        const u = (x - bx) / rx, v = (y - by) / ry, q = 1 - u * u - v * v; if (q <= 0) continue;
        const h = bz + Math.sqrt(q) * Math.min(rx, ry) + (bump ? (vnoise(x / 3.2, y / 3.2, seed) - .5) * bump : 0), i = (y - y0) * W + x - x0;
        if (h > z[i]) { z[i] = h; id[i] = k; }
      }
    });
    this.part(t => {
      const Z = (i, j, d) => (i < 0 || j < 0 || i >= W || j >= H || id[j * W + i] < 0) ? d - 2 : z[j * W + i];
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const k = j * W + i; if (id[k] < 0) continue; const c = z[k];
        const nx = (Z(i - 1, j, c) - Z(i + 1, j, c)) / 2, ny = (Z(i, j - 1, c) - Z(i, j + 1, c)) / 2, l = Math.hypot(nx, ny, 1);
        let lum = Math.max(0, (nx * -.55 + ny * -.62 + .56) / l);
        let tone = lum > .93 ? 6 : lum > .8 ? 5 : lum > .62 ? 4 : lum > .42 ? 3 : lum > .22 ? 2 : 1;
        // záhyb mezi tvary
        for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const a = i + dx, b = j + dy; if (a >= 0 && b >= 0 && a < W && b < H && id[b * W + a] >= 0 && id[b * W + a] !== id[k] && z[b * W + a] - c > 2.2) tone = 1; }
        t.px(x0 + i, y0 + j, pal[Math.min(tone, o.max ?? 6)]);
      }
    }, o.out ?? pal[0]);
  }
}
