// Game flow: groove ends — stones carve roads later stones follow,
// hammer changes hands, forecast includes the carved grooves.
import { W, H, HACK, HOUSE, CALLS, AI_SKIPS, STONES_PER_TEAM, ENDS } from "./config.js";
import { makeStone, stepStone, collideStones, simulateThrow } from "./physics.js";
import { hogViolation, scoreEnd, shotAchieved, nextHammer } from "./rules.js";
import { planAiShot } from "./ai.js";
import { drawGame } from "./render.js";
import { playClick, playRelease, playSweep, playBell, playCheer } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
let seed = 20261229;
const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

const state = {
  stones: [], end: 7, hammer: 0, score: [5, 4], left: [8, 8],
  turn: 0, thrown: 0, phase: "aim", call: "THREAD",
  aimAngle: -0.1, power01: 0.7, spin: 1, sweeping: false,
  banner: "END 7 — CRIMSON 5–4 AZURE, hammer last",
  hint: "Mouse aims · SPACE throws · hold mouse / S to sweep · rope shrinks 15px every end, never grows back",
  active: null, touched: false, before: [], aiTimer: 0, endTimer: 0, idSeq: 1, tug: 0, forecast: null, grooves: [],
};
function banner(text, hint) { state.banner = text; if (hint) state.hint = hint; }
function throwStone(team, angle, power, spin, call) {
  const s = makeStone(team, HACK.x, HACK.y);
  s.pair = team * 10 + Math.floor(state.stones.filter((o) => o.team === team).length / 2); s.rope = 220 - 15 * (state.end - 1);
  s.id = state.idSeq++; s.spin = spin; s.moving = true;
  s.vx = Math.cos(angle) * power; s.vy = Math.sin(angle) * power;
  state.before = state.stones.map((o) => ({ id: o.id, team: o.team }));
  state.stones.push(s); state.active = s; state.touched = false;
  state.phase = "running"; state.call = call; state.left[team]--; state.thrown++;
  playRelease();
  banner(team === 0 ? `${call} away — sweep bends it around the guard!`
    : `${AI_SKIPS[2].name} calls ${call}…`);
}
function carveGroove(stone) {
  // The ice remembers: a finished stone's path becomes a groove
  // later stones follow, for the rest of the match.
  const pts = stone.trail.filter((_, i) => i % 6 === 0).map((pt) => ({ x: pt.x, y: pt.y }));
  if (pts.length > 8) state.grooves.push(pts);
  if (state.grooves.length > 24) state.grooves.shift();
}
function settleThrow() {
  const s = state.active;
  carveGroove(s);
  if (hogViolation(s, state.touched)) {
    s.out = true; banner("HOG LINE! Stone removed — it never crossed.");
  } else if (shotAchieved(state.call, s, state.before, state.stones)) {
    banner(`${state.call} MADE — dragged the pair home!`); playCheer();
  } else {
    banner(`${state.call} rope dragged it short.`);
  }
  state.active = null;
  if (state.left[0] + state.left[1] === 0) return finishEnd();
  state.turn = 1 - state.turn; state.phase = "aim";
  if (state.turn === 1) state.aiTimer = 0.9;
  else banner(state.banner, "Your stone: 1–4 call · Q/E spin · SPACE throw");
}
function finishEnd() {
  const result = scoreEnd(state.stones);
  if (result.team >= 0) state.score[result.team] += result.points;
  state.hammer = nextHammer(state.hammer, result);
  playBell();
  if (state.end >= ENDS) {
    state.phase = "over";
    const w = state.score[0] === state.score[1] ? "TIED — extra end on carved ice"
      : `${state.score[0] > state.score[1] ? "CRIMSON" : "AZURE"} OWNS THE ICE`;
    banner(`${w}  ${state.score[0]}–${state.score[1]}`, "Press R to play another 8 ends");
    return;
  }
  banner(result.team < 0 ? `BLANK END — hammer stays with ${state.hammer === 0 ? "CRIMSON" : "AZURE"}`
    : `${result.team === 0 ? "CRIMSON" : "AZURE"} scores ${result.points} — hammer changes hands`,
    `End ${state.end + 1} next: draw early, sweep hard`);
  state.phase = "between"; state.endTimer = 3.2;
}
function nextEnd() {
  state.end++; state.stones = []; state.left = [STONES_PER_TEAM, STONES_PER_TEAM];
  state.thrown = 0; state.turn = 1 - state.hammer; state.phase = "aim";
  banner(`END ${state.end}/${ENDS} — ${state.hammer === 0 ? "CRIMSON" : "AZURE"} holds the hammer`);
  if (state.turn === 1) state.aiTimer = 0.9;
}
function resetMatch() {
  state.end = 1; state.score = [0, 0]; state.hammer = 0; state.stones = [];
  state.left = [STONES_PER_TEAM, STONES_PER_TEAM]; state.thrown = 0; state.grooves = [];
  state.turn = 1; state.phase = "aim"; state.aiTimer = 0.9;
  banner("END 1 — AZURE throws first, CRIMSON holds the hammer");
}
function demoGrooves() {
  const roads = [];
  for (const off of [-70, 0, 64]) {
    const g = [];
    for (let x = 260; x <= 1045; x += 18)
      g.push({ x, y: 400 + off * Math.sin((x - 260) / 785 * Math.PI * 0.72) * (1 - (x - 260) / 1100) });
    roads.push(g);
  }
  return roads;
}
function demoScene(kind) {
  state.grooves = [];
  const teamCount = [0, 0]; const put = (team, x, y) => { const s = makeStone(team, x, y); s.id = state.idSeq++; s.pair = team * 10 + Math.floor(teamCount[team]++ / 2); s.rope = 130; state.stones.push(s); return s; };
  put(1, HOUSE.x - 8, HOUSE.y + 10); put(0, HOUSE.x + 44, HOUSE.y - 30);
  put(1, HOUSE.x - 66, HOUSE.y - 48); put(0, HOUSE.x - 30, HOUSE.y + 62);
  put(0, 800, 400); put(1, 720, 300); put(0, 735, 505); put(1, 640, 452);
  if (kind === "cover") {
    const s = put(0, 878, 338);
    s.vx = 300; s.vy = 64; s.spin = 1; s.moving = true; state.active = s;
    for (let x = 320; x < 878; x += 14) {
      const y = 400 - 74 * Math.sin((x - 320) / 558 * Math.PI * 0.85);
      s.trail.push({ x, y, swept: x > 540, groove: x > 620 });
    }
    state.phase = "running"; state.call = "TAKEOUT"; state.left = [2, 2]; state.tug = 0.45;
    banner("The rope drags your partner into the house!");
  } else if (kind === "counter") {
    const s = put(1, 845, 430);
    s.vx = 290; s.vy = -52; s.spin = -1; s.moving = true; state.active = s;
    for (let x = 320; x < 845; x += 14) {
      const y = 400 + 46 * Math.sin((x - 320) / 525 * Math.PI * 0.8);
      s.trail.push({ x, y, swept: x > 560, groove: x > 640 });
    }
    state.end = 6; state.score = [4, 4]; state.hammer = 1; state.call = "DRAW";
    state.left = [1, 1]; state.phase = "running"; state.tug = -0.35;
    banner("Cut their rope line — drag them out!");
  } else if (kind === "aim") {
    state.end = 3; state.score = [2, 2]; state.hammer = 1; state.call = "GUARD";
    state.left = [5, 4]; state.phase = "aim"; state.turn = 0; state.aimAngle = -0.09; state.power01 = 0.22; state.spin = -1;
    const f = simulateThrow(state.aimAngle, 330 + state.power01 * 390, state.spin, state.stones, false, state.grooves);
    state.forecast = { x: f.stone.x, y: f.stone.y };
    banner("END 3 — call it, mind the rope to your partner");
  } else {
    const last = put(0, HOUSE.x - 20, HOUSE.y + 26);
    for (let x = 520; x < HOUSE.x - 20; x += 16)
      last.trail.push({ x, y: 430 - 30 * Math.sin((x - 520) / 500 * Math.PI), swept: x > 760, groove: x > 860 });
    state.end = 8; state.score = [6, 5]; state.hammer = 0; state.call = "THREAD";
    state.left = [0, 0]; state.phase = "between";
    banner("END 8 — CRIMSON 6–5, hammer stone counted");
  }
}
const shot = new URLSearchParams(location.search).get("shot");
if (shot) demoScene(shot); else resetMatch();

