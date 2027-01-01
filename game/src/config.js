// TETHERED PAIRS — stones are thrown in roped pairs: drag your
// partner into the house, or the rope drags you out. The rope
// never breaks and never unties.
export const W = 1280, H = 800;
export const ENDS = 8, STONES_PER_TEAM = 8;
export const TEAMS = [
  { name: "CRIMSON", color: "#e0342b", dark: "#8f1d17" },
  { name: "AZURE", color: "#2470d8", dark: "#14457f" },
];
export const CALLS = ["DRAW", "TAKEOUT", "GUARD", "THREAD"];
export const AI_SKIPS = [
  { name: "Skip Vea", aimErr: 0.016, weightErr: 0.045, groove: 34 },
  { name: "Skip Odo", aimErr: 0.010, weightErr: 0.032, groove: 48 },
  { name: "Skip Marra", aimErr: 0.006, weightErr: 0.020, groove: 64 },
];
export const HACK = { x: 175, y: 400 };
export const HOUSE = { x: 1045, y: 400 };
export const HOUSE_R = 112, STONE_R = 17;
export const SHEET = { x0: 110, x1: 1175, half: 205 };
export const HOG_X = 400;
// Sweep friction 88 (carry), plain ice 108;
// grooves carved by earlier stones pull later stones onto their road.
export const GROOVE = { pull: 0, radius: 44, carveEvery: 14 };
export const ROPE = 220;
export function bandFriction(x, y, sweeping) {
  return sweeping ? 88 : 108;
}
export function groovePull(stone, grooves) {
  // Carved tracks attract a running stone: nearest groove point
  // within radius pulls it onto the road earlier stones paved.
  let best = null, bestD = GROOVE.radius;
  for (const g of grooves || []) for (const pt of g) {
    const d = Math.hypot(pt.x - stone.x, pt.y - stone.y);
    if (d < bestD) { bestD = d; best = pt; }
  }
  if (!best || bestD < 2) return { ax: 0, ay: 0, depth: 0 };
  const k = GROOVE.pull * (1 - bestD / GROOVE.radius);
  return { ax: (best.x - stone.x) / bestD * k, ay: (best.y - stone.y) / bestD * k, depth: 1 - bestD / GROOVE.radius };
}
export function inSnow() { return false; }
