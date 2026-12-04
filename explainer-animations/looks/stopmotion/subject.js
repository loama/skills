// The Duo device as a declarative parts list. Local coords are centered on the assembled device.
// Each part: id, ex (exploded offset), arrive [start, dur] ms, asm [start, dur] ms, ops (see engine.js).
import { rr, ci, ln, fn, poseAt } from "./engine.js";

const CREAM = "#F2EADB", CREAM_D = "#D9CEBB", TRAY = "#CBBFAA", EDGE = "#7A7570";
const HW = 380, HH = 165; // body half size (760 x 330, about 2.3:1)
const P = 14.8, CW = 11.2, COLS = 46, ROWS = 18; // dot-matrix pitch and cell

// "^" eye bitmaps (8 wide). open, half, closed.
const EYE = {
  open: ["..XXXX..", ".XX..XX.", "XX....XX", "X......X"],
  half: ["........", "..XXXX..", ".XXXXXX.", "........"],
  closed: ["........", "........", ".XXXXXX.", "........"],
};
function eyeState(ms) { const p = poseAt(ms); return p === 87 || p === 89 ? "half" : p === 88 ? "closed" : "open"; }

const panelFn = fn((ctx, pose, info) => {
  // black screen with a grid of square pixels; the eyes' blink is a function of the pose index
  ctx.save();
  const x0 = -COLS / 2 * P + (P - CW) / 2, y0 = -ROWS / 2 * P + (P - CW) / 2;
  ctx.fillStyle = "#1B1B1E";
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) ctx.fillRect(x0 + c * P, y0 + r * P, CW, CW);
  const st = eyeState(info.ms);
  ctx.shadowColor = "rgba(255,200,120,.55)"; ctx.shadowBlur = 10; ctx.fillStyle = "#FFE8B0";
  for (const cStart of [13, 25]) EYE[st].forEach((row, ri) => { for (let ci2 = 0; ci2 < 8; ci2++) if (row[ci2] === "X") ctx.fillRect(x0 + (cStart + ci2) * P, y0 + (7 + ri) * P, CW, CW); });
  ctx.restore();
});
const glassFn = fn((ctx) => {
  ctx.save(); ctx.beginPath(); ctx.roundRect(-HW + 14, -HH + 14, 2 * HW - 28, 2 * HH - 28, 36); ctx.clip();
  ctx.fillStyle = "rgba(255,255,255,.16)";
  for (const [a, w] of [[-120, 70], [10, 26], [60, 12]]) { ctx.beginPath(); ctx.moveTo(a, -HH); ctx.lineTo(a + w, -HH); ctx.lineTo(a + w - 150, HH); ctx.lineTo(a - 150, HH); ctx.closePath(); ctx.fill(); }
  ctx.restore();
});

const chip = (x, y, w, h) => [
  rr(x, y, w, h, 6, { fill: "#3A3B3E", stroke: "#222", lw: 1.8, sh: 0.15, amp: 0.7 }),
  ci(x + 12, y + 12, 3.5, { fill: "#6B6C70", amp: 0.2 }),
  ...Array.from({ length: Math.floor(w / 16) }, (_, i) => ln([[x + 10 + i * 16, y - 7], [x + 10 + i * 16, y]], { stroke: "#A9A08F", lw: 3, amp: 0.3 })),
  ...Array.from({ length: Math.floor(w / 16) }, (_, i) => ln([[x + 10 + i * 16, y + h], [x + 10 + i * 16, y + h + 7]], { stroke: "#A9A08F", lw: 3, amp: 0.3 })),
];
const speakerHoles = [];
for (let r = -3; r <= 3; r++) for (let c = -3; c <= 3; c++) { const x = c * 16 + (r % 2 ? 8 : 0), y = r * 14; if (Math.hypot(x, y) < 50) speakerHoles.push(ci(x, y, 4.6, { fill: "#4A453E", amp: 0.3 })); }
const screw = (x, y) => [
  ci(x, y, 9.5, { fill: "#C9C1B3", stroke: EDGE, lw: 2, sh: 0.5, amp: 0.6 }),
  ln([[x - 5, y - 5], [x + 5, y + 5]], { stroke: "#5F5A55", lw: 2.4, amp: 0.4 }),
  ln([[x + 5, y - 5], [x - 5, y + 5]], { stroke: "#5F5A55", lw: 2.4, amp: 0.4 }),
];
const KX = 396; // assembled knob center, just proud of the body side
const knob = (dir) => { const o = dir * KX; return [
  rr(o - 27, -42, 54, 84, 13, { fill: "#F26B1F", stroke: "#B64A10", lw: 2.2, sh: 0.6, amp: 0.9 }),
  rr(o - 16 * dir - 4, -32, 8, 64, 4, { fill: "rgba(255,190,140,.55)", amp: 0.5 }),
  ln([[o + 22 * dir, -34], [o + 22 * dir, 34]], { stroke: "rgba(150,60,10,.5)", lw: 3, amp: 0.5 }),
]; };