let mouse = { x: 700, y: 340, down: false };
canvas.addEventListener("mousemove", (e) => {
  const r = canvas.getBoundingClientRect();
  mouse.x = (e.clientX - r.left) * W / r.width;
  mouse.y = (e.clientY - r.top) * H / r.height;
  if (state.phase === "aim" && state.turn === 0)
    state.aimAngle = Math.atan2(mouse.y - HACK.y, mouse.x - HACK.x);
});
canvas.addEventListener("mousedown", () => { mouse.down = true; });
addEventListener("mouseup", () => { mouse.down = false; });
addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k >= "1" && k <= "4") state.call = CALLS[Number(k) - 1];
  if (k === "q") state.spin = -1;
  if (k === "e") state.spin = 1;
  if (k === "arrowup") state.power01 = Math.min(1, state.power01 + 0.03);
  if (k === "arrowdown") state.power01 = Math.max(0.15, state.power01 - 0.03);
  if (k === "arrowleft") state.aimAngle -= 0.008;
  if (k === "arrowright") state.aimAngle += 0.008;
  if (k === "s") state.sweeping = true;
  if (k === "r" && state.phase === "over") resetMatch();
  if (k === " " && state.phase === "aim" && state.turn === 0) {
    e.preventDefault();
    throwStone(0, state.aimAngle, 330 + state.power01 * 390, state.spin, state.call);
  }
});
addEventListener("keyup", (e) => { if (e.key.toLowerCase() === "s") state.sweeping = false; });
canvas.addEventListener("wheel", (e) => {
  state.power01 = Math.min(1, Math.max(0.15, state.power01 - Math.sign(e.deltaY) * 0.03));
}, { passive: true });

