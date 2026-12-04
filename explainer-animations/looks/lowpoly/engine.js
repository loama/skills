// Low-poly explainer engine: faceted three.js parts, triangle flip-in, exploded assembly, callouts, camera.
import * as THREE from 'three';

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const ease = {
  outCubic: (x) => 1 - Math.pow(1 - clamp01(x), 3),
  outQuint: (x) => 1 - Math.pow(1 - clamp01(x), 5),
  inOut: (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
};
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- geometry helpers ----------
function rrPath(path, w, h, r, seg, ccw = true) {
  const pts = [];
  const cs = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, 1.5 * Math.PI]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * Math.PI / 2; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  if (!ccw) pts.reverse();
  pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}
// Rounded slab, optional rounded hole. Visible corner facets via `seg`.
export function slab(w, h, d, r, { seg = 3, hole = null, bevel = 0.025 } = {}) {
  const s = rrPath(new THREE.Shape(), w, h, r, seg);
  if (hole) s.holes.push(rrPath(new THREE.Path(), hole.w, hole.h, hole.r, seg, false));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 1, curveSegments: 1 });
  g.translate(0, 0, -d / 2);
  return g;
}
export const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cylZ = (r, len, seg = 10, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, len, seg); g.rotateX(Math.PI / 2); return g; };
export const cylX = (r, len, seg = 10, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, len, seg); g.rotateZ(Math.PI / 2); return g; };

// Non-indexed geometry with per-triangle centroid/axis/sweep and a seeded per-face tone jitter.
export function prep(geo, { jitter = 0.035, seed = 1, sweep = [1, 0.4, 0] } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.computeVertexNormals();
  g.computeBoundingBox();
  const bb = g.boundingBox, pos = g.attributes.position, n = pos.count, R = rng(seed);
  const cen = new Float32Array(n * 3), axis = new Float32Array(n * 3), rnd = new Float32Array(n), col = new Float32Array(n * 3);
  const sz = new THREE.Vector3(); bb.getSize(sz);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    const m = a.clone().add(b).add(c).multiplyScalar(1 / 3);
    e.copy(b).sub(a); if (e.lengthSq() < 1e-10) e.set(1, 0, 0); e.normalize();
    const sw = ((m.x - bb.min.x) / (sz.x || 1)) * sweep[0] + ((m.y - bb.min.y) / (sz.y || 1)) * sweep[1] + ((m.z - bb.min.z) / (sz.z || 1)) * sweep[2];
    const r = clamp01(0.78 * sw / (sweep[0] + sweep[1] + sweep[2] || 1) + 0.22 * R());
    const t = 1 + jitter * (R() * 2 - 1);
    for (let k = 0; k < 3; k++) { const o = (i + k) * 3; cen[o] = m.x; cen[o + 1] = m.y; cen[o + 2] = m.z; axis[o] = e.x; axis[o + 1] = e.y; axis[o + 2] = e.z; rnd[i + k] = r; col[o] = col[o + 1] = col[o + 2] = t; }
  }
  g.setAttribute('aCen', new THREE.BufferAttribute(cen, 3));
  g.setAttribute('aAxis', new THREE.BufferAttribute(axis, 3));
  g.setAttribute('aRnd', new THREE.BufferAttribute(rnd, 1));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

// Flat-shaded material whose triangles flip/scale in driven by the uniform `uni.value` (0..1).
export function facetMaterial(color, uni, { rough = 0.62, metal = 0, opacity = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, flatShading: true, vertexColors: true, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uAppear = uni;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aCen; attribute vec3 aAxis; attribute float aRnd; uniform float uAppear;')
      .replace('#include <begin_vertex>', `
        float sp = clamp(uAppear * 1.9 - aRnd * 0.9, 0.0, 1.0);
        float sc = 1.0 - pow(1.0 - sp, 3.0);
        vec3 lv = position - aCen;
        float ang = (1.0 - sc) * 1.5;
        float ca = cos(ang), sa = sin(ang);
        lv = lv * ca + cross(aAxis, lv) * sa + aAxis * dot(aAxis, lv) * (1.0 - ca);
        vec3 transformed = aCen + lv * sc + normal * (1.0 - sc) * 0.22;`);
  };
  m.customProgramCacheKey = () => 'facet-flip';
  return m;
}

