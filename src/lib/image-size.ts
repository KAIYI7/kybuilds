// Intrinsic size of an image in public/, read at build time so every <img> can
// carry width and height and the browser reserves its space before it loads.
// Handles the formats the site uses: JPEG (SOF marker), PNG (IHDR) and SVG
// (root width/height, else viewBox). Paths are site paths such as
// /projects/kaipay/dashboard.jpg.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ImageSize {
  width: number;
  height: number;
}

const cache = new Map<string, ImageSize>();

export function imageSize(src: string): ImageSize {
  const hit = cache.get(src);
  if (hit) return hit;
  const file = join(process.cwd(), 'public', decodeURIComponent(src.split(/[?#]/)[0]));
  const data = readFileSync(file);
  const size = png(data) ?? jpeg(data) ?? svg(data);
  if (!size) throw new Error(`imageSize: cannot read the dimensions of ${src}`);
  cache.set(src, size);
  return size;
}

function png(b: Buffer): ImageSize | undefined {
  if (b.length < 24 || b.readUInt32BE(0) !== 0x89504e47 || b.toString('ascii', 12, 16) !== 'IHDR') return;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

function jpeg(b: Buffer): ImageSize | undefined {
  if (b.length < 4 || b[0] !== 0xff || b[1] !== 0xd8) return;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return;
    const marker = b[i + 1];
    if (marker === 0xff) {
      i += 1; // fill byte
      continue;
    }
    // Markers without a length segment.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
      i += 2;
      continue;
    }
    // SOF0–SOF15, except DHT (C4), JPG (C8) and DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
}

function svg(b: Buffer): ImageSize | undefined {
  const root = b.toString('utf8').match(/<svg\b[^>]*>/i)?.[0];
  if (!root) return;
  const attr = (name: string) => root.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']*)["']`, 'i'))?.[1];
  const px = (v?: string) => (v && /^\s*[\d.]+\s*(px)?\s*$/.test(v) ? parseFloat(v) : undefined);
  const width = px(attr('width'));
  const height = px(attr('height'));
  if (width && height) return { width, height };
  const box = attr('viewBox')?.trim().split(/[\s,]+/).map(Number);
  if (box && box.length === 4 && box[2] > 0 && box[3] > 0) return { width: box[2], height: box[3] };
}
