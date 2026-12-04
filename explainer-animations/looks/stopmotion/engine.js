// Stop-motion engine: pose quantizer, seeded boil, paper cutouts, grain, explode/assemble, callouts.
// Everything is a pure function of (pose index, key), so frame N is identical on every run.
export const POSES_PER_SEC = 12;
export const POSE_MS = 1000 / POSES_PER_SEC;
export const poseAt = (ms) => Math.floor(ms / POSE_MS + 1e-6);

// ---- seeded noise -------------------------------------------------------------------------
export function hash(a, b = 0, c = 0) {
  let x = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(c | 0, 1274126177)) | 0;
  x = Math.imul(x ^ (x >>> 13), 1103515245) | 0;
  x ^= x >>> 16;
  x = Math.imul(x, 2246822519) | 0;
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}
export const sid = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h | 0; };
const sg = (a, b, c) => hash(a, b, c) * 2 - 1;

// ---- easing / helpers ---------------------------------------------------------------------
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const eOut = (t) => 1 - Math.pow(1 - t, 3);
export const eInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const lerp = (a, b, t) => a + (b - a) * t;

// ---- shape sampling -----------------------------------------------------------------------
function rrPts(x, y, w, h, r, step) {
  r = Math.min(r, w / 2, h / 2);
  const p = [];
  const edge = (x0, y0, x1, y1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step)); for (let i = 0; i < n; i++) p.push([lerp(x0, x1, i / n), lerp(y0, y1, i / n)]); };
  const arc = (cx, cy, a0) => { const n = Math.max(2, Math.round((r * Math.PI / 2) / step)); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
  edge(x + r, y, x + w - r, y); arc(x + w - r, y + r, -Math.PI / 2);
  edge(x + w, y + r, x + w, y + h - r); arc(x + w - r, y + h - r, 0);
  edge(x + w - r, y + h, x + r, y + h); arc(x + r, y + h - r, Math.PI / 2);
  edge(x, y + h - r, x, y + r); arc(x + r, y + r, Math.PI);
  return p;
}
function circPts(cx, cy, r, step) {
  const n = Math.max(8, Math.round((2 * Math.PI * r) / step));
  return Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 6.2832) * r, cy + Math.sin((i / n) * 6.2832) * r]);
}
// Rough, closed or open polyline through jittered points (midpoint-smoothed). Re-wobbled per pose.
function wobble(pts, amp, pose, key) {
  return pts.map((q, i) => [q[0] + sg(pose, key, i * 2) * amp, q[1] + sg(pose, key, i * 2 + 1) * amp]);
}
function trace(ctx, pts, closed) {
  const n = pts.length;
  if (closed) {
    ctx.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    ctx.closePath();
  } else {
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) { const a = pts[i], b = pts[i + 1]; ctx.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
    ctx.lineTo(pts[n - 1][0], pts[n - 1][1]);
  }
}
function resample(poly, step) { // open polyline to evenly spaced points
  const out = [];
  for (let i = 0; i < poly.length - 1; i++) {
    const [x0, y0] = poly[i], [x1, y1] = poly[i + 1];
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / step));
    for (let j = 0; j < n; j++) out.push([lerp(x0, x1, j / n), lerp(y0, y1, j / n)]);
  }
  out.push(poly[poly.length - 1]);
  return out;
}

// ---- op constructors (declarative subject) ------------------------------------------------
let uid = 1;
export const rr = (x, y, w, h, r, o = {}) => ({ t: "rr", x, y, w, h, r, key: uid++, ...o });
export const ci = (x, y, r, o = {}) => ({ t: "ci", x, y, r, key: uid++, ...o });
export const ln = (pts, o = {}) => ({ t: "ln", pts, key: uid++, ...o });
export const fn = (f) => ({ t: "fn", f });
// o: fill, stroke, lw, sh (shadow strength 0..1, 1 = cutout on table), hole {x,y,w,h,r}, amp (boil), alpha, dash

export const INK = "#7A7570";

