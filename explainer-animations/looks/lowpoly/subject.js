// The Duo device as a declarative parts list. Units are arbitrary; body is 4.6 x 2.0, about 0.66 deep.
// z is the assembled position along the explode axis, extra is the exploded offset (front is +z).
import * as THREE from 'three';
import { clamp01, ease } from './engine.js';

const CREAM = '#E9E0D1', FRAME = '#E4DACA', SHELL = '#D6CBB9', ORANGE = '#F26B1F', INK = '#7A7570';
const COLS = 40, ROWS = 17, PITCH = 0.096;
const EYE = { open: ['..XX..', '.X..X.', 'X....X'], half: ['', '..XX..', '.X..X.'], closed: ['', '.XXXX.', ''] };

// appear and assemble windows [start, duration] in seconds
const ap = (i) => [0.05 + i * 0.16, 1.0];
const as = (i) => [2.2 + i * 0.2, 1.8];

export default {
  duration: 8000, bg: '#DEDAD5', ink: INK,
  timing: { appearEnd: 2.2, assembleStart: 2.2, assembleEnd: 4.8, calloutStart: 4.9, calloutStagger: 0.38 },
  camera: { fov: 16, dist: 30, elev: 0.3, zoom: [1.32, 1.72], target: [0.0, -0.05] },
  rig: { pitch: 0.1, yaw: 0.7, orbit: 0.07, center: 0.2, shift: 0.55 },
  axis: { from: -3.3, to: 3.9 },
  ground: -1.45, shadowShift: [0.3, 0.1], shadowOpacity: 0.085,
  parts: [
    { id: 'shell', z: -0.36, extra: -2.1, appear: ap(0), assemble: as(0), shadow: [4.6, 1.0], seed: 3,
      build(h) {
        h.add(h.slab(4.6, 2.0, 0.06, 0.42, { seg: 3 }), h.mat(SHELL), [0, 0, -0.14]);
        h.add(h.slab(4.6, 2.0, 0.3, 0.42, { seg: 3, hole: { w: 4.32, h: 1.72, r: 0.3 } }), h.mat(SHELL), [0, 0, 0.04]);
        // inner standoffs
        for (const [x, y] of [[-1.9, 0.7], [1.9, 0.7], [-1.9, -0.7], [1.9, -0.7]]) h.add(h.cylZ(0.13, 0.2, 6), h.mat('#CBBFAB'), [x, y, -0.02]);
      } },
    { id: 'speaker', z: -0.36, extra: -1.3, appear: ap(1), assemble: as(1), shadow: [1.1, 1.0], seed: 5,
      build(h) {
        h.group.userData.x = -1.4;
        h.add(h.cylZ(0.52, 0.12, 14), h.mat('#77716A'), [-1.4, 0, 0]);
        h.add(h.cylZ(0.36, 0.05, 14, 0.3), h.mat('#4B4743'), [-1.4, 0, 0.08]);
        h.add(h.cylZ(0.13, 0.08, 8, 0.08), h.mat('#A59E94'), [-1.4, 0, 0.12]);
      } },
    { id: 'battery', z: -0.34, extra: -0.9, appear: ap(2), assemble: as(2), shadow: [2.3, 1.0], seed: 7,
      build(h) {
        h.add(h.slab(2.3, 1.15, 0.15, 0.1, { seg: 2, bevel: 0.02 }), h.mat('#BDB5AA'), [0.65, 0, 0]);
        h.add(h.box(2.2, 0.34, 0.01), h.mat(ORANGE), [0.65, -0.1, 0.085]);
        h.add(h.box(0.28, 0.18, 0.06), h.mat('#8E877D'), [-0.62, 0.0, 0.0]);
      } },
    { id: 'pcb', z: -0.13, extra: 0, appear: ap(3), assemble: as(3), shadow: [4.0, 1.0], seed: 11,
      build(h) {
        h.add(h.slab(4.0, 1.7, 0.05, 0.14, { seg: 2, bevel: 0.01 }), h.mat('#A3B49C'), [0, 0, 0]);
        const dark = h.mat('#3C3A38'), gold = h.mat('#D9BF72');
        const chips = [[-0.3, 0.2, 0.62, 0.62, 0.07], [0.75, 0.5, 0.5, 0.34, 0.06], [0.75, -0.08, 0.5, 0.34, 0.06], [1.5, 0.42, 0.22, 0.22, 0.05], [1.5, -0.3, 0.22, 0.22, 0.05], [-1.35, 0.5, 0.3, 0.2, 0.05], [-1.35, -0.1, 0.3, 0.2, 0.05], [0.1, -0.6, 0.4, 0.18, 0.05]];
        chips.forEach(([x, y, w, hh, d]) => h.add(h.box(w, hh, d), dark, [x, y, 0.025 + d / 2]));
        h.add(h.box(0.86, 0.16, 0.1), h.mat('#C9C0B0'), [-1.05, -0.65, 0.075]);
        for (let i = 0; i < 12; i++) h.add(h.box(0.07, 0.05, 0.012), gold, [-0.6 + i * 0.16, -0.78, 0.03]);
        const tr = (x, y, w, hh) => h.add(h.box(w, hh, 0.008), gold, [x, y, 0.028]);
        tr(0.2, 0.2, 0.55, 0.025); tr(0.48, 0.0, 0.025, 0.5); tr(-0.85, 0.2, 0.6, 0.025); tr(-0.85, -0.15, 0.025, 0.7); tr(1.1, -0.19, 0.8, 0.025); tr(1.5, 0.05, 0.025, 0.4);
      } },
    { id: 'screws', z: -0.05, extra: 0.6, appear: ap(4), assemble: as(4), seed: 13,
      build(h) {
        const m = h.mat('#A9A298');
        for (const [x, y] of [[-1.85, 0.68], [1.85, 0.68], [-1.85, -0.68], [1.85, -0.68]]) {
          h.add(h.cylZ(0.05, 0.22, 6), m, [x, y, 0]);
          h.add(h.cylZ(0.11, 0.05, 8), h.mat('#8F887E'), [x, y, 0.13]);
        }
      } },
    { id: 'led', z: 0.04, extra: 1.25, appear: ap(5), assemble: as(5), shadow: [4.0, 0.9], seed: 17,
      build(h) {
        h.add(h.slab(4.0, 1.7, 0.1, 0.12, { seg: 2, bevel: 0.01 }), h.mat('#0B0A09', { rough: 0.5 }), [0, 0, 0]);
        const n = COLS * ROWS;
        const dark = new THREE.InstancedMesh(new THREE.BoxGeometry(0.082, 0.082, 0.03), new THREE.MeshStandardMaterial({ color: '#34312D', roughness: 0.5, flatShading: true }), n);
        const lit = new THREE.InstancedMesh(new THREE.BoxGeometry(0.086, 0.086, 0.045), new THREE.MeshBasicMaterial({ color: '#FFE8B0' }), 16);
        h.group.add(dark, lit);
        const M = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3();
        const px = (c, r) => [(c - (COLS - 1) / 2) * PITCH, ((ROWS - 1) / 2 - r) * PITCH];
        let last = '';
        return { update(t, p) {
          const eye = t >= 7.4 && t < 7.46 ? EYE.half : t >= 7.46 && t < 7.54 ? EYE.closed : t >= 7.54 && t < 7.6 ? EYE.half : EYE.open;
          const key = p.toFixed(3) + eye[0] + eye[1] + eye[2]; if (key === last) return; last = key;
          let k = 0;
          for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
            const s = ease.outCubic(clamp01(p * 2.1 - ((c / COLS) * 0.6 + (r / ROWS) * 0.4) * 1.1));
            const [x, y] = px(c, r); P.set(x, y, 0.065); Sc.setScalar(Math.max(s, 1e-4)); M.compose(P, q, Sc); dark.setMatrixAt(k++, M);
          }
          dark.instanceMatrix.needsUpdate = true;
          let j = 0;
          for (const c0 of [12, 22]) eye.forEach((row, ri) => [...row].forEach((ch, ci) => {
            if (ch !== 'X') return; const [x, y] = px(c0 + ci, 7 + ri); const s = ease.outCubic(clamp01(p * 2.4 - 1.2));
            P.set(x, y, 0.09); Sc.setScalar(Math.max(s, 1e-4)); M.compose(P, q, Sc); lit.setMatrixAt(j++, M);
          }));
          lit.count = j; lit.instanceMatrix.needsUpdate = true;
        } };
      } },
    { id: 'frame', z: -0.05, extra: 2.2, appear: ap(6), assemble: as(6), shadow: [4.6, 1.0], seed: 19,
      build(h) { h.add(h.slab(4.6, 2.0, 0.3, 0.42, { seg: 3, hole: { w: 4.06, h: 1.76, r: 0.14 } }), h.mat(FRAME), [0, 0, 0]); } },
    { id: 'knobL', z: -0.05, extra: 2.2, xExtra: -0.55, appear: ap(7), assemble: as(6), shadow: [0.6, 0.7], seed: 23,
      build(h) { h.add(h.cylX(0.33, 0.3, 10), h.mat(ORANGE), [-2.45, 0, 0]); h.add(h.cylX(0.4, 0.06, 10), h.mat('#D95A12'), [-2.32, 0, 0]); } },
    { id: 'knobR', z: -0.05, extra: 2.2, xExtra: 0.55, appear: ap(7), assemble: as(6), shadow: [0.6, 0.7], seed: 29,
      build(h) { h.add(h.cylX(0.33, 0.3, 10), h.mat(ORANGE), [2.45, 0, 0]); h.add(h.cylX(0.4, 0.06, 10), h.mat('#D95A12'), [2.32, 0, 0]); } },
    { id: 'glass', z: 0.14, extra: 3.5, appear: ap(8), assemble: as(7), shadow: [4.3, 0.6], seed: 31,
      build(h) {
        h.add(h.slab(4.32, 1.86, 0.03, 0.3, { seg: 3, bevel: 0.01 }), h.mat('#C9D8DE', { rough: 0.2, opacity: 0.09 }), [0, 0, 0], { order: 10 });
        const e = new THREE.LineSegments(new THREE.EdgesGeometry(h.slab(4.32, 1.86, 0.03, 0.3, { seg: 3, bevel: 0.01 }), 25), new THREE.LineBasicMaterial({ color: '#7A7570', transparent: true, opacity: 0 }));
        e.position.z = 0.0; h.group.add(e);
        return { update(t, p) { e.material.opacity = 0.55 * clamp01((p - 0.7) / 0.3); } };
      } },
  ],
  // anchors are in stack space (assembled). label = screen pixel of the label end.
  callouts: [
    { text: 'Dot-matrix display', anchor: [-0.9, 0.55, 0.16], label: [420, 250] },
    { text: 'Orange knobs', anchor: [2.55, 0.2, -0.05], label: [1500, 250] },
    { text: 'Titanium shell', anchor: [0.9, -0.97, 0.0], label: [1500, 880] },
  ],
};
