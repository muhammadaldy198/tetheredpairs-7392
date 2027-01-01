// Groove physics: slide, spin curl, sweep straightens and carries,
// carved grooves pull running stones onto earlier roads, elastic
// takeouts. No grooves reproduces the plain-ice baseline.
import { HACK, ROPE, SHEET, STONE_R, bandFriction, groovePull } from "./config.js";

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, moving: false, out: false, trail: [], snowed: false };
}
export function speed(s) { return Math.hypot(s.vx, s.vy); }

export function stepStone(s, dt, sweeping, grooves = []) {
  if (!s.moving) return;
  const sp = speed(s);
  if (sp < 4) { s.vx = 0; s.vy = 0; s.moving = false; return; }
  const curl = s.spin * (sweeping ? 6 : 30) * (140 / (sp + 90));
  s.vx += (-s.vy / sp) * curl * dt;
  s.vy += (s.vx / sp) * curl * dt;
  const gp = groovePull(s, grooves);
  s.vx += gp.ax * dt; s.vy += gp.ay * dt; s.inGroove = gp.depth;
  const friction = bandFriction(s.x, s.y, sweeping) * (1 - 0.12 * gp.depth);
  const drop = Math.max(0, sp - friction * dt) / sp;
  s.vx *= drop; s.vy *= drop;
  s.x += s.vx * dt; s.y += s.vy * dt;
  s.trail.push({ x: s.x, y: s.y, swept: !!sweeping, groove: gp.depth > 0.25 });
  if (s.trail.length > 240) s.trail.shift();
  if (Math.abs(s.y - 400) > SHEET.half + 30 || s.x > 1245 || s.x < 55) {
    s.out = true; s.moving = false;
  }
}

export function collideStones(stones) {
  let hits = 0;
  // Roped pairs: past ROPE length the rope drags the partner and
  // brakes the thrower. Irreversible: pairs never untie.
  for (const a of stones) for (const c of stones) {
    if (a === c || a.out || c.out || a.pair == null || a.pair !== c.pair) continue;
    const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
    const rope = a.rope || ROPE;
    if (d > rope) { const anchor = Math.hypot(c.x - 1045, c.y - 400) < 112 ? 0.35 : 1; const k = (d - rope) / d * 0.08 * anchor;
      a.x += dx * k; a.y += dy * k; c.x -= dx * k; c.y -= dy * k;
      a.vx *= 0.985; a.vy *= 0.985; c.moving = true; }
  }
  for (let i = 0; i < stones.length; i++) {
    const a = stones[i]; if (a.out) continue;
    for (let j = i + 1; j < stones.length; j++) {
      const b = stones[j]; if (b.out) continue;
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
      const min = STONE_R * 2;
      if (d === 0 || d >= min) continue;
      const nx = dx / d, ny = dy / d, overlap = (min - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap;
      b.x += nx * overlap; b.y += ny * overlap;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      if (rel <= 0) continue;
      const impulse = rel * 0.96;
      a.vx -= impulse * nx; a.vy -= impulse * ny;
      b.vx += impulse * nx; b.vy += impulse * ny;
      a.moving = speed(a) >= 4; b.moving = speed(b) >= 4;
      hits++;
    }
  }
  return hits;
}

export function simulateThrow(angle, power, spin, stones, sweeping, grooves = []) {
  const s = makeStone(0, HACK.x, HACK.y);
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power;
  s.spin = spin; s.moving = true; s.pair = Math.floor(stones.filter((o) => o.team === 0).length / 2); s.rope = (stones.find((o) => o.rope) || {}).rope || ROPE;
  const field = stones.map((o) => ({ ...o, trail: [] })).concat([s]);
  for (let t = 0; t < 30; t += 1 / 120) {
    for (const o of field) stepStone(o, 1 / 120, sweeping && o === s, o === s ? grooves : []);
    collideStones(field);
    if (!field.some((o) => o.moving)) break;
  }
  return { stone: s, field };
}
