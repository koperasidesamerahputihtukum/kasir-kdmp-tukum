// Generates valid PNG PWA icons (192x192, 512x512, maskable 512x512, apple-touch 180x180)
// using only built-in Node.js zlib (zero external dependencies).
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const PUBLIC_DIR = path.resolve(process.cwd(), 'client/public');
fs.mkdirSync(PUBLIC_DIR, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let j = 0; j < 8; j++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const idat = zlib.deflateSync(raw, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 0 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq)) : 0;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function renderIcon(size, maskable = false, rounded = false) {
  const buf = Buffer.alloc(size * size * 4);
  const bg = [21, 128, 61]; // #15803d
  const fg = [255, 255, 255];

  const scale = maskable ? 0.68 : 0.78;
  const half = size / 2;
  const normScale = (size / 2) * scale;

  // Hexagon vertices in normalized coords (-1..1)
  const hexR = 0.88;
  const hexVerts = [];
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 3;
    hexVerts.push([Math.cos(a) * hexR, Math.sin(a) * hexR]);
  }

  const cornerR = rounded ? size * 0.19 : 0;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;

      // Optional rounded corners for non-maskable icons
      let alpha = 255;
      if (cornerR > 0) {
        const cx = Math.min(Math.max(x + 0.5, cornerR), size - cornerR);
        const cy = Math.min(Math.max(y + 0.5, cornerR), size - cornerR);
        const cd = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (cd > cornerR + 0.5) {
          buf[idx + 3] = 0;
          continue;
        }
        if (cd > cornerR - 0.5) {
          alpha = Math.round(255 * Math.max(0, cornerR + 0.5 - cd));
        }
      }

      // Normalized coordinates centered at (0,0)
      const nx = (x + 0.5 - half) / normScale;
      const ny = (y + 0.5 - half) / normScale;

      // Hexagon outline
      let minHexDist = 999;
      for (let i = 0; i < 6; i++) {
        const [x1, y1] = hexVerts[i];
        const [x2, y2] = hexVerts[(i + 1) % 6];
        minHexDist = Math.min(minHexDist, distToSegment(nx, ny, x1, y1, x2, y2));
      }

      const aa = 1.4 / normScale;
      let whiteMix = 0;

      // Hex border
      const hexStroke = 0.068;
      if (minHexDist < hexStroke + aa) {
        whiteMix = Math.max(whiteMix, Math.min(1, (hexStroke + aa - minHexDist) / aa));
      }

      // Stylized market roof trapezoid
      if (ny >= -0.34 && ny <= -0.02) {
        const roofT = (ny - -0.34) / 0.32;
        const maxW = 0.36 + roofT * 0.14;
        if (Math.abs(nx) <= maxW) {
          // Cut two crisp vertical stripes for awning look
          const isStripe =
            Math.abs(nx - -0.18) < 0.048 || Math.abs(nx - 0.18) < 0.048 || Math.abs(nx) < 0.045;
          if (!isStripe || ny < -0.27) {
            whiteMix = 1;
          }
        }
      }

      // Awning base bar
      if (ny >= -0.02 && ny <= 0.06 && Math.abs(nx) <= 0.5) {
        whiteMix = 1;
      }

      // Bottom left & right cooperative chevron / leaves
      const dLeft = distToSegment(nx, ny, -0.46, 0.22, -0.02, 0.5);
      const dRight = distToSegment(nx, ny, 0.46, 0.22, 0.02, 0.5);
      const leafStroke = 0.072;
      const dLeaf = Math.min(dLeft, dRight);
      if (dLeaf < leafStroke + aa) {
        whiteMix = Math.max(whiteMix, Math.min(1, (leafStroke + aa - dLeaf) / aa));
      }

      // Subtle inner horizontal counter line
      const dCounter = distToSegment(nx, ny, -0.3, 0.22, 0.3, 0.22);
      if (dCounter < 0.04 + aa) {
        whiteMix = Math.max(whiteMix, Math.min(1, (0.04 + aa - dCounter) / aa));
      }

      // Subtle vertical pillars
      const dPillarL = distToSegment(nx, ny, -0.34, 0.06, -0.34, 0.22);
      const dPillarR = distToSegment(nx, ny, 0.34, 0.06, 0.34, 0.22);
      const dPillar = Math.min(dPillarL, dPillarR);
      if (dPillar < 0.04 + aa) {
        whiteMix = Math.max(whiteMix, Math.min(1, (0.04 + aa - dPillar) / aa));
      }

      buf[idx] = Math.round(bg[0] * (1 - whiteMix) + fg[0] * whiteMix);
      buf[idx + 1] = Math.round(bg[1] * (1 - whiteMix) + fg[1] * whiteMix);
      buf[idx + 2] = Math.round(bg[2] * (1 - whiteMix) + fg[2] * whiteMix);
      buf[idx + 3] = alpha;
    }
  }

  return encodePng(size, size, buf);
}

const outputs = [
  { name: 'pwa-192x192.png', size: 192, maskable: false, rounded: true },
  { name: 'pwa-512x512.png', size: 512, maskable: false, rounded: true },
  { name: 'pwa-maskable-512x512.png', size: 512, maskable: true, rounded: false },
  { name: 'apple-touch-icon.png', size: 180, maskable: false, rounded: false },
];

for (const out of outputs) {
  const png = renderIcon(out.size, out.maskable, out.rounded);
  const dest = path.join(PUBLIC_DIR, out.name);
  fs.writeFileSync(dest, png);
  console.log(`Generated ${out.name} (${png.length} bytes)`);
}