let last = performance.now(), sweepSound = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now;
  if (!shot) {
    if (state.phase === "aim" && state.turn === 1) {
      state.aiTimer -= dt;
      if (state.aiTimer <= 0) {
        const plan = planAiShot(state, AI_SKIPS[Math.min(2, state.end - 1)], rand);
        throwStone(1, plan.angle, plan.power, plan.spin, plan.call);
      }
    }
    if (state.phase === "between") {
      state.endTimer -= dt; if (state.endTimer <= 0) nextEnd();
    }
    if (state.phase === "aim" && state.turn === 0) {
      const f = simulateThrow(state.aimAngle, 330 + state.power01 * 390, state.spin, state.stones, false, state.grooves);
      state.forecast = { x: f.stone.x, y: f.stone.y };
    }
    if (state.phase === "running") {
      const sweeping = (mouse.down || state.sweeping) && state.active;
      state.tug = state.active && state.active.inGroove ? state.active.inGroove : 0;
      for (let i = 0; i < 3; i++) {
        for (const s of state.stones) stepStone(s, dt / 3, sweeping && s === state.active, s === state.active ? state.grooves : []);
        if (collideStones(state.stones) > 0) { state.touched = true; playClick(); }
      }
      if (sweeping && now - sweepSound > 240) { playSweep(); sweepSound = now; }
      if (!state.stones.some((s) => s.moving)) settleThrow();
    }
  }
  drawGame(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
