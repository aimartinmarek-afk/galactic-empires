// Minimální čtení a zápis PNG (8bit RGB/RGBA) bez knihoven.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateSync, deflateSync } from 'node:zlib';

export const image = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });

export function readPng(path) {
  const b = readFileSync(path); let o = 8, w = 0, h = 0, type = 0; const idat = [];
  while (o < b.length) {
    const len = b.readUInt32BE(o), name = b.toString('ascii', o + 4, o + 8), data = b.subarray(o + 8, o + 8 + len);
    if (name === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); type = data[9]; if (data[8] !== 8 || (type !== 2 && type !== 6)) throw new Error('nepodporovaný PNG'); }
    if (name === 'IDAT') idat.push(data);
    o += len + 12;
  }
  const bpp = type === 6 ? 4 : 3, raw = inflateSync(Buffer.concat(idat)), stride = w * bpp, cur = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x], a = x >= bpp ? cur[y * stride + x - bpp] : 0, up = y ? cur[(y - 1) * stride + x] : 0, c = y && x >= bpp ? cur[(y - 1) * stride + x - bpp] : 0;
      let p = 0;
      if (f === 1) p = a; else if (f === 2) p = up; else if (f === 3) p = (a + up) >> 1;
      else if (f === 4) { const q = a + up - c, pa = Math.abs(q - a), pb = Math.abs(q - up), pc = Math.abs(q - c); p = pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      cur[y * stride + x] = (v + p) & 255;
    }
  }
  const img = image(w, h);
  for (let i = 0; i < w * h; i++) { img.d[i * 4] = cur[i * bpp]; img.d[i * 4 + 1] = cur[i * bpp + 1]; img.d[i * 4 + 2] = cur[i * bpp + 2]; img.d[i * 4 + 3] = bpp === 4 ? cur[i * bpp + 3] : 255; }
  return img;
}

const TABLE = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = b => { let c = ~0; for (const v of b) c = TABLE[(c ^ v) & 255] ^ (c >>> 8); return ~c >>> 0; };
const chunk = (name, data) => { const out = Buffer.alloc(data.length + 12); out.writeUInt32BE(data.length, 0); out.write(name, 4); data.copy(out, 8); out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length); return out; };

export function writePng(path, img) {
  const raw = Buffer.alloc((img.w * 4 + 1) * img.h);
  for (let y = 0; y < img.h; y++) {
    raw[y * (img.w * 4 + 1)] = 1;
    for (let x = 0; x < img.w * 4; x++) raw[y * (img.w * 4 + 1) + 1 + x] = (img.d[y * img.w * 4 + x] - (x >= 4 ? img.d[y * img.w * 4 + x - 4] : 0)) & 255;
  }
  const head = Buffer.alloc(13); head.writeUInt32BE(img.w, 0); head.writeUInt32BE(img.h, 4); head[8] = 8; head[9] = 6;
  writeFileSync(path, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]));
}

// zkopíruje výřez zdroje do cíle se zvětšením k (nejbližší soused)
export function paste(dst, src, dx, dy, sx = 0, sy = 0, sw = src.w, sh = src.h, k = 1) {
  for (let y = 0; y < Math.round(sh * k); y++) for (let x = 0; x < Math.round(sw * k); x++) {
    const X = dx + x, Y = dy + y; if (X < 0 || Y < 0 || X >= dst.w || Y >= dst.h) continue;
    const u = sx + Math.floor(x / k), v = sy + Math.floor(y / k); if (u < 0 || v < 0 || u >= src.w || v >= src.h) continue;
    const i = (v * src.w + u) * 4, j = (Y * dst.w + X) * 4, a = src.d[i + 3] / 255;
    for (let c = 0; c < 3; c++) dst.d[j + c] = src.d[i + c] * a + dst.d[j + c] * (1 - a);
    dst.d[j + 3] = Math.max(dst.d[j + 3], src.d[i + 3]);
  }
}
