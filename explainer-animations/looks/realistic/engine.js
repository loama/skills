// High-poly PBR explainer engine: studio environment, soft shadows, scan-line reveal, exploded assembly, pill callouts.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const clamp01 = (x) => Math.min(1, Math.max(0, x));
export const ease = {
  outCubic: (x) => 1 - Math.pow(1 - clamp01(x), 3),
  outQuint: (x) => 1 - Math.pow(1 - clamp01(x), 5),
  inOut: (x) => { x = clamp01(x); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; },
};
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- geometry ----------
function rrPath(path, w, h, r, seg, ccw = true) {
  const pts = [];
  const cs = [[w / 2 - r, h / 2 - r, 0], [-w / 2 + r, h / 2 - r, Math.PI / 2], [-w / 2 + r, -h / 2 + r, Math.PI], [w / 2 - r, -h / 2 + r, 1.5 * Math.PI]];
  for (const [cx, cy, a0] of cs) for (let i = 0; i <= seg; i++) { const a = a0 + (i / seg) * Math.PI / 2; pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  if (!ccw) pts.reverse();
  pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}
export function slab(w, h, d, r, { seg = 14, hole = null, bevel = 0.035, bseg = 4 } = {}) {
  const s = rrPath(new THREE.Shape(), w, h, r, seg);
  if (hole) s.holes.push(rrPath(new THREE.Path(), hole.w, hole.h, hole.r, seg, false));
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: bseg, curveSegments: 1 });
  g.translate(0, 0, -d / 2);
  return g;
}
export const box = (w, h, d, r = 0.008) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2));
export const cylZ = (r, len, seg = 48, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, len, seg); g.rotateX(Math.PI / 2); return g; };
export const cylX = (r, len, seg = 48, r2 = r) => { const g = new THREE.CylinderGeometry(r2, r, len, seg); g.rotateZ(Math.PI / 2); return g; };
// Knob: lathe profile with knurl ridges on the grip band. Axis +x.
export function knob(R = 0.33, L = 0.34, ridges = 44, seg = 132, dir = 1) {
  const h = L / 2, y0 = -h + 0.05, y1 = h - 0.09;
  const prof = [[0, h + 0.012], [R * 0.55, h + 0.009], [R * 0.84, h - 0.012], [R * 0.95, h - 0.05], [R, y1], [R, y0], [R * 0.97, -h + 0.02], [R * 0.9, -h], [0, -h]];
  const g = new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), seg);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i), z = p.getZ(i);
    if (Math.abs(y - y1) < 1e-5 || Math.abs(y - y0) < 1e-5) {
      const th = Math.atan2(z, x), k = 0.5 + 0.5 * Math.cos(ridges * th), f = 1 - 0.05 * Math.pow(1 - k, 1.4);
      p.setX(i, x * f); p.setZ(i, z * f);
    }
  }
  g.rotateZ(-dir * Math.PI / 2);
  return toCreasedNormals(g, 1.0);
}
export function prep(geo, crease = 0.6) { const g = toCreasedNormals(geo.index ? geo : geo.clone(), crease); return g; }

