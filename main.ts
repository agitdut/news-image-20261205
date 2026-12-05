// The Daily World — one page that sums up Saturday 5 December 2026.
//
// A newspaper front page drawn entirely in code: no image is copied in, no
// network is used, and the same bytes come out of every run. The stories are
// the day's verified news: the Supreme Court declining to halt the Fort Hood
// execution (firing squad set for 1 p.m. CT), winter rains flooding Gaza's
// displacement camps, Kim Jong Un wrapping up his first state visit to China,
// Germany summoning Russia's envoy after a Kyiv strike damaged its embassy,
// SpaceX's Falcon 9 carrying the NROL-132 mission from Vandenberg, Gukesh
// drawing Game 9 of the World Chess Championship, and the day's briefs
// (Bolton's six-month sentence, Bitcoin sliding, a M5.5 quake in central
// Turkey, four cheetah cubs born at Kuno). 5 December is also World Soil Day
// and International Volunteer Day.
//
// Run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program writes entry.png (1024x1024, under 1 MiB) to that directory.

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

// ---------------------------------------------------------------- palette ---
const PAPER = 0xf6f1e3; // warm newsprint
const PANEL = 0xfffdf4; // story panels
const INK = 0x171512; // near-black text
const SOFT = 0x4d463c; // deck text
const RED = 0xa81e23; // masthead rule + kickers
const BLUE = 0x1f4e79; // sky / links of the page
const SKY = 0x9fc4de; // light sky in drawings
const GOLD = 0xc9a227;
const GREEN = 0x2e6b34;
const GREY = 0x8a8378;
const DARKBLUE = 0x14263e; // night sky for the rocket panel