function drawOp(ctx, op, pose, ctxInfo) {
  if (op.t === "fn") return op.f(ctx, pose, ctxInfo);
  const amp = op.amp ?? 1.1, step = op.step ?? 24;
  ctx.save();
  ctx.globalAlpha *= op.alpha ?? 1;
  let outer, inner;
  if (op.t === "rr") { outer = wobble(rrPts(op.x, op.y, op.w, op.h, op.r, step), amp, pose, op.key); if (op.hole) { const h = op.hole; inner = wobble(rrPts(h.x, h.y, h.w, h.h, h.r, step), amp, pose, op.key + 7777); } }
  else if (op.t === "ci") outer = wobble(circPts(op.x, op.y, op.r, op.r > 30 ? step : Math.max(6, op.r * 1.3)), op.r < 12 ? amp * 0.5 : amp, pose, op.key);
  else if (op.t === "ln") outer = wobble(resample(op.pts, op.step ?? 28), amp, pose, op.key);
  const closed = op.t !== "ln";
  if (op.fill && closed) {
    ctx.beginPath(); trace(ctx, outer, true); if (inner) trace(ctx, inner, true);
    ctx.fillStyle = op.fill;
    const sh = (op.sh ?? 0) * (ctxInfo.shadow ?? 1);
    if (sh > 0) { ctx.shadowColor = `rgba(58,48,38,${0.34 * Math.min(1, sh)})`; ctx.shadowBlur = 5 + 14 * sh; ctx.shadowOffsetX = 3 + 7 * sh; ctx.shadowOffsetY = 4 + 11 * sh; }
    ctx.fill("evenodd");
    ctx.shadowColor = "transparent";
    if (op.bevel !== false && (op.sh ?? 0) > 0) { // paper edge highlight, top-left
      ctx.save(); ctx.beginPath(); trace(ctx, outer, true); if (inner) trace(ctx, inner, true); ctx.clip("evenodd");
      ctx.translate(1.6, 1.6); ctx.beginPath(); trace(ctx, outer, true); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
    }
  }
  if (op.stroke) {
    ctx.strokeStyle = op.stroke; ctx.lineWidth = op.lw ?? 2.2; ctx.lineCap = "round"; ctx.lineJoin = "round";
    if (op.dash) ctx.setLineDash(op.dash);
    ctx.beginPath(); trace(ctx, outer, closed); if (inner) trace(ctx, inner, true); ctx.stroke();
  }
  ctx.restore();
}

// ---- parts: pose-quantized transforms ----------------------------------------------------
// part: { id, ex:[x,y] exploded offset, arrive:[start,dur], asm:[start,dur], ops, z, imp:[dx,dy,rot] }
export function partState(part, ms, T) {
  const pose = poseAt(ms), t = pose * POSE_MS, id = sid(part.id);
  const [a0, ad] = part.arrive, [s0, sd] = part.asm;
  if (t < a0) return null;
  let x = part.ex[0], y = part.ex[1], rot = 0, sc = 1, lift = 0.5, moving = 0;
  const imp = part.imp ?? [sg(id, 5, 1) * 7, sg(id, 5, 2) * 5, sg(id, 5, 3) * 0.02];
  if (t < a0 + ad) { // hop in: rises from below on a little arc, lands with a squash
    const p = clamp((t - a0) / ad), e = eOut(p);
    y += (1 - e) * 260 - Math.sin(Math.PI * p) * 70; x += (1 - e) * -40;
    rot = (1 - e) * 0.12 * (id % 2 ? 1 : -1); lift = 0.6 + Math.sin(Math.PI * p) * 0.9; moving = 1;
    sc = 0.9 + 0.1 * e;
  }
  if (t >= s0) { // slide together
    const p = clamp((t - s0) / sd), e = eInOut(p);
    const err = p >= 1 ? [1, 0.55, 0.22, 0][Math.min(3, Math.floor((t - (s0 + sd)) / POSE_MS + 1e-6))] : 1;
    x = lerp(part.ex[0], imp[0] * err, e); y = lerp(part.ex[1], imp[1] * err, e);
    rot = imp[2] * err * e; lift = lerp(0.5, 0.12, e) + Math.sin(Math.PI * p) * 0.5; moving = p < 1 ? 1 : err > 0 ? 0.5 : 0;
    sc = 1;
  }
  return { x, y, rot, sc, lift, moving, pose };
}

export function drawPart(ctx, part, ms, T, g) {
  const s = partState(part, ms, T);
  if (!s) return null;
  const id = sid(part.id), j = 0.7 + s.moving * 2.2;
  ctx.save();
  ctx.translate(g.cx + (s.x + sg(s.pose, id, 11) * j) * g.k, g.cy + (s.y + sg(s.pose, id, 12) * j) * g.k);
  ctx.rotate(s.rot + sg(s.pose, id, 13) * (0.003 + 0.006 * s.moving));
  ctx.scale(s.sc * g.k, s.sc * g.k);
  for (const op of part.ops) drawOp(ctx, op, s.pose, { shadow: s.lift, ms });
  ctx.restore();
  return s;
}