// order = z order (back to front) and arrival order
export const parts = [
  { id: "shell", ex: [-450, 235], ops: [
    rr(-HW, -HH, 2 * HW, 2 * HH, 54, { fill: CREAM_D, stroke: EDGE, sh: 1 }),
    rr(-HW + 28, -HH + 28, 2 * HW - 56, 2 * HH - 56, 34, { fill: TRAY, stroke: "#A89C88", lw: 2, amp: 1, sh: 0 }),
  ] },
  { id: "knobL", ex: [-250 + KX, -190], ops: knob(-1).map((o) => o) },
  { id: "knobR", ex: [470 - KX, 170], ops: knob(1) },
  { id: "battery", ex: [-300, 175], ops: [
    rr(-190, -62, 380, 124, 16, { fill: "#AEB9C1", stroke: EDGE, sh: 0.9 }),
    rr(190, -24, 16, 48, 5, { fill: "#8D98A0", stroke: EDGE, lw: 2, sh: 0.3, amp: 0.6 }),
    rr(-160, -38, 320, 76, 10, { fill: "#C9D2D8", stroke: "#8D98A0", lw: 1.8, amp: 0.8 }),
    ln([[-130, -10], [90, -10]], { stroke: "#7C8890", lw: 4 }), ln([[-130, 14], [10, 14]], { stroke: "#7C8890", lw: 4 }),
    ln([[110, -12], [140, -12]], { stroke: "#F26B1F", lw: 5 }), ln([[125, -27], [125, 3]], { stroke: "#F26B1F", lw: 5 }),
  ] },
  { id: "speaker", ex: [-650, 255], ops: [
    rr(-70, -70, 140, 140, 30, { fill: "#B9B0A3", stroke: EDGE, sh: 0.9 }),
    ci(0, 0, 58, { fill: "#A59C8E", stroke: "#8B8274", lw: 2, amp: 0.8 }),
    ...speakerHoles,
  ] },
  { id: "pcb", ex: [-110, 65], ops: [
    rr(-310, -112, 620, 224, 14, { fill: "#86A08F", stroke: EDGE, sh: 0.9 }),
    ln([[-280, 85], [-180, 85], [-150, 55], [-40, 55]], { stroke: "#BBD0BD", lw: 3 }),
    ln([[-40, 80], [120, 80], [150, 50], [260, 50]], { stroke: "#BBD0BD", lw: 3 }),
    ln([[-290, -90], [-200, -90], [-170, -65]], { stroke: "#BBD0BD", lw: 3 }),
    ...chip(-250, -62, 120, 90), ...chip(-90, -66, 74, 74), ...chip(40, -70, 150, 56), ...chip(100, 22, 110, 48),
    rr(235, -96, 56, 192, 6, { fill: "#2E2F32", stroke: "#1A1A1C", lw: 1.8, sh: 0.2, amp: 0.7 }),
    ...[[-290, -92], [290, -92], [-290, 92], [290, 92]].map(([x, y]) => ci(x, y, 9, { fill: "#DEDAD5", stroke: "#657A6B", lw: 2, amp: 0.5 })),
    ...[[-30, 60], [-10, 60], [10, 60]].map(([x, y]) => ci(x, y, 5, { fill: "#D9B25F", stroke: "#8B7230", lw: 1.5, amp: 0.4 })),
  ] },
  { id: "panel", ex: [110, -50], ops: [
    rr(-356, -141, 712, 282, 28, { fill: "#121214", stroke: "#000", lw: 2.2, sh: 1, bevel: false }),
    panelFn,
  ] },
  { id: "frame", ex: [235, -118], ops: [
    rr(-HW, -HH, 2 * HW, 2 * HH, 54, { fill: CREAM, stroke: EDGE, sh: 1, hole: { x: -352, y: -137, w: 704, h: 274, r: 26 } }),
    rr(-352, -137, 704, 274, 26, { stroke: "#B9AE9C", lw: 2, amp: 0.8 }),
  ] },
  { id: "glass", ex: [355, -178], ops: [
    rr(-HW, -HH, 2 * HW, 2 * HH, 54, { fill: "rgba(250,252,252,.08)", stroke: "#8A8680", lw: 2.2, sh: 0.35, bevel: false }),
    glassFn,
  ] },
  { id: "screws", ex: [475, -245], ops: [[-HW + 24, -HH + 24], [HW - 24, -HH + 24], [-HW + 24, HH - 24], [HW - 24, HH - 24]].flatMap(([x, y]) => screw(x, y)) },
];

// timing in ms
const ARR = 170, ARR_D = 560;
const ASM = { shell: [0, 800], battery: [120, 800], speaker: [200, 800], pcb: [300, 800], panel: [560, 820], frame: [780, 820], glass: [1040, 800], knobL: [1280, 700], knobR: [1360, 700], screws: [1600, 650] };
parts.forEach((p, i) => { p.arrive = [150 + i * ARR, ARR_D]; p.asm = [2200 + ASM[p.id][0], ASM[p.id][1]]; });
// a little hand-placed imperfection per part (px, px, radians)
const IMP = { shell: [0, 0, 0], battery: [4, -3, 0.02], speaker: [-4, 4, -0.03], pcb: [-5, 3, -0.015], panel: [3, -2, 0.008], frame: [-4, 2, -0.01], glass: [5, -4, 0.014], knobL: [-5, 3, 0.04], knobR: [5, -4, -0.04], screws: [3, 2, 0.02] };
parts.forEach((p) => (p.imp = IMP[p.id]));

// world layout and callouts (assembled positions, after the 1.0 scale around the page center)
export const G = { cx: 960, cy: 560, k: 1.0 };
const w = (x, y) => [G.cx + x * G.k, G.cy + y * G.k];
export const callouts = [
  { n: 1, text: "Dot-matrix display", at: 4900, anchor: w(-110, -20), tag: [250, 210], side: "right", rot: -0.012 },
  { n: 2, text: "Orange knobs", at: 5500, anchor: w(HW + KX - HW + 30, -10), tag: [1450, 300], side: "right", rot: 0.01 },
  { n: 3, text: "Titanium shell", at: 6100, anchor: w(190, HH - 4), tag: [1270, 880], side: "right", rot: -0.008 },
];
export const guideCorners = [[-HW, -HH], [HW, -HH], [-HW, HH], [HW, HH]];