// ------------------------------------------------------------ 5x7 bitmap font
// Each glyph is 7 rows of 5 bits, '#' on, '.' off. Uppercase, digits and the
// punctuation this page needs. Hand-drawn for this entry.
const FONT: Record<string, string[]> = {
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  C: ['.###.', '#...#', '#....', '#....', '#....', '#...#', '.###.'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
  E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  F: ['#####', '#....', '#....', '####.', '#....', '#....', '#....'],
  G: ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.####'],
  H: ['#...#', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  I: ['.###.', '..#..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'],
  O: ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  P: ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
  Q: ['.###.', '#...#', '#...#', '#...#', '#.#.#', '#..#.', '.##.#'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
  S: ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
  T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  U: ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
  V: ['#...#', '#...#', '#...#', '#...#', '#...#', '.#.#.', '..#..'],
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'],
  X: ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
  Y: ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
  Z: ['#####', '....#', '...#.', '..#..', '.#...', '#....', '#####'],
  '0': ['.###.', '#...#', '#..##', '#.#.#', '##..#', '#...#', '.###.'],
  '1': ['..#..', '.##..', '..#..', '..#..', '..#..', '..#..', '.###.'],
  '2': ['.###.', '#...#', '....#', '..##.', '.#...', '#....', '#####'],
  '3': ['#####', '...#.', '..#..', '...#.', '....#', '#...#', '.###.'],
  '4': ['...#.', '..##.', '.#.#.', '#..#.', '#####', '...#.', '...#.'],
  '5': ['#####', '#....', '####.', '....#', '....#', '#...#', '.###.'],
  '6': ['..##.', '.#...', '#....', '####.', '#...#', '#...#', '.###.'],
  '7': ['#####', '....#', '...#.', '..#..', '.#...', '.#...', '.#...'],
  '8': ['.###.', '#...#', '#...#', '.###.', '#...#', '#...#', '.###.'],
  '9': ['.###.', '#...#', '#...#', '.####', '....#', '...#.', '.##..'],
  ' ': ['.....', '.....', '.....', '.....', '.....', '.....', '.....'],
  '.': ['.....', '.....', '.....', '.....', '.....', '.##..', '.##..'],
  ',': ['.....', '.....', '.....', '.....', '.##..', '..#..', '.#...'],
  ':': ['.....', '.##..', '.##..', '.....', '.##..', '.##..', '.....'],
  ';': ['.....', '.##..', '.##..', '.....', '.##..', '..#..', '.#...'],
  '-': ['.....', '.....', '.....', '#####', '.....', '.....', '.....'],
  "'": ['..#..', '..#..', '.#...', '.....', '.....', '.....', '.....'],
  '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  '?': ['.###.', '#...#', '....#', '..##.', '..#..', '.....', '..#..'],
  '(': ['...#.', '..#..', '.#...', '.#...', '.#...', '..#..', '...#.'],
  ')': ['.#...', '..#..', '...#.', '...#.', '...#.', '..#..', '.#...'],
  '/': ['....#', '...#.', '...#.', '..#..', '.#...', '.#...', '#....'],
  '&': ['.##..', '#..#.', '#.#..', '.#...', '#.#.#', '#..#.', '.##.#'],
  '%': ['##..#', '##.#.', '...#.', '..#..', '.#...', '#.##.', '#..##'],
  $: ['..#..', '.####', '#.#..', '.###.', '..#.#', '####.', '..#..'],
  '+': ['.....', '..#..', '..#..', '#####', '..#..', '..#..', '.....'],
  '=': ['.....', '.....', '#####', '.....', '#####', '.....', '.....'],
  '\u2022': ['.....', '.....', '.##..', '.##..', '.##..', '.....', '.....'],
};

// ------------------------------------------------------------------- canvas ---
const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

function rgb(c: number): [number, number, number] {
  return [(c >> 16) & 0xff, (c >> 8) & 0xff, c & 0xff];
}
function setPx(x: number, y: number, c: number): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const [r, g, b] = rgb(c);
  const i = (y * W + x) * 3;
  px[i] = r;
  px[i + 1] = g;
  px[i + 2] = b;
}
function fillRect(x: number, y: number, w: number, h: number, c: number): void {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) setPx(xx, yy, c);
}
function strokeRect(x: number, y: number, w: number, h: number, c: number, t = 2): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}
function hline(x: number, y: number, w: number, c: number, t = 1): void {
  fillRect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: number, t = 1): void {
  fillRect(x, y, t, h, c);
}
// Bresenham line.
function line(x0: number, y0: number, x1: number, y1: number, c: number, t = 1): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    fillRect(x - ((t - 1) >> 1), y - ((t - 1) >> 1), t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}
function disc(cx: number, cy: number, r: number, c: number): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) setPx(cx + x, cy + y, c);
  }
}
function ring(cx: number, cy: number, r: number, c: number, t = 2): void {
  for (let a = 0; a < 360; a += 2) {
    const rad = (a * Math.PI) / 180;
    fillRect(Math.round(cx + r * Math.cos(rad)) - ((t - 1) >> 1), Math.round(cy + r * Math.sin(rad)) - ((t - 1) >> 1), t, t, c);
  }
}
// Filled triangle by scanline interpolation.
function tri(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number): void {
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  for (let y = minY; y <= maxY; y++) {
    const xs: number[] = [];
    const edges: [number, number, number, number][] = [
      [x0, y0, x1, y1],
      [x1, y1, x2, y2],
      [x2, y2, x0, y0],
    ];
    for (const [ax, ay, bx, by] of edges) {
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
      }
    }
    if (xs.length >= 2) {
      const lo = Math.floor(Math.min(...xs));
      const hi = Math.ceil(Math.max(...xs));
      for (let x = lo; x <= hi; x++) setPx(x, y, c);
    }
  }
}