// ---- paper grain -------------------------------------------------------------------------
export function makeGrain(size = 512, seed = 9) {
  const c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d"); const img = g.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = 238 + hash(seed, i) * 17 - (hash(seed, i, 3) > 0.985 ? 26 : 0);
    img.data[i * 4] = v; img.data[i * 4 + 1] = v - 2; img.data[i * 4 + 2] = v - 5; img.data[i * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  g.lineCap = "round";
  for (let i = 0; i < 260; i++) { // paper fibers
    const x = hash(seed, i, 1) * size, y = hash(seed, i, 2) * size, a = hash(seed, i, 3) * 6.28, l = 6 + hash(seed, i, 4) * 16;
    g.strokeStyle = hash(seed, i, 5) > 0.5 ? "rgba(255,255,250,.5)" : "rgba(120,105,90,.16)"; g.lineWidth = 0.8;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 2, y + Math.sin(a) * l * 0.5 - 2, x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  return c;
}
export function drawBackground(ctx, W, H, grain, pose) {
  ctx.fillStyle = "#DEDAD5"; ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(W * 0.5, H * 0.46, 120, W * 0.5, H * 0.5, W * 0.72);
  rg.addColorStop(0, "rgba(255,252,244,.42)"); rg.addColorStop(1, "rgba(120,105,88,.0)");
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = "multiply"; ctx.fillStyle = ctx.createPattern(grain, "repeat"); ctx.fillRect(0, 0, W, H); ctx.restore();
}
export function drawFinish(ctx, W, H, grain, pose) {
  ctx.save(); // per-pose film grain shimmer (offset changes every pose), then vignette + exposure flicker
  ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = 0.16;
  ctx.translate(Math.floor(hash(pose, 71) * 512), Math.floor(hash(pose, 72) * 512));
  ctx.fillStyle = ctx.createPattern(grain, "repeat"); ctx.fillRect(-512, -512, W + 1024, H + 1024); ctx.restore();
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.75);
  v.addColorStop(0, "rgba(60,48,36,0)"); v.addColorStop(1, "rgba(60,48,36,.2)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  const f = sg(pose, 99, 1) * 0.014; ctx.fillStyle = f > 0 ? `rgba(255,250,240,${f})` : `rgba(40,30,20,${-f})`; ctx.fillRect(0, 0, W, H);
}

// ---- dashed construction guides between two live corners ----------------------------------
export function guide(ctx, a, b, pose, key, alpha) {
  if (alpha <= 0.01) return;
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.setLineDash([11, 9]); ctx.lineCap = "round";
  ctx.beginPath(); trace(ctx, wobble(resample([a, b], 40), 1.0, pose, key), false); ctx.stroke(); ctx.restore();
}

// ---- callouts: leader line draws on, paper tag pops, letters cut out one by one -----------
export function callout(ctx, c, ms, font) {
  const pose = poseAt(ms), t = pose * POSE_MS, key = sid(c.text);
  const t0 = c.at;
  if (t < t0) return;
  const lp = clamp((t - t0) / 520), tp = (t - t0 - 380);
  const [ax, ay] = c.anchor, [tx, ty] = c.tag;
  // leader (hand-drawn, slight elbow)
  const mx = lerp(ax, tx, 0.55) + sg(key, 1, 1) * 18, my = lerp(ay, ty, 0.55) + sg(key, 1, 2) * 18;
  const path = resample([[ax, ay], [mx, my], [tx, ty]], 26);
  const n = Math.max(2, Math.ceil(path.length * eOut(lp)));
  ctx.save(); ctx.strokeStyle = "#5F5A55"; ctx.lineWidth = 2.6; ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); trace(ctx, wobble(path.slice(0, n), 1.5, pose, key + 3), false); ctx.stroke();
  // anchor dot, popped
  ctx.fillStyle = "#F26B1F"; ctx.beginPath(); ctx.arc(ax + sg(pose, key, 5) * 1.2, ay + sg(pose, key, 6) * 1.2, lp > 0.1 ? 8 : 0, 0, 7); ctx.fill();
  ctx.strokeStyle = "#5F5A55"; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
  if (tp < 0) return;
  // paper tag
  ctx.save();
  ctx.font = `600 38px ${font}`;
  const w = ctx.measureText(c.text).width + 112, h = 78;
  const pop = Math.min(1, tp / (POSE_MS * 2)), hop = tp < POSE_MS * 3 ? [0, -14, -6][Math.floor(tp / POSE_MS)] : 0;
  ctx.translate(tx + sg(pose, key, 7) * 1.4, ty + hop + sg(pose, key, 8) * 1.4);
  ctx.rotate((c.rot ?? 0) + sg(pose, key, 9) * 0.004);
  ctx.scale(0.92 + 0.08 * pop, 0.92 + 0.08 * pop);
  const x0 = c.side === "left" ? -w : 0;
  drawOp(ctx, rr(x0, -h / 2, w, h, 12, { fill: "#F3ECDF", stroke: INK, lw: 2.2, sh: 0.8, amp: 1.0 }), pose, { shadow: 1 });
  // number disc
  drawOp(ctx, ci(x0 + 40, 0, 20, { fill: "#F26B1F", stroke: "#B64A10", lw: 2, sh: 0.15, amp: 0.7 }), pose, { shadow: 1 });
  ctx.fillStyle = "#FFF3E0"; ctx.font = `600 24px ${font}`; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillText(String(c.n), x0 + 40, 2);
  // letters: two new ones per pose, each one jitters like a loose cutout
  ctx.font = `600 38px ${font}`; ctx.textAlign = "left"; ctx.fillStyle = "#3A3632";
  const shown = Math.min(c.text.length, Math.floor((tp - POSE_MS * 2) / POSE_MS) * 2 + 1);
  let cx = x0 + 78;
  for (let i = 0; i < c.text.length; i++) {
    const ch = c.text[i], cw = ctx.measureText(ch).width;
    if (i < shown && ch !== " ") {
      ctx.save(); ctx.translate(cx + cw / 2 + sg(pose, key, 100 + i) * 1.1, 2 + sg(pose, key, 200 + i) * 1.3);
      ctx.rotate(sg(pose, key, 300 + i) * 0.035); ctx.fillText(ch, -cw / 2, 0); ctx.restore();
    }
    cx += cw;
  }
  ctx.restore();
}