function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(60,50,40,1)'); g.addColorStop(0.45, 'rgba(60,50,40,0.5)'); g.addColorStop(1, 'rgba(60,50,40,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- the explainer ----------
export function createExplainer(host, S) {
  const W = 1920, H = 1080;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H); renderer.setClearColor(S.bg);
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(S.camera.fov, W / H, 1, 100);
  scene.add(new THREE.HemisphereLight('#fff6ea', '#b9ad9e', 1.25));
  const sun = new THREE.DirectionalLight('#fff4e4', 2.3); sun.position.set(-7, 10, 9); scene.add(sun);
  const fill = new THREE.DirectionalLight('#dfe6f0', 0.45); fill.position.set(8, -2, 4); scene.add(fill);

  const rig = new THREE.Group(); rig.rotation.order = 'YXZ'; scene.add(rig);
  const stack = new THREE.Group(); rig.add(stack);

  // exploded axis guide
  const ag = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, S.axis.from), new THREE.Vector3(0, 0, S.axis.to)]);
  const axisLine = new THREE.Line(ag, new THREE.LineDashedMaterial({ color: S.ink, dashSize: 0.14, gapSize: 0.11, transparent: true, opacity: 0 }));
  axisLine.computeLineDistances(); stack.add(axisLine);

  // ground blobs
  const blobTex = blobTexture(); const blobGroup = new THREE.Group(); scene.add(blobGroup);
  const parts = [];
  for (const spec of S.parts) {
    const uni = { value: 0 };
    const group = new THREE.Group(); stack.add(group);
    const h = {
      THREE, uni, group, slab, box, cylX, cylZ, prep,
      mat: (color, o) => facetMaterial(color, uni, o),
      add(geo, material, pos = [0, 0, 0], o = {}) { const mesh = new THREE.Mesh(prep(geo, { seed: spec.seed || 1, ...o }), material); mesh.position.set(...pos); if (o.order) mesh.renderOrder = o.order; group.add(mesh); return mesh; },
    };
    const api = spec.build(h) || {};
    let blob = null;
    if (spec.shadow) {
      blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.1 }));
      blob.rotation.x = -Math.PI / 2; blob.renderOrder = -1;
      const wrap = new THREE.Group(); wrap.add(blob); blobGroup.add(wrap); blob.userData.wrap = wrap;
    }
    parts.push({ spec, uni, group, api, blob });
  }

  // callouts overlay
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  host.appendChild(svg);
  const mk = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); svg.appendChild(e); return e; };
  const callouts = S.callouts.map((c) => ({
    c,
    path: mk('path', { fill: 'none', stroke: S.ink, 'stroke-width': 1.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1' }),
    dot: mk('circle', { r: 4, fill: '#DEDAD5', stroke: S.ink, 'stroke-width': 1.5 }),
    idx: mk('text', { fill: S.ink, 'font-size': 15, 'font-weight': 500, 'letter-spacing': '0.08em', 'font-family': 'ui-monospace, "SF Mono", Menlo, monospace', opacity: 0.8 }),
    label: mk('text', { fill: S.ink, 'font-size': 27, 'font-weight': 500, 'letter-spacing': '-0.005em', 'font-family': '-apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif' }),
  }));
  callouts.forEach((o, i) => { o.idx.textContent = String(i + 1).padStart(2, '0'); o.label.textContent = o.c.text; });

  const v = new THREE.Vector3();
  function render(t) {
    const T = S.timing;
    // per-part appear and assemble
    let eSum = 0;
    for (const p of parts) {
      const sp = p.spec;
      p.uni.value = clamp01((t - sp.appear[0]) / sp.appear[1]);
      const drift = 0.06 * (1 - ease.outCubic(t / T.appearEnd));
      const e = (1 - ease.outCubic((t - sp.assemble[0]) / sp.assemble[1])) * (1 + drift);
      p.e = e; eSum += e;
      p.group.position.set((sp.xExtra || 0) * e, 0, sp.z + sp.extra * e);
      p.group.visible = p.uni.value > 0;
      p.api.update && p.api.update(t, p.uni.value, e);
    }
    const E = eSum / parts.length;
    stack.position.set(0, 0, S.rig.center - S.rig.shift * E);
    const orbit = (t / (S.duration / 1000)) - 0.5;
    rig.rotation.set(S.rig.pitch, S.rig.yaw + orbit * S.rig.orbit, 0);
    // axis guide
    axisLine.material.opacity = 0.6 * clamp01(t / 1.2) * clamp01(E * 3.2);
    // camera
    const cz = S.camera.zoom, zt = ease.inOut((t - T.assembleStart) / (T.assembleEnd - T.assembleStart + 0.6));
    cam.zoom = cz[0] + (cz[1] - cz[0]) * zt; cam.updateProjectionMatrix();
    const el = S.camera.elev, d = S.camera.dist;
    cam.position.set(0, d * Math.sin(el), d * Math.cos(el)); cam.lookAt(S.camera.target[0], S.camera.target[1], 0);
    // shadows
    blobGroup.position.y = S.ground; blobGroup.rotation.y = rig.rotation.y;
    scene.updateMatrixWorld(true);
    for (const p of parts) if (p.blob) {
      p.group.getWorldPosition(v);
      const w = p.blob.userData.wrap; w.position.set(v.x + S.shadowShift[0], 0, v.z + S.shadowShift[1]); w.rotation.y = rig.rotation.y;
      const [sw, sd] = p.spec.shadow;
      p.blob.scale.set(sw * 1.35, sd * 1.6, 1);
      p.blob.material.opacity = (S.shadowOpacity) * Math.min(1, p.uni.value * 2) * (1 - 0.35 * clamp01(p.e));
    }
    renderer.render(scene, cam);

    // callouts
    const CT = T.calloutStart;
    callouts.forEach((o, i) => {
      const c = o.c, st = CT + i * T.calloutStagger;
      const lp = ease.outCubic((t - st) / 0.75), tp = ease.outCubic((t - st - 0.35) / 0.55);
      rig.updateMatrixWorld(true);
      // anchors are stored in assembled stack space, so they follow the camera orbit
      v.set(...c.anchor); stack.localToWorld(v); v.project(cam);
      const ax = (v.x * 0.5 + 0.5) * W, ay = (-v.y * 0.5 + 0.5) * H;
      const [lx, ly] = c.label; const dir = lx >= ax ? 1 : -1;
      const ex = ax + dir * Math.abs(ly - ay), pad = 14;
      o.path.setAttribute('d', `M${ax},${ay} L${ex},${ly} L${lx - dir * pad},${ly}`);
      o.path.setAttribute('stroke-dashoffset', 1 - lp);
      o.path.setAttribute('opacity', lp > 0 ? 1 : 0);
      o.dot.setAttribute('cx', ax); o.dot.setAttribute('cy', ay); o.dot.setAttribute('r', 4.5 * ease.outCubic((t - st) / 0.3)); o.dot.setAttribute('opacity', t > st ? 1 : 0);
      const anchor = dir > 0 ? 'start' : 'end', slide = (1 - tp) * 12 * dir;
      o.label.setAttribute('text-anchor', anchor); o.label.setAttribute('x', lx + slide); o.label.setAttribute('y', ly + 9); o.label.setAttribute('opacity', tp);
      o.idx.setAttribute('text-anchor', anchor); o.idx.setAttribute('x', lx + slide); o.idx.setAttribute('y', ly - 22); o.idx.setAttribute('opacity', tp * 0.8);
    });
  }
  return { render, THREE, renderer };
}