// --------------------------------------------------------------------- text ---
function charWidth(scale: number): number {
  return 6 * scale;
}
function textWidth(s: string, scale: number): number {
  return s.length * charWidth(scale) - scale;
}
function drawChar(x: number, y: number, ch: string, scale: number, c: number): void {
  const g = FONT[ch] ?? FONT['?']!;
  for (let row = 0; row < 7; row++) {
    const bits = g[row]!;
    for (let col = 0; col < 5; col++) {
      if (bits[col] === '#') fillRect(x + col * scale, y + row * scale, scale, scale, c);
    }
  }
}
function drawText(x: number, y: number, s: string, scale: number, c: number): void {
  let cx = x;
  for (const ch of s) {
    drawChar(cx, y, ch, scale, c);
    cx += charWidth(scale);
  }
}
function drawTextCentered(cx: number, y: number, s: string, scale: number, c: number): void {
  drawText(cx - Math.floor(textWidth(s, scale) / 2), y, s, scale, c);
}
// Greedy word wrap; returns the lines drawn.
function drawWrapped(x: number, y: number, s: string, scale: number, c: number, maxW: number, leading: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : cur + ' ' + w;
    if (textWidth(next, scale) <= maxW) {
      cur = next;
    } else {
      if (cur !== '') lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  lines.forEach((ln, i) => drawText(x, y + i * leading, ln, scale, c));
  return lines;
}

// ------------------------------------------------------------- illustrations --
// Courthouse pediment + columns (lead story art).
function drawCourthouse(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, SKY);
  const base = y + h - 14;
  // Steps.
  fillRect(x + 8, base, w - 16, 6, GREY);
  fillRect(x + 16, base - 6, w - 32, 6, 0xd8d2c4);
  // Columns.
  const colW = 16;
  const n = 5;
  const gap = (w - 40 - n * colW) / (n - 1);
  for (let i = 0; i < n; i++) {
    const cx = x + 20 + i * (colW + gap);
    fillRect(cx, y + 52, colW, base - 6 - (y + 52), PANEL);
    fillRect(cx - 3, y + 48, colW + 6, 5, PANEL);
    fillRect(cx - 3, base - 11, colW + 6, 5, PANEL);
  }
  // Pediment.
  tri(x + 6, y + 48, x + w - 6, y + 48, x + w / 2, y + 8, RED);
  disc(x + w / 2, y + 34, 7, GOLD);
  // Door.
  fillRect(x + w / 2 - 14, base - 44, 28, 38, INK);
}
// Rain cloud over tents (Gaza story art). All coordinates are rounded:
// a fractional pixel index is silently ignored by a typed array.
function drawRainCamp(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, 0xdfe9ee);
  disc(Math.round(x + w * 0.3), y + 34, 30, 0x5a6b7a);
  disc(Math.round(x + w * 0.52), y + 26, 36, 0x5a6b7a);
  disc(Math.round(x + w * 0.72), y + 36, 28, 0x5a6b7a);
  fillRect(Math.round(x + w * 0.18), y + 34, Math.round(w * 0.62), 26, 0x5a6b7a);
  for (let i = 0; i < 9; i++) {
    const rx = x + 16 + i * ((w - 32) / 9);
    line(Math.round(rx), y + 66, Math.round(rx - 8), y + 92, BLUE, 3);
  }
  // Two tents.
  tri(x + 18, y + h - 12, x + 62, y + h - 12, x + 40, y + h - 52, 0xc96f2e);
  tri(x + w - 66, y + h - 12, x + w - 22, y + h - 12, x + w - 44, y + h - 46, 0x7a5a34);
  // Puddle.
  fillRect(x + 10, y + h - 8, w - 20, 4, BLUE);
}
// Two small flags: China and North Korea (Kim visit art).
function drawFlags(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, PANEL);
  const fw = Math.floor(w * 0.42);
  const fh = Math.floor(h * 0.52);
  const fy = y + 18;
  // China: red field, one gold star.
  const cx = x + 8;
  fillRect(cx, fy, fw, fh, 0xde2910);
  drawStar(cx + 16, fy + 16, 9, GOLD);
  drawStar(cx + 34, fy + 10, 4, GOLD);
  drawStar(cx + 42, fy + 20, 4, GOLD);
  drawStar(cx + 36, fy + 32, 4, GOLD);
  // North Korea: blue-white-red-white-blue stripes.
  const kx = x + w - 8 - fw;
  const stripe = Math.floor(fh / 5);
  fillRect(kx, fy, fw, stripe, 0x024fa2);
  fillRect(kx, fy + stripe, fw, stripe, 0xffffff);
  fillRect(kx, fy + 2 * stripe, fw, stripe * 2, 0xed1c24);
  fillRect(kx, fy + 4 * stripe, fw, stripe, 0xffffff);
  fillRect(kx, fy + 5 * stripe - stripe, fw, stripe, 0x024fa2);
  disc(kx + Math.floor(fw / 2), fy + Math.floor(fh / 2), 12, 0xffffff);
  drawStar(kx + Math.floor(fw / 2), fy + Math.floor(fh / 2), 8, 0xed1c24);
  // Poles.
  vline(cx + fw + 2, fy - 6, fh + 26, INK, 3);
  vline(kx - 5, fy - 6, fh + 26, INK, 3);
  // Handshake line under the flags.
  hline(x + 10, y + h - 22, w - 20, RED, 3);
  drawTextCentered(x + w / 2, y + h - 16, 'BEIJING', 1, SOFT);
}
function drawStar(cx: number, cy: number, r: number, c: number): void {
  // Five-point star approximated with a disc and four spikes.
  disc(cx, cy, Math.max(2, Math.floor(r * 0.45)), c);
  for (let a = -90; a < 270; a += 72) {
    const rad = (a * Math.PI) / 180;
    line(cx, cy, Math.round(cx + r * Math.cos(rad)), Math.round(cy + r * Math.sin(rad)), c, 2);
  }
}
// Embassy building with the German flag (Kyiv story art).
function drawEmbassy(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, 0xe8e2d2);
  const bw = Math.floor(w * 0.6);
  const bx = x + Math.floor((w - bw) / 2);
  const by = y + 26;
  const bh = h - 52;
  fillRect(bx, by, bw, bh, 0xcfc7b2);
  strokeRect(bx, by, bw, bh, INK, 2);
  // Windows.
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      fillRect(bx + 12 + c * 22, by + 12 + r * 20, 12, 12, BLUE);
    }
  }
  // Crack from the strike.
  line(bx + bw - 8, by + 4, bx + bw - 26, by + 34, INK, 3);
  line(bx + bw - 26, by + 34, bx + bw - 10, by + 58, INK, 3);
  // Flag pole + German flag.
  vline(bx + bw - 12, by - 22, 26, INK, 3);
  const fx = bx + bw - 10;
  fillRect(fx, by - 22, 34, 6, 0x000000);
  fillRect(fx, by - 16, 34, 6, 0xdd0000);
  fillRect(fx, by - 10, 34, 6, 0xffce00);
}
// Rocket lifting off at dusk (SpaceX story art).
function drawRocket(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, DARKBLUE);
  // Stars.
  const stars: [number, number][] = [
    [0.12, 0.14], [0.3, 0.08], [0.55, 0.18], [0.78, 0.1], [0.9, 0.26], [0.2, 0.32], [0.66, 0.34], [0.86, 0.5],
  ];
  for (const [fx, fy] of stars) disc(Math.round(x + fx * w), Math.round(y + fy * h), 2, 0xffffff);
  const cx = x + Math.floor(w / 2);
  const top = y + 14;
  // Flame (kept inside the panel: tip at top+104, art height is 120).
  tri(cx - 10, top + 92, cx + 10, top + 92, cx, top + 104, 0xff7a1a);
  tri(cx - 6, top + 92, cx + 6, top + 92, cx, top + 98, GOLD);
  // Body.
  fillRect(cx - 11, top + 26, 22, 66, 0xf2f2f2);
  tri(cx - 11, top + 26, cx + 11, top + 26, cx, top, 0xd43d2a);
  // Window.
  ring(cx, top + 44, 6, BLUE, 3);
  disc(cx, top + 44, 3, BLUE);
  // Fins.
  tri(cx - 11, top + 66, cx - 26, top + 96, cx - 11, top + 92, 0xd43d2a);
  tri(cx + 11, top + 66, cx + 26, top + 96, cx + 11, top + 92, 0xd43d2a);
  // Ground smoke.
  disc(cx - 26, y + h - 12, 10, 0x8a8378);
  disc(cx + 24, y + h - 10, 12, 0x8a8378);
  disc(cx, y + h - 8, 14, 0x9a9388);
}
// Chess board with two pieces (championship story art).
function drawChess(x: number, y: number, w: number, h: number): void {
  fillRect(x, y, w, h, PANEL);
  const bs = Math.min(w, h) - 24;
  const cell = Math.floor(bs / 8);
  const bx = x + Math.floor((w - cell * 8) / 2);
  const by = y + 10;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 0) fillRect(bx + c * cell, by + r * cell, cell, cell, 0xeadfc2);
      else fillRect(bx + c * cell, by + r * cell, cell, cell, 0x6b4a2f);
    }
  }
  strokeRect(bx, by, cell * 8, cell * 8, INK, 2);
  // White king on d4, black pawn on e5.
  const kx = bx + 3 * cell + Math.floor(cell / 2);
  const ky = by + 4 * cell + Math.floor(cell / 2);
  disc(kx, ky - 6, 7, 0xffffff);
  fillRect(kx - 1, ky - 14, 2, 10, 0xffffff);
  fillRect(kx - 5, ky - 11, 10, 2, 0xffffff);
  fillRect(kx - 8, ky + 2, 16, 4, 0xffffff);
  const px2 = bx + 4 * cell + Math.floor(cell / 2);
  const py2 = by + 3 * cell + Math.floor(cell / 2);
  disc(px2, py2 - 4, 6, INK);
  fillRect(px2 - 7, py2 + 2, 14, 4, INK);
}

