// Geometric house roof + Euro tax ledger icon for PT IMT & IMT Jovem Calc.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1;
  const vy = y2 - y1;
  const wx = px - x1;
  const wy = py - y1;
  const len2 = vx * vx + vy * vy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, (wx * vx + wy * vy) / len2));
  const dx = px - (x1 + t * vx);
  const dy = py - (y1 + t * vy);
  return Math.hypot(dx, dy);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.042;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      const roofLeft = distToSegment(nx, ny, 0.20, 0.48, 0.50, 0.22);
      const roofRight = distToSegment(nx, ny, 0.50, 0.22, 0.80, 0.48);
      const wallLeft = distToSegment(nx, ny, 0.28, 0.43, 0.28, 0.78);
      const wallRight = distToSegment(nx, ny, 0.72, 0.43, 0.72, 0.78);
      const baseLine = distToSegment(nx, ny, 0.26, 0.78, 0.74, 0.78);
      // Percentage-like diagonal + twin dots inside house silhouette
      const diag = distToSegment(nx, ny, 0.42, 0.67, 0.58, 0.51);
      const dot1 = Math.hypot(nx - 0.43, ny - 0.52);
      const dot2 = Math.hypot(nx - 0.57, ny - 0.66);
      const minD = Math.min(roofLeft, roofRight, wallLeft, wallRight, baseLine, diag) * n;
      const isInk = minD < stroke || dot1 * n < n * 0.045 || dot2 * n < n * 0.045;
      data.writeUIntBE(isInk ? 0xf5f3ec : 0x345747, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
