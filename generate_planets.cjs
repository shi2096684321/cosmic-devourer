const fs = require('fs');
const zlib = require('zlib');
const path = require('path');

const SIZE = 128;
const OUT_DIR = path.join(__dirname, 'src', 'assets');

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

function crc32(buf) {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c;
  }
  c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c = table[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function writeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeB = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  const crcData = Buffer.concat([typeB, data]);
  crc.writeUInt32BE(crc32(crcData), 0);
  return Buffer.concat([len, typeB, data, crc]);
}

function createPNG(pixels) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(SIZE, 0);
  ihdr.writeUInt32BE(SIZE, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  // Build raw image data with filter bytes
  const raw = Buffer.alloc(SIZE * (1 + SIZE * 4));
  for (let y = 0; y < SIZE; y++) {
    raw[y * (1 + SIZE * 4)] = 0; // no filter
    for (let x = 0; x < SIZE; x++) {
      const idx = y * SIZE + x;
      const off = y * (1 + SIZE * 4) + 1 + x * 4;
      raw[off] = pixels[idx * 4];     // R
      raw[off + 1] = pixels[idx * 4 + 1]; // G
      raw[off + 2] = pixels[idx * 4 + 2]; // B
      raw[off + 3] = pixels[idx * 4 + 3]; // A
    }
  }
  const compressed = zlib.deflateSync(raw, { level: 6 });
  const idat = writeChunk('IDAT', compressed);
  const iend = writeChunk('IEND', Buffer.alloc(0));
  const ihdrChunk = writeChunk('IHDR', ihdr);
  return Buffer.concat([sig, ihdrChunk, idat, iend]);
}

function hsla(h, s, l, a) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;
  a = Math.max(0, Math.min(1, a));
  
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  let r, g, b;
  if (h < 60) { r = c; g = x; b = 0; }
  else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; }
  else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; }
  else { r = c; g = 0; b = x; }
  
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
    Math.round(a * 255)
  ];
}

function blend(bg, fg) {
  const fa = fg[3] / 255;
  return [
    Math.round(bg[0] * (1 - fa) + fg[0] * fa),
    Math.round(bg[1] * (1 - fa) + fg[1] * fa),
    Math.round(bg[2] * (1 - fa) + fg[2] * fa),
    255
  ];
}

function rand(seed) {
  let s = seed;
  return function() {
    s = (s * 1664525 + 1013904223) & 0xFFFFFFFF;
    return (s >>> 0) / 0xFFFFFFFF;
  };
}

const planets = [
  { id: 'planet_00_xingchen',      hue: 55,  sat: 40, light: 85, type: 'dust',    size: 0.32 },
  { id: 'planet_01_shuixing',      hue: 30,  sat: 12, light: 48, type: 'rocky',   size: 0.55 },
  { id: 'planet_02_huoxing',       hue: 10,  sat: 75, light: 42, type: 'rocky',   size: 0.60 },
  { id: 'planet_03_jinxing',       hue: 45,  sat: 65, light: 65, type: 'cloudy',  size: 0.70 },
  { id: 'planet_04_diqiu',         hue: 200, sat: 70, light: 52, type: 'earth',   size: 0.75 },
  { id: 'planet_05_haiwang',       hue: 230, sat: 85, light: 42, type: 'gas',     size: 0.85 },
  { id: 'planet_06_tianwang',      hue: 180, sat: 55, light: 55, type: 'gas',     size: 0.88 },
  { id: 'planet_07_tuxing',        hue: 40,  sat: 85, light: 58, type: 'saturn',  size: 0.90 },
  { id: 'planet_08_muxing',        hue: 25,  sat: 88, light: 54, type: 'jupiter', size: 0.98 },
  { id: 'planet_09_aerfa',         hue: 15,  sat: 50, light: 42, type: 'rocky',   size: 0.72 },
  { id: 'planet_10_bilin',         hue: 160, sat: 68, light: 50, type: 'earth',   size: 0.78 },
  { id: 'planet_11_aerfac',        hue: 200, sat: 25, light: 78, type: 'ice',     size: 0.82 },
  { id: 'planet_12_banrenma_b',    hue: 280, sat: 55, light: 55, type: 'gas',     size: 0.88 },
  { id: 'planet_13_banrenma_a',    hue: 170, sat: 70, light: 50, type: 'gas',     size: 0.92 },
  { id: 'planet_14_banrenma_giant',hue: 340, sat: 60, light: 52, type: 'jupiter', size: 0.98 },
  { id: 'planet_15_m31_1',         hue: 8,   sat: 35, light: 35, type: 'rocky',   size: 0.78 },
  { id: 'planet_16_m31_2',         hue: 210, sat: 55, light: 60, type: 'ice',     size: 0.85 },
  { id: 'planet_17_pa99',          hue: 270, sat: 80, light: 45, type: 'gas',     size: 0.92 },
  { id: 'planet_18_m31uls',        hue: 190, sat: 85, light: 48, type: 'earth',   size: 0.95 },
  { id: 'planet_19_xiannv_giant',  hue: 300, sat: 75, light: 50, type: 'jupiter', size: 0.98 },
  { id: 'planet_20_m51_1',         hue: 5,   sat: 92, light: 42, type: 'lava',    size: 0.85 },
  { id: 'planet_21_m51uls',        hue: 120, sat: 65, light: 38, type: 'gas',     size: 0.92 },
  { id: 'planet_22_woxuan_a',      hue: 48,  sat: 92, light: 54, type: 'saturn',  size: 0.95 },
  { id: 'planet_23_woxuan_core',   hue: 280, sat: 40, light: 18, type: 'core',    size: 0.98 },
];