// ------------------------------------------------------------------- layout ---
function kicker(x: number, y: number, s: string): void {
  drawText(x, y, s, 1, RED);
}
function headline(x: number, y: number, s: string, scale: number, maxW: number): number {
  const lines = drawWrapped(x, y, s, scale, INK, maxW, 7 * scale + 4);
  return y + lines.length * (7 * scale + 4);
}
function deck(x: number, y: number, s: string, maxW: number): void {
  drawWrapped(x, y, s, 2, SOFT, maxW, 18);
}

function build(): void {
  fillRect(0, 0, W, H, PAPER);
  const M = 28; // page margin

  // ---- masthead ----
  hline(M, 18, W - 2 * M, INK, 3);
  drawTextCentered(W / 2, 30, 'THE DAILY WORLD', 7, INK);
  hline(M, 88, W - 2 * M, RED, 4);
  drawTextCentered(W / 2, 98, 'SATURDAY, 5 DECEMBER 2026', 2, RED);
  drawText(M, 98, 'ONE DAY - ONE PAGE', 1, SOFT);
  drawText(W - M - textWidth('WORLD SOIL DAY', 1), 98, 'WORLD SOIL DAY', 1, SOFT);
  hline(M, 118, W - 2 * M, INK, 2);

  // ---- lead story: Fort Hood execution ----
  const leadY = 132;
  const leadH = 268;
  fillRect(M, leadY, W - 2 * M, leadH, PANEL);
  strokeRect(M, leadY, W - 2 * M, leadH, INK, 2);
  kicker(M + 16, leadY + 14, 'UNITED STATES - TOP STORY');
  const artW = 300;
  const artX = W - M - 16 - artW;
  drawCourthouse(artX, leadY + 44, artW, leadH - 60);
  const tx = M + 16;
  const tw = artX - tx - 24;
  let y = leadY + 40;
  y = headline(tx, y, 'COURT CLEARS FORT HOOD EXECUTION', 4, tw);
  deck(tx, y + 10, 'SUPREME COURT DECLINES TO HALT IT. FIRING SQUAD SET FOR 1 P.M. TODAY IN TEXAS.', tw);
  drawText(tx, leadY + leadH - 28, 'ARMY RESCHEDULED IT AFTER A COURT LIFTED THE STAY.', 1, SOFT);

  // ---- second row: Gaza + Kim ----
  const row2Y = leadY + leadH + 14;
  const row2H = 236;
  const halfW = Math.floor((W - 2 * M - 14) / 2);
  // Gaza panel.
  fillRect(M, row2Y, halfW, row2H, PANEL);
  strokeRect(M, row2Y, halfW, row2H, INK, 2);
  kicker(M + 14, row2Y + 12, 'MIDDLE EAST');
  drawRainCamp(M + 14, row2Y + 92, halfW - 28, 128);
  headline(M + 14, row2Y + 34, 'RAINS FLOOD GAZA CAMPS', 3, halfW - 28);
  deck(M + 14, row2Y + 72, 'FAMILIES FACE RISING WATER', halfW - 28);
  // Kim panel.
  const kimX = M + halfW + 14;
  fillRect(kimX, row2Y, halfW, row2H, PANEL);
  strokeRect(kimX, row2Y, halfW, row2H, INK, 2);
  kicker(kimX + 14, row2Y + 12, 'ASIA');
  drawFlags(kimX + 14, row2Y + 92, halfW - 28, 128);
  headline(kimX + 14, row2Y + 34, 'KIM WRAPS UP CHINA VISIT', 3, halfW - 28);
  deck(kimX + 14, row2Y + 72, 'STATE VISIT ENDS AFTER XI TALKS', halfW - 28);

  // ---- third row: Germany + SpaceX + Chess ----
  const row3Y = row2Y + row2H + 14;
  const row3H = 236;
  const thirdW = Math.floor((W - 2 * M - 28) / 3);
  const panels: { x: number; kick: string; head: string; deck: string; art: (x: number, y: number, w: number, h: number) => void }[] = [
    {
      x: M,
      kick: 'EUROPE',
      head: 'GERMANY SUMMONS RUSSIAN ENVOY',
      deck: 'GERMAN EMBASSY DAMAGED',
      art: drawEmbassy,
    },
    {
      x: M + thirdW + 14,
      kick: 'SPACE',
      head: 'SPACEX TO LAUNCH SPY SATELLITES',
      deck: 'FALCON 9 LIFTS OFF TODAY',
      art: drawRocket,
    },
    {
      x: M + 2 * (thirdW + 14),
      kick: 'SPORT',
      head: 'GUKESH DRAWS GAME 9',
      deck: 'SINDAROV LEADS BY TWO',
      art: drawChess,
    },
  ];
  for (const p of panels) {
    fillRect(p.x, row3Y, thirdW, row3H, PANEL);
    strokeRect(p.x, row3Y, thirdW, row3H, INK, 2);
    kicker(p.x + 12, row3Y + 12, p.kick);
    p.art(p.x + 12, row3Y + 100, thirdW - 24, 120);
    headline(p.x + 12, row3Y + 32, p.head, 2, thirdW - 24);
    deck(p.x + 12, row3Y + 78, p.deck, thirdW - 24);
  }

  // ---- briefs strip ----
  const brY = row3Y + row3H + 14;
  const brH = 82;
  fillRect(M, brY, W - 2 * M, brH, INK);
  drawText(M + 14, brY + 12, 'IN BRIEF', 2, GOLD);
  const briefs = [
    'BOLTON GETS 6 MONTHS IN PRISON',
    'BITCOIN SLIDES ON SECURITY FEARS',
    'M5.5 QUAKE SHAKES CENTRAL TURKEY',
    'FOUR CHEETAH CUBS BORN AT KUNO',
  ];
  const bw = Math.floor((W - 2 * M - 28 - 170) / 4);
  briefs.forEach((b, i) => {
    const bx = M + 170 + i * (bw + 8);
    drawWrapped(bx, brY + 12, b, 1, 0xffffff, bw, 11);
    if (i < 3) vline(bx + bw + 2, brY + 10, brH - 20, 0x555045, 1);
  });
  // Footer.
  drawTextCentered(W / 2, brY + brH + 10, 'EVERY STORY HAPPENED OR WAS FIRST REPORTED ON SATURDAY 5 DECEMBER 2026', 1, SOFT);
}

// ---------------------------------------------------------------------- png ---
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE.push(c >>> 0);
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------- main ---
build();
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
console.error(`wrote entry.png: ${png.length} bytes, ${W}x${H}`);
if (png.length > 1048576) console.error('picture cap: entry.png is over 1 MiB');
