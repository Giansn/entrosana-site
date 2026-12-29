#!/usr/bin/env node
// public/favicon.ico from public/favicon.svg: the same sign at 16 and 32 px, for Safari and
// programs that ask for /favicon.ico. Run it again when the SVG changes.
//
//   node tools/favicon.mjs
//
// Needs no browser: the sign is one circle and paths of straight lines, and stops at anything else.

import { readFileSync, writeFileSync } from "node:fs";

const at = (f) => new URL(`../public/${f}`, import.meta.url);
const svg = readFileSync(at("favicon.svg"), "utf8");
const [x0, y0, width] = svg.match(/viewBox="([^"]+)"/)[1].split(" ").map(Number);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

const shapes = [...svg.matchAll(/<(circle|path)\s([^>]*)\/>/g)].map(([, kind, attrs]) => {
  const a = Object.fromEntries([...attrs.matchAll(/([a-z]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  if (kind === "circle") return { fill: rgb(a.fill), has: (x, y) => (x - a.cx) ** 2 + (y - a.cy) ** 2 <= a.r ** 2 };
  if (/[^MLZ\d\s.,-]/.test(a.d)) throw new Error("favicon.svg: this tool only draws straight lines");
  const rings = a.d.split("M").slice(1).map((r) => [...r.matchAll(/(-?[\d.]+)[\s,]+(-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]));
  return { fill: rgb(a.fill), has: (x, y) => rings.reduce((wind, ring) => wind + ring.reduce((n, [ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length], side = (bx - ax) * (y - ay) - (x - ax) * (by - ay);
    return n + (ay <= y && by > y && side > 0 ? 1 : ay > y && by <= y && side < 0 ? -1 : 0);
  }, 0), 0) !== 0 };
});

/** One size as a 32-bit bitmap, bottom row first; 16×16 samples a pixel give the soft edges. */
function bitmap(size) {
  const N = 16, pixels = Buffer.alloc(size * size * 4), step = width / size / N;
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    let color = [0, 0, 0], alpha = 0;
    for (const { fill, has } of shapes) {
      let hits = 0;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (has(x0 + (px * N + i + .5) * step, y0 + (py * N + j + .5) * step)) hits++;
      const cover = hits / (N * N), next = cover + alpha * (1 - cover);
      if (next) color = color.map((c, k) => (fill[k] * cover + c * alpha * (1 - cover)) / next);
      alpha = next;
    }
    pixels.set([color[2], color[1], color[0], alpha * 255].map(Math.round), ((size - 1 - py) * size + px) * 4);
  }
  const head = Buffer.alloc(40), mask = Buffer.alloc(size * Math.ceil(size / 32) * 4);
  head.writeUInt32LE(40, 0); head.writeInt32LE(size, 4); head.writeInt32LE(size * 2, 8);
  head.writeUInt16LE(1, 12); head.writeUInt16LE(32, 14); head.writeUInt32LE(pixels.length + mask.length, 20);
  return Buffer.concat([head, pixels, mask]);
}

const sizes = [16, 32], images = sizes.map(bitmap), head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
sizes.forEach((size, i) => {
  const e = 6 + 16 * i;
  head[e] = head[e + 1] = size; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(images[i].length, e + 8);
  head.writeUInt32LE(head.length + images.slice(0, i).reduce((n, b) => n + b.length, 0), e + 12);
});
writeFileSync(at("favicon.ico"), Buffer.concat([head, ...images]));
console.log(`wrote public/favicon.ico: ${sizes.join(" and ")} px`);
