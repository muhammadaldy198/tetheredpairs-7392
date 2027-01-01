// Top-down arena render: pebbled ice, glossy house, both brushes
// carved grooves guiding the moving stone, groove meter, end strip,
// end / hammer / score in every frame.
import { W, H, TEAMS, HOUSE, HACK, HOUSE_R, STONE_R, SHEET, HOG_X, CALLS, ENDS } from "./config.js";
import { distToButton, inHouse } from "./rules.js";

function drawSheet(ctx) {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#1b2f4a"); bg.addColorStop(0.5, "#0e1c30"); bg.addColorStop(1, "#081120");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // arena crowd, two banks
  for (let i = 0; i < 340; i++) {
    const x = (i * 97) % W, bank = i % 2;
    const y = bank ? 618 + (i * 53) % 62 : 112 + (i * 41) % 62;
    ctx.fillStyle = ["#d9e6f2", "#f2c14e", "#e0342b", "#2470d8", "#7ee2a8"][i % 5];
    ctx.globalAlpha = 0.5 + (i % 5) * 0.1;
    ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // boards + ice
  ctx.fillStyle = "#5b7d99";
  ctx.beginPath(); ctx.roundRect(SHEET.x0 - 16, 400 - SHEET.half - 16,
    SHEET.x1 - SHEET.x0 + 32, SHEET.half * 2 + 32, 28); ctx.fill();
  const ice = ctx.createLinearGradient(SHEET.x0, 0, SHEET.x1, 0);
  ice.addColorStop(0, "#dceef8"); ice.addColorStop(0.55, "#f2f9fd"); ice.addColorStop(1, "#d4e9f6");
  ctx.fillStyle = ice;
  ctx.beginPath(); ctx.roundRect(SHEET.x0, 400 - SHEET.half,
    SHEET.x1 - SHEET.x0, SHEET.half * 2, 20); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(SHEET.x0, 400 - SHEET.half, SHEET.x1 - SHEET.x0, SHEET.half * 2, 20); ctx.clip();
  // pebble texture + skate scratches
  ctx.fillStyle = "rgba(120,170,205,0.35)";
  for (let i = 0; i < 420; i++) {
    ctx.beginPath(); ctx.arc(SHEET.x0 + (i * 61) % (SHEET.x1 - SHEET.x0),
      400 - SHEET.half + (i * 89) % (SHEET.half * 2), 1.6, 0, 7); ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(SHEET.x0 + 60 + i * 110, 400 - SHEET.half + 26 + (i % 3) * 40);
    ctx.quadraticCurveTo(SHEET.x0 + 190 + i * 110, 400, SHEET.x0 + 300 + i * 100, 400 + SHEET.half - 30);
    ctx.stroke();
  }
  ctx.restore();
  ctx.strokeStyle = "rgba(70,120,160,0.30)"; ctx.lineWidth = 2;
  for (let x = SHEET.x0 + 40; x < SHEET.x1; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 400 - SHEET.half); ctx.lineTo(x, 400 + SHEET.half); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(36,112,216,0.55)"; ctx.setLineDash([14, 10]); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(SHEET.x0, 400); ctx.lineTo(SHEET.x1, 400); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = "#e0342b"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(HOG_X, 400 - SHEET.half); ctx.lineTo(HOG_X, 400 + SHEET.half); ctx.stroke();
  ctx.fillStyle = "#8f1d17"; ctx.font = "bold 17px system-ui";
  ctx.fillText("HOG LINE", HOG_X - 42, 400 + SHEET.half - 12);
  ctx.fillStyle = "#2c4a66"; ctx.fillText("HACK", HACK.x - 24, HACK.y + 52);
  ctx.fillRect(HACK.x - 26, HACK.y - 4, 52, 8);
}
function drawHouse(ctx) {
  const rings = [[HOUSE_R, "#2470d8"], [HOUSE_R * 0.72, "#f4fafe"],
    [HOUSE_R * 0.44, "#e0342b"], [HOUSE_R * 0.18, "#f4fafe"]];
  ctx.beginPath(); ctx.ellipse(HOUSE.x + 5, HOUSE.y + 8, HOUSE_R, HOUSE_R * 0.94, 0, 0, 7);
  ctx.fillStyle = "rgba(30,70,110,0.25)"; ctx.fill();
  for (const [r, c] of rings) {
    const g = ctx.createRadialGradient(HOUSE.x - r * 0.35, HOUSE.y - r * 0.4, r * 0.1, HOUSE.x, HOUSE.y, r);
    g.addColorStop(0, "#ffffff"); g.addColorStop(0.35, c); g.addColorStop(1, c);
    ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, r, 0, 7); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = "rgba(20,50,80,0.4)"; ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(HOUSE.x, HOUSE.y, 7, 0, 7); ctx.fillStyle = "#123"; ctx.fill();
}
function drawStone(ctx, s, shot) {
  ctx.beginPath(); ctx.ellipse(s.x + 5, s.y + 7, STONE_R, STONE_R * 0.8, 0, 0, 7);
  ctx.fillStyle = "rgba(20,50,80,0.32)"; ctx.fill();
  const g = ctx.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R);
  g.addColorStop(0, "#ffffff"); g.addColorStop(0.55, "#c3ced6"); g.addColorStop(1, "#6d7985");
  ctx.beginPath(); ctx.arc(s.x, s.y, STONE_R, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.lineWidth = shot ? 4 : 2; ctx.strokeStyle = shot ? "#ffd23f" : "#44515c"; ctx.stroke();
  ctx.beginPath(); ctx.arc(s.x, s.y, 10.5, 0, 7);
  ctx.fillStyle = TEAMS[s.team].color; ctx.fill();
  ctx.strokeStyle = TEAMS[s.team].dark; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(s.x - 8, s.y); ctx.lineTo(s.x + 8, s.y); ctx.stroke();
}
function brushHead(ctx, x, y, ux, uy, color, label, labelDy) {
  ctx.strokeStyle = "#7a4a21"; ctx.lineWidth = 6; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - uy * 34, y + ux * 34); ctx.lineTo(x + uy * 34, y - ux * 34); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x - uy * 34 - ux * 8, y + ux * 34 - uy * 8);
  ctx.lineTo(x + uy * 34 - ux * 8, y - ux * 34 - uy * 8); ctx.stroke();
  ctx.fillStyle = "#10243a"; ctx.font = "900 17px system-ui"; ctx.textAlign = "center";
  ctx.fillText(label, x, y + labelDy); ctx.textAlign = "left";
}
function drawBrushes(ctx, s) {
  const swept = s.trail.filter((p) => p.swept);
  if (swept.length > 2) {
    ctx.strokeStyle = "rgba(255,210,63,0.8)"; ctx.lineWidth = 24; ctx.lineCap = "round";
    ctx.beginPath(); swept.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  }
  const groove = s.trail.filter((p) => p.groove);
  if (groove.length > 2) {
    ctx.strokeStyle = "rgba(36,112,216,0.35)"; ctx.lineWidth = 24; ctx.lineCap = "round";
    ctx.beginPath(); groove.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  }
  if (s.trail.length > 2) {
    ctx.strokeStyle = "rgba(60,110,150,0.5)"; ctx.lineWidth = 5;
    ctx.beginPath(); s.trail.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  }
  if (!s.moving) return;
  const sp = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / sp, uy = s.vy / sp;
  brushHead(ctx, s.x + ux * 48, s.y + uy * 48, ux, uy, "#ffd23f", "YOUR BRUSH", -58);
  
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(8,20,36,0.92)";
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = "rgba(140,190,230,0.6)"; ctx.lineWidth = 2; ctx.stroke();
}
function drawGrooveMeter(ctx, state) {
  const x = 440, y = 400 - SHEET.half + 14, w = 400;
  panel(ctx, x - 12, y - 8, w + 24, 52);
  ctx.fillStyle = "#ffd23f"; ctx.font = "900 16px system-ui";
  ctx.fillText("ROPE TAUT", x, y + 14);
  ctx.fillStyle = "#7db8f0"; ctx.textAlign = "right";
  ctx.fillText("PARTNER DRAGGING", x + w, y + 14); ctx.textAlign = "left";
  ctx.fillStyle = "#1d3a56"; ctx.fillRect(x, y + 20, w, 14);
  const tug = Math.max(-1, Math.min(1, state.tug || 0));
  ctx.fillStyle = tug >= 0 ? "#ffd23f" : "#2470d8";
  const mid = x + w / 2;
  ctx.fillRect(Math.min(mid, mid - tug * w / 2), y + 20, Math.abs(tug) * w / 2, 14);
  ctx.fillStyle = "#fff"; ctx.fillRect(mid - 2, y + 17, 4, 20);
}
function drawGrooves(ctx, state) {
  for (const g of state.grooves || []) {
    if (g.length < 3) continue;
    ctx.strokeStyle = "rgba(28,84,140,0.55)"; ctx.lineWidth = 13; ctx.lineCap = "round";
    ctx.beginPath(); g.forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)); ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.75)"; ctx.lineWidth = 3;
    ctx.beginPath(); g.forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y - 5) : ctx.moveTo(pt.x, pt.y - 5)); ctx.stroke();
  }
  if ((state.grooves || []).length) {
    ctx.fillStyle = "#14457f"; ctx.font = "900 17px system-ui";
    ctx.fillText("CARVED GROOVES — stones follow them", 470, 400 + SHEET.half - 14);
  }
}
export function drawGame(ctx, state) {
  drawSheet(ctx); drawHouse(ctx);
  for (const s of state.stones) if (!s.out) drawBrushes(ctx, s);
  const counting = state.stones.filter(inHouse)
    .sort((a, b) => distToButton(a) - distToButton(b));
  for (const s of state.stones) if (!s.out) drawStone(ctx, s, counting[0] === s);
  drawGrooves(ctx, state);
  for (const a of state.stones) for (const c of state.stones)
    if (!a.out && !c.out && a.pair != null && a.pair === c.pair && a.id < c.id) {
      ctx.strokeStyle = a.team ? "#2470d8" : "#e0342b"; ctx.lineWidth = 7; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      ctx.quadraticCurveTo((a.x + c.x) / 2, (a.y + c.y) / 2 + 26, c.x, c.y); ctx.stroke();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    }
  ctx.fillStyle = "#8f1d17"; ctx.font = "900 19px system-ui";
  ctx.fillText("ROPED PAIRS — drag your partner in, or be dragged out", 430, 400 + SHEET.half - 14);
  if (state.phase === "running") drawGrooveMeter(ctx, state);
  if (state.phase === "aim" && state.turn === 0) {
    ctx.strokeStyle = "rgba(224,52,43,0.9)"; ctx.lineWidth = 4; ctx.setLineDash([12, 9]);
    ctx.beginPath(); ctx.moveTo(HACK.x, HACK.y);
    ctx.lineTo(HACK.x + Math.cos(state.aimAngle) * 430, HACK.y + Math.sin(state.aimAngle) * 430);
    ctx.stroke(); ctx.setLineDash([]);
    drawStone(ctx, { team: 0, x: HACK.x, y: HACK.y }, false);
    if (state.forecast) {
      ctx.globalAlpha = 0.55;
      drawStone(ctx, { team: 0, x: state.forecast.x, y: state.forecast.y }, true);
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#10243a"; ctx.font = "900 17px system-ui"; ctx.textAlign = "center";
      ctx.fillText("FORECAST — rope drags partner", state.forecast.x, state.forecast.y - 34);
      ctx.textAlign = "left";
    }
  }
  panel(ctx, 18, 14, 560, 86);
  ctx.fillStyle = "#ffd23f"; ctx.font = "900 34px system-ui";
  ctx.fillText("TETHERED PAIRS", 36, 52);
  ctx.fillStyle = "#eaf6fb"; ctx.font = "bold 19px system-ui";
  ctx.fillText(`END ${state.end}/${ENDS}   HAMMER: ${TEAMS[state.hammer].name}`, 36, 84);
  panel(ctx, 700, 14, 562, 86);
  ctx.font = "900 30px system-ui";
  ctx.fillStyle = TEAMS[0].color; ctx.fillText(`CRIMSON ${state.score[0]}`, 724, 52);
  ctx.fillStyle = TEAMS[1].color; ctx.fillText(`AZURE ${state.score[1]}`, 1000, 52);
  ctx.fillStyle = "#eaf6fb"; ctx.font = "bold 18px system-ui";
  ctx.fillText(`stones left  ●${state.left[0]}  ●${state.left[1]}   call: ${state.call}`, 724, 84);
  // end strip
  ctx.font = "bold 15px system-ui";
  for (let e = 1; e <= ENDS; e++) {
    ctx.fillStyle = e === state.end ? "#ffd23f" : "rgba(234,246,251,0.55)";
    ctx.fillText(String(e), 36 + (e - 1) * 26, 128);
  }
  panel(ctx, 18, H - 92, 1244, 76);
  ctx.fillStyle = "#ffd23f"; ctx.font = "900 27px system-ui";
  ctx.fillText(state.banner, 36, H - 48);
  ctx.fillStyle = "#d3ecdd"; ctx.font = "bold 18px system-ui";
  ctx.fillText(state.hint, 36, H - 20);
  if (state.phase === "aim" && state.turn === 0) {
    ctx.font = "bold 17px system-ui";
    CALLS.forEach((c, i) => {
      ctx.fillStyle = c === state.call ? "#ffd23f" : "#a8d8bc";
      ctx.fillText(`${i + 1} ${c}`, 880 + i * 98, H - 48);
    });
    ctx.fillStyle = "#1d4030"; ctx.fillRect(880, H - 38, 360, 16);
    ctx.fillStyle = "#e0342b"; ctx.fillRect(880, H - 38, 360 * state.power01, 16);
    ctx.fillStyle = "#eaf6fb"; ctx.font = "bold 15px system-ui";
    ctx.fillText(`WEIGHT ${Math.round(state.power01 * 100)} spin ${state.spin > 0 ? "↻" : "↺"}`, 886, H - 24);
  }
}