for (let pi = 0; pi < planets.length; pi++) {
  const p = planets[pi];
  const rng = rand(pi * 7919 + 1);
  const cx = SIZE / 2, cy = SIZE / 2;
  const radius = SIZE / 2 * 0.9 * p.size;
  const pixels = Buffer.alloc(SIZE * SIZE * 4);
  
  function setPixel(x, y, color) {
    if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
    const off = (y * SIZE + x) * 4;
    const existing = [pixels[off], pixels[off + 1], pixels[off + 2], pixels[off + 3]];
    const blended = blend(existing, color);
    pixels[off] = blended[0];
    pixels[off + 1] = blended[1];
    pixels[off + 2] = blended[2];
    pixels[off + 3] = blended[3];
  }

  function fillCircle(sx, sy, sr, color) {
    const minX = Math.max(0, Math.floor(sx - sr));
    const maxX = Math.min(SIZE - 1, Math.ceil(sx + sr));
    const minY = Math.max(0, Math.floor(sy - sr));
    const maxY = Math.min(SIZE - 1, Math.ceil(sy + sr));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x - sx, dy = y - sy;
        if (dx * dx + dy * dy <= sr * sr) {
          const dist = Math.sqrt(dx * dx + dy * dy) / sr;
          const alpha = Math.max(0, 1 - dist) * color[3];
          setPixel(x, y, [color[0], color[1], color[2], alpha]);
        }
      }
    }
  }

  function fillEllipse(ox, oy, rx, ry, rotation, color) {
    const cosA = Math.cos(rotation), sinA = Math.sin(rotation);
    const minX = Math.max(0, Math.floor(ox - Math.max(rx, ry)));
    const maxX = Math.min(SIZE - 1, Math.ceil(ox + Math.max(rx, ry)));
    const minY = Math.max(0, Math.floor(oy - Math.max(rx, ry)));
    const maxY = Math.min(SIZE - 1, Math.ceil(oy + Math.max(rx, ry)));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const lx = (x - ox) * cosA + (y - oy) * sinA;
        const ly = -(x - ox) * sinA + (y - oy) * cosA;
        const d = (lx * lx) / (rx * rx) + (ly * ly) / (ry * ry);
        if (d <= 1) {
          setPixel(x, y, color);
        }
      }
    }
  }

  // --- planet base sphere ---
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = (x - cx) / radius;
      const dy = (y - cy) / radius;
      const dist = dx * dx + dy * dy;
      if (dist <= 1) {
        // Lighting: top-left highlight, bottom-right shadow
        const lightFactor = 0.5 - dx * 0.25 - dy * 0.25 + (1 - dist) * 0.3;
        const l = Math.max(15, Math.min(95, p.light + lightFactor * 35));
        const s = p.sat + lightFactor * 5;
        setPixel(x, y, hsla(p.hue, s, l, 1));
      }
    }
  }

  // --- textures ---
  if (p.type === 'rocky') {
    for (let i = 0; i < 25; i++) {
      const sx = cx + (rng() - 0.5) * radius * 1.6;
      const sy = cy + (rng() - 0.5) * radius * 1.6;
      const sr = rng() * radius * 0.12 + 2;
      fillCircle(sx, sy, sr, hsla(p.hue + 20, 15, p.light + rng() * 20 - 10, 0.4));
    }
  } else if (p.type === 'earth') {
    for (let i = 0; i < 10; i++) {
      const ex = cx + (rng() - 0.5) * radius * 1.3;
      const ey = cy + (rng() - 0.5) * radius * 1.3;
      fillEllipse(ex, ey, radius * (0.1 + rng() * 0.35), radius * (0.05 + rng() * 0.2), rng() * Math.PI, hsla(120, 45, 32, 0.45));
    }
    for (let i = 0; i < 8; i++) {
      const wx = cx + (rng() - 0.5) * radius * 1.2;
      const wy = cy + (rng() - 0.5) * radius * 1.2;
      fillEllipse(wx, wy, radius * 0.14, radius * 0.05, rng() * Math.PI, hsla(0, 0, 92, 0.3));
    }
  } else if (p.type === 'gas') {
    const bandCount = 7;
    for (let i = 0; i < bandCount; i++) {
      const by = cy - radius + i * radius * 0.28 + rng() * radius * 0.08;
      const bh = radius * (0.04 + rng() * 0.06);
      const col = hsla(p.hue + (i % 2 === 0 ? 25 : -20), p.sat, p.light + (i % 3 - 1) * 12, 0.35);
      const minBX = Math.max(0, Math.floor(cx - radius));
      const maxBX = Math.min(SIZE - 1, Math.ceil(cx + radius));
      for (let bx = minBX; bx <= maxBX; bx++) {
        const dx = (bx - cx) / radius;
        if (dx * dx <= 1) {
          for (let bdy = 0; bdy < Math.ceil(bh); bdy++) {
            setPixel(bx, Math.floor(by + bdy), col);
          }
        }
      }
    }
  } else if (p.type === 'jupiter') {
    const bands = [0.07, 0.05, 0.10, 0.04, 0.08, 0.06, 0.09, 0.05, 0.07];
    let y = cy - radius;
    bands.forEach(bw => {
      const col = hsla(p.hue + rng() * 40 - 20, p.sat, p.light + rng() * 20 - 10, 0.4);
      const bh = radius * bw;
      const minBX = Math.max(0, Math.floor(cx - radius));
      const maxBX = Math.min(SIZE - 1, Math.ceil(cx + radius));
      for (let bx = minBX; bx <= maxBX; bx++) {
        const dx = (bx - cx) / radius;
        if (dx * dx <= 1) {
          for (let bdy = 0; bdy < Math.ceil(bh); bdy++) {
            setPixel(bx, Math.floor(y + bdy), col);
          }
        }
      }
      y += bh + radius * 0.015;
    });
    // Great spot
    const spotX = cx + radius * 0.28, spotY = cy - radius * 0.08;
    fillEllipse(spotX, spotY, radius * 0.16, radius * 0.09, 0, hsla(8, 75, 48, 0.7));
  } else if (p.type === 'saturn') {
    for (let i = 0; i < 5; i++) {
      const by = cy - radius + i * radius * 0.35;
      const bh = radius * 0.06;
      const col = hsla(p.hue + i * 12, p.sat, p.light + i * 6, 0.3);
      const minBX = Math.max(0, Math.floor(cx - radius));
      const maxBX = Math.min(SIZE - 1, Math.ceil(cx + radius));
      for (let bx = minBX; bx <= maxBX; bx++) {
        const dx = (bx - cx) / radius;
        if (dx * dx <= 1) {
          for (let bdy = 0; bdy < Math.ceil(bh); bdy++) {
            setPixel(bx, Math.floor(by + bdy), col);
          }
        }
      }
    }
    // Rings
    const ringInner = radius * 1.05;
    const ringOuter = radius * 1.35;
    const ringYScale = 0.28;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const rdx = x - cx, rdy = (y - cy) / ringYScale;
        const rdist = Math.sqrt(rdx * rdx + rdy * rdy);
        if (rdist >= ringInner && rdist <= ringOuter) {
          const t = (rdist - ringInner) / (ringOuter - ringInner);
          const alpha = 0.75 * (1 - Math.abs(t - 0.5) * 2);
          setPixel(x, y, hsla(p.hue + 5, 40, 62, alpha));
        }
      }
    }
  } else if (p.type === 'ice') {
    for (let i = 0; i < 18; i++) {
      const ix = cx + (rng() - 0.5) * radius * 1.4;
      const iy = cy + (rng() - 0.5) * radius * 1.4;
      fillCircle(ix, iy, radius * (0.05 + rng() * 0.1), hsla(210, 15, 88, 0.35));
    }
  } else if (p.type === 'cloudy') {
    for (let i = 0; i < 10; i++) {
      const wx = cx + (rng() - 0.5) * radius * 1.2;
      const wy = cy + (rng() - 0.5) * radius * 1.2;
      fillEllipse(wx, wy, radius * 0.18, radius * 0.07, rng() * Math.PI, hsla(50, 25, 82, 0.4));
    }
  } else if (p.type === 'dust') {
    for (let i = 0; i < 35; i++) {
      const dx = cx + (rng() - 0.5) * radius * 1.1;
      const dy = cy + (rng() - 0.5) * radius * 1.1;
      fillCircle(dx, dy, 1 + rng() * 3, hsla(p.hue + rng() * 50, 50, 55 + rng() * 30, 0.85));
    }
  } else if (p.type === 'lava') {
    for (let i = 0; i < 18; i++) {
      const lx = cx + (rng() - 0.5) * radius * 1.3;
      const ly = cy + (rng() - 0.5) * radius * 1.3;
      const lr = radius * (0.05 + rng() * 0.1);
      const inner = hsla(30, 100, 65, 0.85);
      const outer = hsla(5, 75, 30, 0.15);
      // radial fill with falloff
      const minX = Math.max(0, Math.floor(lx - lr));
      const maxX = Math.min(SIZE - 1, Math.ceil(lx + lr));
      const minY = Math.max(0, Math.floor(ly - lr));
      const maxY = Math.min(SIZE - 1, Math.ceil(ly + lr));
      for (let yy = minY; yy <= maxY; yy++) {
        for (let xx = minX; xx <= maxX; xx++) {
          const ddx = xx - lx, ddy = yy - ly;
          if (ddx * ddx + ddy * ddy <= lr * lr) {
            const t = Math.sqrt(ddx * ddx + ddy * ddy) / lr;
            const color = [
              Math.round(inner[0] * (1 - t) + outer[0] * t),
              Math.round(inner[1] * (1 - t) + outer[1] * t),
              Math.round(inner[2] * (1 - t) + outer[2] * t),
              Math.round(inner[3] * (1 - t) + outer[3] * t),
            ];
            setPixel(xx, yy, color);
          }
        }
      }
    }
  } else if (p.type === 'core') {
    for (let i = 0; i < 5; i++) {
      const sx = cx + (rng() - 0.5) * radius * 0.7;
      const sy = cy + (rng() - 0.5) * radius * 0.7;
      const sr = radius * 0.3;
      const inner = hsla(280, 85, 60, 0.55);
      const outer = hsla(280, 10, 14, 0);
      const minX = Math.max(0, Math.floor(sx - sr));
      const maxX = Math.min(SIZE - 1, Math.ceil(sx + sr));
      const minY = Math.max(0, Math.floor(sy - sr));
      const maxY = Math.min(SIZE - 1, Math.ceil(sy + sr));
      for (let yy = minY; yy <= maxY; yy++) {
        for (let xx = minX; xx <= maxX; xx++) {
          const ddx = xx - sx, ddy = yy - sy;
          if (ddx * ddx + ddy * ddy <= sr * sr) {
            const t = Math.sqrt(ddx * ddx + ddy * ddy) / sr;
            const col = [
              Math.round(inner[0] * (1 - t) + outer[0] * t),
              Math.round(inner[1] * (1 - t) + outer[1] * t),
              Math.round(inner[2] * (1 - t) + outer[2] * t),
              Math.round(inner[3] * (1 - t) + outer[3] * t),
            ];
            setPixel(xx, yy, col);
          }
        }
      }
    }
    // Bright core
    fillCircle(cx, cy, radius * 0.22, hsla(320, 100, 70, 0.85));
  }

  // --- highlight ---
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const dx = (x - cx) / radius;
      const dy = (y - cy) / radius;
      const dist = dx * dx + dy * dy;
      if (dist <= 1) {
        const hx = -0.3, hy = -0.35;
        const hdist = (dx - hx) * (dx - hx) + (dy - hy) * (dy - hy);
        const highlight = Math.max(0, 1 - hdist * 2.5) * 0.22;
        if (highlight > 0) {
          setPixel(x, y, hsla(0, 0, 100, highlight));
        }
      }
    }
  }

  const filename = p.id + '.png';
  const png = createPNG(pixels);
  fs.writeFileSync(path.join(OUT_DIR, filename), png);
  console.log(`[${pi + 1}/${planets.length}] ${filename}`);
}

console.log('Done! All 24 planets generated in src/assets/');
