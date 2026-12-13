// ValoG simge üretici - ek paket gerektirmez (yalnızca Node.js).
// Çalıştırma:  node scripts/generate-icons.js
// Çıktılar:    assets/icon.png, android-icon-foreground.png,
//              android-icon-background.png, android-icon-monochrome.png, favicon.png

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const NAVY = [0x0f, 0x19, 0x23];
const RED = [0xff, 0x46, 0x55];
const WHITE = [0xff, 0xff, 0xff];

// ---- Logo geometrisi (merkez 0,0; birim ~ piksel) -------------------------
const STROKE = 60;

// Keskin köşeli, sekizgen G (sağ üstte açık uç, içeri uzanan çubuk)
const G_PATH = [
  [170, -300], [-170, -300], [-300, -170], [-300, 170],
  [-170, 300], [170, 300], [300, 170], [300, 0], [88, 0],
];
// V: G'nin çubuğu V'nin sağ koluna bağlanır
const V_PATH = [[-165, -175], [0, 160], [165, -175]];

function strokePolyline(pts, w) {
  const h = w / 2;
  const norm = (x, y) => { const l = Math.hypot(x, y); return [x / l, y / l]; };
  const left = [];
  const right = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    let n;
    let len = h;
    if (i === 0) {
      const d = norm(pts[1][0] - p[0], pts[1][1] - p[1]);
      n = [-d[1], d[0]];
    } else if (i === pts.length - 1) {
      const d = norm(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      n = [-d[1], d[0]];
    } else {
      const d0 = norm(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      const d1 = norm(pts[i + 1][0] - p[0], pts[i + 1][1] - p[1]);
      const n0 = [-d0[1], d0[0]];
      const n1 = [-d1[1], d1[0]];
      n = norm(n0[0] + n1[0], n0[1] + n1[1]);
      len = h / (n[0] * n0[0] + n[1] * n0[1]); // keskin (miter) köşe
    }
    left.push([p[0] + n[0] * len, p[1] + n[1] * len]);
    right.push([p[0] - n[0] * len, p[1] - n[1] * len]);
  }
  return left.concat(right.reverse());
}

const SHAPES = [
  { poly: strokePolyline(G_PATH, STROKE), role: 'g' },
  { poly: strokePolyline(V_PATH, STROKE), role: 'v' },
];

// ---- Rasterleştirme (4x4 süper örnekleme) ---------------------------------
const SS = 4;

function renderMask(size, scale) {
  const big = size * SS;
  const mask = new Uint8Array(big * big);
  const c = big / 2;
  const k = scale * SS;
  for (const { poly } of SHAPES) {
    const pts = poly.map(([x, y]) => [c + x * k, c + y * k]);
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    for (let y = Math.max(0, Math.floor(minY)); y <= Math.min(big - 1, Math.ceil(maxY)); y++) {
      const sy = y + 0.5;
      const xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) {
          const t = (sy - a[1]) / (b[1] - a[1]);
          xs.push([a[0] + t * (b[0] - a[0]), b[1] > a[1] ? 1 : -1]);
        }
      }
      xs.sort((p, q) => p[0] - q[0]);
      let wind = 0;
      for (let i = 0; i < xs.length - 1; i++) {
        wind += xs[i][1];
        if (wind !== 0) {
          const x0 = Math.max(0, Math.round(xs[i][0]));
          const x1 = Math.min(big, Math.round(xs[i + 1][0]));
          mask.fill(1, y * big + x0, y * big + x1);
        }
      }
    }
  }
  // Süper örneklemeyi piksel kapsamına indir
  const cov = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let s = 0;
      for (let j = 0; j < SS; j++) {
        const row = (y * SS + j) * big + x * SS;
        for (let i = 0; i < SS; i++) s += mask[row + i];
      }
      cov[y * size + x] = s / (SS * SS);
    }
  }
  return cov;
}

// ---- PNG yazıcı -----------------------------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit derinliği
  ihdr[9] = 6; // RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- Çıktı üretimi --------------------------------------------------------
// bg: dolgu rengi ya da null (saydam); fg: logo rengi ya da null (logo yok)
function build(size, scale, bg, fg) {
  const cov = fg ? renderMask(size, scale) : null;
  const out = Buffer.alloc(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const a = cov ? cov[i] : 0;
    let r;
    let g;
    let b;
    let alpha;
    if (bg) {
      r = bg[0] * (1 - a) + (fg ? fg[0] : 0) * a;
      g = bg[1] * (1 - a) + (fg ? fg[1] : 0) * a;
      b = bg[2] * (1 - a) + (fg ? fg[2] : 0) * a;
      alpha = 255;
    } else {
      r = fg[0];
      g = fg[1];
      b = fg[2];
      alpha = Math.round(a * 255);
    }
    out[i * 4] = Math.round(r);
    out[i * 4 + 1] = Math.round(g);
    out[i * 4 + 2] = Math.round(b);
    out[i * 4 + 3] = alpha;
  }
  return encodePng(size, out);
}

const assetsDir = path.join(__dirname, '..', 'assets');
fs.mkdirSync(assetsDir, { recursive: true });

// Logo, 1024 px'te ~%64 genişlikte (iOS ana simge); Android adaptive için
// güvenli alana (merkezdeki ~%66) sığacak şekilde biraz küçük.
const FILES = [
  ['icon.png', () => build(1024, 1.0, NAVY, RED)],
  ['android-icon-foreground.png', () => build(1024, 0.85, null, RED)],
  ['android-icon-background.png', () => build(1024, 1, NAVY, null)],
  ['android-icon-monochrome.png', () => build(1024, 0.85, null, WHITE)],
  ['favicon.png', () => build(256, 1.0, NAVY, RED)],
];

for (const [name, make] of FILES) {
  const file = path.join(assetsDir, name);
  fs.writeFileSync(file, make());
  console.log('Yazıldı: ' + file);
}
