// The Duo device as a declarative parts list, PBR high-poly variant. Body 4.6 x 2.0, about 0.66 deep.
// z is the assembled position along the explode axis, extra is the exploded offset (front is +z).
import * as THREE from 'three';
import { clamp01 } from './engine.js';

const FRAME = '#E8DCC6', SHELL = '#DACDB4', ORANGE = '#F26B1F', INK = '#7A7570';
const COLS = 40, ROWS = 17, PITCH = 0.096;
const EYE = { open: ['..XX..', '.X..X.', 'X....X'], half: ['', '..XX..', '.X..X.'], closed: ['', '.XXXX.', ''] };
const ap = (i) => [0.05 + i * 0.16, 1.0];
const as = (i) => [2.2 + i * 0.2, 1.8];

export default {
  duration: 8000, bg: '#DEDAD5', ink: INK, tagSize: 29, exposure: 0.95, envIntensity: 1.0, grain: 0, vignette: 0,
  timing: { appearEnd: 2.2, assembleStart: 2.2, assembleEnd: 4.8, calloutStart: 4.9, calloutStagger: 0.38 },
  camera: { fov: 16, dist: 30, elev: 0.3, zoom: [1.28, 2.0], target: [0.0, -0.05] },
  rig: { pitch: 0.1, yaw: 0.7, orbit: 0.07, center: 0.2, shift: 0.55 },
  axis: { from: -3.3, to: 3.9 },
  ground: -1.3, shadowShift: [0.12, 0.05], shadowOpacity: 0.11, groundShadow: 0.2,
  parts: [
    { id: 'shell', z: -0.36, extra: -2.1, appear: ap(0), assemble: as(0), shadow: [4.6, 1.0], seed: 3,
      build(h) {
        const ti = h.M.titanium(SHELL, { rough: 0.36 });
        h.add(h.slab(4.6, 2.0, 0.06, 0.42), ti, [0, 0, -0.14]);
        h.add(h.slab(4.6, 2.0, 0.3, 0.42, { hole: { w: 4.32, h: 1.72, r: 0.3 } }), ti, [0, 0, 0.04]);
        for (const [x, y] of [[-1.9, 0.7], [1.9, 0.7], [-1.9, -0.7], [1.9, -0.7]]) {
          h.add(h.cylZ(0.13, 0.2, 40), h.M.titanium('#BDB09A', { rough: 0.45 }), [x, y, -0.02]);
          h.add(h.cylZ(0.05, 0.215, 24), h.M.metal('#2d2b29', 0.5), [x, y, -0.02]);
        }
      } },
    { id: 'speaker', z: -0.36, extra: -1.3, appear: ap(1), assemble: as(1), shadow: [1.1, 1.0], seed: 5,
      build(h) {
        h.add(h.cylZ(0.52, 0.12, 72), h.M.matte('#6F6A64', 0.55), [-1.4, 0, 0]);
        h.add(h.cylZ(0.4, 0.04, 72, 0.36), h.M.matte('#3E3B38', 0.5), [-1.4, 0, 0.075]);
        const dots = [];
        for (const [n, r] of [[10, 0.12], [18, 0.22], [26, 0.32]]) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; dots.push([-1.4 + r * Math.cos(a), r * Math.sin(a), 0.1]); }
        h.inst(h.cylZ(0.022, 0.03, 12), h.M.matte('#141312', 0.7), dots);
        h.add(h.cylZ(0.06, 0.04, 24, 0.05), h.M.metal('#A39C92', 0.3), [-1.4, 0, 0.1]);
      } },
    { id: 'battery', z: -0.34, extra: -0.9, appear: ap(2), assemble: as(2), shadow: [2.3, 1.0], seed: 7,
      build(h) {
        h.add(h.slab(2.3, 1.15, 0.15, 0.1, { seg: 8, bevel: 0.03 }), h.M.matte('#8C867E', 0.45, { clearcoat: 0.3 }), [0.65, 0, 0]);
        h.add(h.box(2.15, 0.36, 0.012, 0.004), h.M.matte(ORANGE, 0.45), [0.65, -0.12, 0.09]);
        h.add(h.box(2.15, 0.06, 0.012, 0.004), h.M.matte('#2d2b29', 0.5), [0.65, 0.25, 0.09]);
        h.add(h.box(0.3, 0.2, 0.05, 0.01), h.M.metal('#B8B2A8', 0.3), [-0.62, 0.15, 0.0]);
        h.add(h.box(0.3, 0.2, 0.05, 0.01), h.M.metal('#C9A25B', 0.3), [-0.62, -0.2, 0.0]);
      } },
    { id: 'pcb', z: -0.13, extra: 0, appear: ap(3), assemble: as(3), shadow: [4.0, 1.0], seed: 11,
      build(h) {
        h.add(h.slab(4.0, 1.7, 0.05, 0.14, { seg: 8, bevel: 0.012, bseg: 2 }), h.M.pcb('#3F5E48'), [0, 0, 0]);
        const dark = h.M.matte('#1B1A19', 0.38, { clearcoat: 0.4, clearcoatRoughness: 0.25 }), gold = h.M.metal('#D6B25F', 0.28), silver = h.M.metal('#C9C9C9', 0.25);
        const chips = [[-0.3, 0.2, 0.62, 0.62, 0.07], [0.75, 0.5, 0.5, 0.34, 0.06], [0.75, -0.08, 0.5, 0.34, 0.06], [1.5, 0.42, 0.22, 0.22, 0.05], [1.5, -0.3, 0.22, 0.22, 0.05], [-1.35, 0.5, 0.3, 0.2, 0.05], [-1.35, -0.1, 0.3, 0.2, 0.05], [0.1, -0.6, 0.4, 0.18, 0.05]];
        const pins = [];
        chips.forEach(([x, y, w, hh, d]) => {
          h.add(h.box(w, hh, d, 0.012), dark, [x, y, 0.025 + d / 2]);
          const n = Math.max(3, Math.floor(w / 0.075));
          for (let i = 0; i < n; i++) for (const sy of [-1, 1]) pins.push([x - w / 2 + (i + 0.5) * (w / n), y + sy * (hh / 2 + 0.014), 0.034]);
        });
        h.inst(new THREE.BoxGeometry(0.032, 0.045, 0.012), silver, pins);
        h.add(h.box(0.86, 0.16, 0.1, 0.02), h.M.matte('#D8CFC0', 0.5), [-1.05, -0.65, 0.075]);
        const pads = []; for (let i = 0; i < 12; i++) pads.push([-0.6 + i * 0.16, -0.78, 0.03]);
        h.inst(h.box(0.07, 0.05, 0.012, 0.004), gold, pads);
        const R = h.rng(41), vias = [];
        while (vias.length < 70) {
          const x = (R() - 0.5) * 3.7, y = (R() - 0.5) * 1.5;
          if (chips.some(([cx, cy, w, hh]) => Math.abs(x - cx) < w / 2 + 0.09 && Math.abs(y - cy) < hh / 2 + 0.09) || Math.abs(y + 0.65) < 0.14 && x < -0.5) continue;
          vias.push([x, y, 0.027]);
        }
        h.inst(h.cylZ(0.022, 0.008, 12), gold, vias);
        const tr = (x, y, w, hh) => h.add(h.box(w, hh, 0.008, 0.003), gold, [x, y, 0.027]);
        tr(0.2, 0.2, 0.55, 0.022); tr(0.48, 0.0, 0.022, 0.5); tr(-0.85, 0.2, 0.6, 0.022); tr(-0.85, -0.15, 0.022, 0.7); tr(1.1, -0.19, 0.8, 0.022); tr(1.5, 0.05, 0.022, 0.4);
      } },
    { id: 'screws', z: -0.05, extra: 0.6, appear: ap(4), assemble: as(4), seed: 13,
      build(h) {
        const m = h.M.metal('#B4AEA4', 0.28), slot = h.M.matte('#2a2826', 0.6);
        for (const [x, y] of [[-1.85, 0.68], [1.85, 0.68], [-1.85, -0.68], [1.85, -0.68]]) {
          h.add(h.cylZ(0.05, 0.22, 24), m, [x, y, 0]);
          h.add(h.cylZ(0.11, 0.05, 40, 0.1), m, [x, y, 0.13]);
          h.add(h.box(0.15, 0.022, 0.02, 0.004), slot, [x, y, 0.155]); h.add(h.box(0.022, 0.15, 0.02, 0.004), slot, [x, y, 0.155]);
        }
      } },
    { id: 'led', z: 0.04, extra: 1.25, appear: ap(5), assemble: as(5), shadow: [4.0, 0.9], seed: 17,
      build(h) {
        h.add(h.slab(4.0, 1.7, 0.1, 0.12, { seg: 10, bevel: 0.012, bseg: 2 }), h.M.matte('#030303', 0.5, { envMapIntensity: 0.2 }), [0, 0, 0]);
        const n = COLS * ROWS, px = (c, r) => [(c - (COLS - 1) / 2) * PITCH, ((ROWS - 1) / 2 - r) * PITCH];
        const list = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const [x, y] = px(c, r); list.push([x, y, 0.065]); }
        h.inst(h.box(0.082, 0.082, 0.03, 0.014), h.M.matte('#171513', 0.9, { envMapIntensity: 0.25 }), list);
        const lit = h.inst(h.box(0.086, 0.086, 0.045, 0.018), h.M.basic('#FFE8B0'), Array.from({ length: 16 }, () => [0, 0, 0]));
        const glowMat = h.M.glow(h.glowTexture());
        const glow = h.inst(new THREE.PlaneGeometry(0.5, 0.5), glowMat, Array.from({ length: 16 }, () => [0, 0, 0]));
        for (const lx of []) { const pl = new THREE.PointLight('#FFD58A', 0.3, 1.4, 2); pl.position.set(lx, 0.0, 0.55); h.group.add(pl); }
        const M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1);
        let last = '';
        return { update(t) {
          const eye = t >= 7.4 && t < 7.46 ? EYE.half : t >= 7.46 && t < 7.54 ? EYE.closed : t >= 7.54 && t < 7.6 ? EYE.half : EYE.open;
          const key = eye[0] + eye[1] + eye[2]; if (key === last) return; last = key;
          let j = 0;
          for (const c0 of [12, 22]) eye.forEach((row, ri) => [...row].forEach((ch, ci) => {
            if (ch !== 'X') return; const [x, y] = px(c0 + ci, 7 + ri);
            P.set(x, y, 0.09); M.compose(P, q, S1); lit.setMatrixAt(j, M);
            P.set(x, y, 0.118); M.compose(P, q, S1); glow.setMatrixAt(j, M); j++;
          }));
          lit.count = glow.count = j; lit.instanceMatrix.needsUpdate = glow.instanceMatrix.needsUpdate = true;
        } };
      } },
    { id: 'frame', z: -0.05, extra: 2.2, appear: ap(6), assemble: as(6), shadow: [4.6, 1.0], seed: 19,
      build(h) { h.add(h.slab(4.6, 2.0, 0.3, 0.42, { hole: { w: 4.06, h: 1.76, r: 0.14 } }), h.M.titanium(FRAME, { rough: 0.36 }), [0, 0, 0]); } },
    ...[-1, 1].map((s, i) => ({ id: 'knob' + i, z: -0.05, extra: 2.2, xExtra: s * 0.55, appear: ap(7), assemble: as(6), shadow: [0.6, 0.7], seed: 23 + i,
      build(h) {
        h.add(h.knob(0.33, 0.34, 44, 132, s), h.M.anodized(ORANGE), [s * 2.44, 0, 0], { raw: true });
        h.add(h.cylX(0.4, 0.05, 72), h.M.anodized('#D95A12'), [s * 2.31, 0, 0]);
      } })),
    { id: 'glass', z: 0.14, extra: 3.5, appear: ap(8), assemble: as(7), shadow: [4.3, 0.6], seed: 31,
      build(h) {
        h.add(h.slab(4.32, 1.86, 0.03, 0.3, { seg: 14, bevel: 0.012, bseg: 3 }), h.M.glass(), [0, 0, 0], { order: 10, cast: false });
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(h.slab(4.32, 1.86, 0.03, 0.3, { seg: 14, bevel: 0.012, bseg: 3 }), 25), new THREE.LineBasicMaterial({ color: '#7A7570', transparent: true, opacity: 0 }));
        h.group.add(e);
        return { update(t, p) { e.material.opacity = 0.35 * clamp01((p - 0.7) / 0.3); } };
      } },
  ],
  callouts: [
    { text: 'Dot-matrix display', anchor: [-0.9, 0.55, 0.16], label: [520, 215] },
    { text: 'Orange knobs', anchor: [2.55, 0.2, -0.05], label: [1470, 235] },
    { text: 'Titanium shell', anchor: [0.9, -0.97, 0.0], label: [1400, 880] },
  ],
};