// ---------- materials ----------
function brushedTexture(seed = 5) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const x = c.getContext('2d'); const R = rng(seed);
  for (let y = 0; y < 256; y++) for (let xx = 0; xx < 256; xx++) { const v = 200 + Math.floor(R() * 55); x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(xx, y, 1, 1); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t;
}
const BAND = 0.05;
function scanify(mat, uni, depth = false) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uLvl = uni;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (inverse(viewMatrix) * mvPosition).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uLvl;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (vWP.y > uLvl) discard;');
    if (!depth) sh.fragmentShader = sh.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>\n float bd = uLvl - vWP.y; if (bd < ${BAND.toFixed(3)}) gl_FragColor.rgb += (1.0 - bd / ${BAND.toFixed(3)}) * vec3(1.0, 0.82, 0.58) * 0.5;`);
  };
  mat.customProgramCacheKey = () => 'scan' + (depth ? 'd' : 'c');
  return mat;
}
function makeMaterials(uni, brushed) {
  const P = (o) => scanify(new THREE.MeshPhysicalMaterial(o), uni);
  return {
    titanium: (color, o = {}) => P({ color, metalness: 1, roughness: o.rough ?? 0.36, roughnessMap: brushed, anisotropy: 0.85, anisotropyRotation: 0 }),
    anodized: (color) => P({ color, metalness: 0.55, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.12 }),
    matte: (color, rough = 0.6, o = {}) => P({ color, metalness: 0, roughness: rough, ...o }),
    metal: (color, rough = 0.3) => P({ color, metalness: 1, roughness: rough }),
    pcb: (color) => P({ color, metalness: 0, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.3 }),
    glass: () => P({ color: '#ffffff', metalness: 0, roughness: 0.04, transmission: 1, thickness: 0.06, specularIntensity: 0.9, envMapIntensity: 1.0, clearcoat: 0, ior: 1.45 }),
    basic: (color) => scanify(new THREE.MeshBasicMaterial({ color, toneMapped: false }), uni),
    glow: (map) => scanify(new THREE.MeshBasicMaterial({ color: '#FFD890', map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.5 }), uni),
  };
}

function studioEnv() {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(34, 18, 34), new THREE.MeshBasicMaterial({ color: '#57524c', side: THREE.BackSide })); room.position.set(0, 5, 0); s.add(room);
  const panel = (w, h, pos, k, color = '#fff4e2') => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(9, 5, [-6, 8, 6], 5);          // key softbox
  panel(1.1, 12, [-10, 2, 1], 9);      // left tall strip
  panel(0.9, 12, [10, 2, 4], 7);       // right tall strip
  panel(14, 1.3, [0, 11, 0], 6);       // overhead strip
  panel(11, 1.0, [0, 3, -10], 5);      // rim strip
  panel(14, 5, [0, -1, 11], 1.9, '#efe6d8'); panel(8, 8, [10, 1, -4], 1.4, '#e8dfd0'); // front fill
  panel(30, 30, [0, -6, 0], 0.7, '#8a8176'); // floor bounce
  return s;
}
function blobTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(60,50,40,1)'); g.addColorStop(0.45, 'rgba(60,50,40,0.5)'); g.addColorStop(1, 'rgba(60,50,40,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ---------- the explainer ----------
export function createExplainer(host, S, font) {
  const W = 1920, H = 1080;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
  renderer.setPixelRatio(2); renderer.setSize(W, H); renderer.transmissionResolutionScale = 0.5; renderer.setClearColor(S.bg);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = S.exposure ?? 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.VSMShadowMap;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(studioEnv(), 0.02).texture; scene.environmentIntensity = S.envIntensity ?? 0.9;
  const cam = new THREE.PerspectiveCamera(S.camera.fov, W / H, 1, 100);
  scene.add(new THREE.HemisphereLight('#fff6ea', '#b9ad9e', 0.35));
  const sun = new THREE.DirectionalLight('#fff1de', 2.0); sun.position.set(-3, 12, 5); sun.target.position.set(0, -1, 0);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 12; sun.shadow.blurSamples = 16; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.015;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 40 }); scene.add(sun, sun.target);

  const rig = new THREE.Group(); rig.rotation.order = 'YXZ'; scene.add(rig);
  const stack = new THREE.Group(); rig.add(stack);
  const ag = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, S.axis.from), new THREE.Vector3(0, 0, S.axis.to)]);
  const axisLine = new THREE.Line(ag, new THREE.LineDashedMaterial({ color: S.ink, dashSize: 0.14, gapSize: 0.11, transparent: true, opacity: 0 }));
  axisLine.computeLineDistances(); stack.add(axisLine);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ color: '#2a2018', opacity: S.groundShadow ?? 0.24 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = S.ground; ground.receiveShadow = true; scene.add(ground);
  const blobTex = blobTexture(); const blobGroup = new THREE.Group(); scene.add(blobGroup);
  const brushed = brushedTexture();
  const parts = [];
  for (const spec of S.parts) {
    const uni = { value: -10 };
    const group = new THREE.Group(); stack.add(group);
    const M = makeMaterials(uni, brushed);
    const depthMat = scanify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), uni, true);
    const h = {
      THREE, uni, group, slab, box, cylX, cylZ, knob, M, rng, glowTexture, scanify,
      add(geo, material, pos = [0, 0, 0], o = {}) {
        const mesh = new THREE.Mesh(o.raw ? geo : prep(geo, o.crease), material); mesh.position.set(...pos);
        mesh.castShadow = o.cast !== false; mesh.receiveShadow = true; if (mesh.castShadow) mesh.customDepthMaterial = depthMat;
        if (o.order) mesh.renderOrder = o.order; group.add(mesh); return mesh;
      },
      inst(geo, material, list, o = {}) {
        const im = new THREE.InstancedMesh(geo, material, list.length); const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
        list.forEach((p, i) => { s.set(p[3] ?? 1, p[4] ?? 1, p[5] ?? 1); m.compose(new THREE.Vector3(p[0], p[1], p[2]), q, s); im.setMatrixAt(i, m); });
        im.receiveShadow = true; im.castShadow = !!o.cast; if (o.cast) im.customDepthMaterial = depthMat; group.add(im); return im;
      },
    };
    const api = spec.build(h) || {};
    let blob = null;
    if (spec.shadow) {
      blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.05, toneMapped: false }));
      blob.rotation.x = -Math.PI / 2; blob.renderOrder = -1;
      const wrap = new THREE.Group(); wrap.add(blob); blobGroup.add(wrap); blob.userData.wrap = wrap;
    }
    parts.push({ spec, uni, group, api, blob, box: new THREE.Box3() });
  }

  // film grain (seeded noise tile, offset per 24 fps step) + vignette as one screen-space pass
  const nd = new Uint8Array(256 * 256 * 4), GR = rng(77);
  for (let i = 0; i < nd.length; i += 4) nd[i] = nd[i + 1] = nd[i + 2] = Math.floor(GR() * 256), nd[i + 3] = 255;
  const noiseTex = new THREE.DataTexture(nd, 256, 256, THREE.RGBAFormat); noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping; noiseTex.magFilter = noiseTex.minFilter = THREE.NearestFilter; noiseTex.needsUpdate = true;
  const fx = new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false,
    uniforms: { uOff: { value: new THREE.Vector2() }, uRes: { value: new THREE.Vector2(W * renderer.getPixelRatio(), H * renderer.getPixelRatio()) }, uCell: { value: renderer.getPixelRatio() }, uGrain: { value: S.grain || 0 }, uVig: { value: S.vignette || 0 }, uNoise: { value: noiseTex } },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `precision mediump float; uniform float uCell, uGrain, uVig; uniform vec2 uRes, uOff; uniform sampler2D uNoise;
      void main(){
        float n = texture2D(uNoise, gl_FragCoord.xy / (256.0 * uCell) + uOff).r - 0.5;
        vec2 uv = gl_FragCoord.xy / uRes;
        float r = length((uv - vec2(0.5, 0.48)) * vec2(1.0, 0.9));
        float aV = smoothstep(0.45, 0.85, r) * uVig;
        float aG = abs(n) * 2.0 * uGrain;
        float a = aG + aV * (1.0 - aG);
        vec3 col = (vec3(n > 0.0 ? 1.0 : 0.0) * aG + vec3(0.275, 0.22, 0.157) * aV * (1.0 - aG)) / max(a, 1e-5);
        gl_FragColor = vec4(col, a);
      }`,
  });
  const fxMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fx); fxMesh.frustumCulled = false; fxMesh.renderOrder = 9999; if (S.grain || S.vignette) scene.add(fxMesh); // full-screen alpha blend costs about 0.07 s per frame, so it is opt-in
  // callout overlay
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  host.appendChild(svg);
  const mk = (n, a, parent = svg) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); parent.appendChild(e); return e; };
  const meas = document.createElement('canvas').getContext('2d'); meas.font = `600 ${S.tagSize}px ${font}`;
  const callouts = S.callouts.map((c, i) => {
    const tw = meas.measureText(c.text).width, PH = 58, w = 62 + tw + 26;
    const o = { c, w, PH };
    o.path = mk('path', { fill: 'none', stroke: S.ink, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': '1 1' });
    o.dot = mk('circle', { r: 6, fill: S.bg, stroke: '#F26B1F', 'stroke-width': 3 });
    o.g = mk('g', {});
    mk('rect', { x: 0, y: -PH / 2, width: w, height: PH, rx: PH / 2, fill: '#F3ECDF', stroke: S.ink, 'stroke-width': 1.6 }, o.g);
    mk('circle', { cx: 31, cy: 0, r: 20, fill: '#F26B1F' }, o.g);
    const n = mk('text', { x: 31, y: 0, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: '#FFF3E0', 'font-size': 23, 'font-family': font }, o.g); n.textContent = String(i + 1);
    const t = mk('text', { x: 62, y: 1, 'dominant-baseline': 'central', fill: '#3A3632', 'font-size': S.tagSize, 'font-family': font }, o.g); t.textContent = c.text;
    return o;
  });

  const v = new THREE.Vector3();
  function render(t) {
    const T = S.timing;
    let eSum = 0;
    for (const p of parts) {
      const sp = p.spec;
      const ap = clamp01((t - sp.appear[0]) / sp.appear[1]);
      p.ap = ap;
      const drift = 0.06 * (1 - ease.outCubic(t / T.appearEnd));
      const e = (1 - ease.outCubic((t - sp.assemble[0]) / sp.assemble[1])) * (1 + drift);
      p.e = e; eSum += e;
      p.group.position.set((sp.xExtra || 0) * e, -(1 - ease.outCubic(ap)) * 0.35, sp.z + sp.extra * e);
      p.group.visible = ap > 0;
    }
    const E = eSum / parts.length;
    stack.position.set(0, 0, S.rig.center - S.rig.shift * E);
    const orbit = (t / (S.duration / 1000)) - 0.5;
    rig.rotation.set(S.rig.pitch, S.rig.yaw + orbit * S.rig.orbit, 0);
    axisLine.material.opacity = 0.6 * clamp01(t / 1.2) * clamp01(E * 3.2);
    const cz = S.camera.zoom, zt = ease.inOut((t - T.assembleStart) / (T.assembleEnd - T.assembleStart + 0.6));
    cam.zoom = cz[0] + (cz[1] - cz[0]) * zt; cam.updateProjectionMatrix();
    const el = S.camera.elev, d = S.camera.dist;
    cam.position.set(0, d * Math.sin(el), d * Math.cos(el)); cam.lookAt(S.camera.target[0], S.camera.target[1], 0);
    blobGroup.position.y = S.ground + 0.005;
    scene.updateMatrixWorld(true);
    for (const p of parts) {
      if (p.ap > 0 && p.ap < 1) { p.box.setFromObject(p.group); p.uni.value = p.box.min.y - BAND + (p.box.max.y - p.box.min.y + 2 * BAND) * ease.inOut(p.ap); }
      else p.uni.value = p.ap >= 1 ? 1e5 : -1e5;
      p.api.update && p.api.update(t, p.ap, p.e);
      if (p.blob) {
        p.group.getWorldPosition(v);
        const w = p.blob.userData.wrap; w.position.set(v.x + S.shadowShift[0], 0, v.z + S.shadowShift[1]); w.rotation.y = rig.rotation.y;
        const [sw, sd] = p.spec.shadow; p.blob.scale.set(sw * 1.3, sd * 1.6, 1);
        p.blob.material.opacity = S.shadowOpacity * ease.outCubic(p.ap);
      }
    }
    renderer.render(scene, cam);
    { const R2 = rng(Math.floor(t * 24 + 1e-6) * 7919 + 13); fx.uniforms.uOff.value.set(Math.floor(R2() * 256) / 256, Math.floor(R2() * 256) / 256); }

    callouts.forEach((o, i) => {
      const c = o.c, st = T.calloutStart + i * T.calloutStagger;
      const lp = ease.outCubic((t - st) / 0.75), tp = ease.outCubic((t - st - 0.4) / 0.5);
      v.set(...c.anchor); stack.localToWorld(v); v.project(cam);
      const ax = (v.x * 0.5 + 0.5) * W, ay = (-v.y * 0.5 + 0.5) * H;
      const [lx, ly] = c.label; const dir = lx >= ax ? 1 : -1, ex = ax + dir * Math.abs(ly - ay);
      o.path.setAttribute('d', `M${ax},${ay} L${ex},${ly} L${lx},${ly}`);
      o.path.setAttribute('stroke-dashoffset', 1 - lp); o.path.setAttribute('opacity', lp > 0 ? 1 : 0);
      o.dot.setAttribute('cx', ax); o.dot.setAttribute('cy', ay); o.dot.setAttribute('r', 7 * ease.outCubic((t - st) / 0.3)); o.dot.setAttribute('opacity', t > st ? 1 : 0);
      const x0 = dir > 0 ? lx : lx - o.w, sc = 0.9 + 0.1 * tp;
      o.g.setAttribute('transform', `translate(${lx},${ly}) scale(${sc}) translate(${dir > 0 ? 0 : -o.w},0)`);
      o.g.setAttribute('opacity', tp);
    });
  }
  return { render, THREE, renderer };
}
