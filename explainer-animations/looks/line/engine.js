// Hidden-line exploded-view engine.
// A subject is a declarative list of parts built from primitives (see subject.js).
// The engine turns each part into: faces in the paper colour (depth only, with polygonOffset),
// static feature edges (dihedral angle above a threshold, plus open borders), and
// view-dependent silhouette edges recomputed every frame from the smooth edges.
// Everything is a pure function of time: seek(ms) renders the exact frame.
import * as THREE from "three";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

THREE.ColorManagement.enabled = false; // colours are raw sRGB hex end to end

const DEG = Math.PI / 180;
const W = 1920, H = 1080, SUPERSAMPLE = 2;

// ---------- easing and timing ----------
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const e = sx(t) - x, d = dx(t);
      if (Math.abs(e) < 1e-6 || Math.abs(d) < 1e-6) break;
      t -= e / d;
    }
    return sy(Math.min(1, Math.max(0, t)));
  };
}
export const ease = {
  draw: cubicBezier(0.45, 0.05, 0.25, 1),
  settle: cubicBezier(0.5, 0, 0.12, 1), // gentle start, long deceleration, no overshoot
  inOutSine: (x) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x))),
  outCubic: (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3),
};
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const span = (t, a, b) => clamp01((t - a) / (b - a));

// Seeded PRNG for any procedural scatter (mulberry32).
export function rng(seed = 1) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- primitives (all centred on their origin, Z is the default axis) ----------
function rrPath(w, h, r, path) {
  const x = -w / 2, y = -h / 2;
  r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4);
  if (r <= 0) { path.moveTo(x, y); path.lineTo(x + w, y); path.lineTo(x + w, y + h); path.lineTo(x, y + h); path.lineTo(x, y); return path; }
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y); path.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x + w, y + h - r); path.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  path.lineTo(x + r, y + h); path.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x, y + r); path.absarc(x + r, y + r, r, Math.PI, 1.5 * Math.PI, false);
  return path;
}
function extrude(shape, d, bevel = 0, curveSegments = 10) {
  const depth = Math.max(1e-4, d - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelOffset: -bevel, bevelSegments: 1,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}
function toAxis(g, axis) {
  // geometry built along Z; rotate so its axis is X or Y
  if (axis === "x") g.rotateY(Math.PI / 2);
  else if (axis === "y") g.rotateX(-Math.PI / 2);
  return g;
}
function cylinderZ(r, h, seg = 64, r2 = r) {
  const g = new THREE.CylinderGeometry(r2, r, h, seg, 1);
  g.rotateX(Math.PI / 2); // Y -> Z, top (r2) at +Z
  return g;
}

export const primitives = {
  box: (s) => toAxis(new THREE.BoxGeometry(s.w, s.h, s.d), s.axis),
  // rounded rectangle slab, optional chamfer on the rims
  roundedBox: (s) => toAxis(extrude(rrPath(s.w, s.h, s.r ?? 0.1, new THREE.Shape()), s.d, s.bevel ?? 0), s.axis),
  // rounded rectangle frame with a rounded rectangular opening
  roundedRing: (s) => {
    const shape = rrPath(s.w, s.h, s.r ?? 0.1, new THREE.Shape());
    shape.holes.push(rrPath(s.w - 2 * s.wall, s.h - 2 * s.wall, Math.max(0.01, (s.r ?? 0.1) - s.wall), new THREE.Path()));
    return toAxis(extrude(shape, s.d, s.bevel ?? 0), s.axis);
  },
  cylinder: (s) => toAxis(cylinderZ(s.r, s.h, s.segments ?? 72, s.r2 ?? s.r), s.axis),
  // hollow cylinder
  tube: (s) => {
    const shape = new THREE.Shape(); shape.absarc(0, 0, s.r, 0, Math.PI * 2, false);
    const hole = new THREE.Path(); hole.absarc(0, 0, s.ri, 0, Math.PI * 2, true); shape.holes.push(hole);
    return toAxis(extrude(shape, s.h, s.bevel ?? 0, (s.segments ?? 64) / 4), s.axis);
  },
  // knurled / toothed wheel: `teeth` ridges of `depth` around radius r
  knurl: (s) => {
    const n = s.teeth ?? 40, d = s.depth ?? 0.02, shape = new THREE.Shape(), p = (Math.PI * 2) / n;
    for (let i = 0; i < n; i++) {
      const a = i * p, pts = [[s.r, a], [s.r, a + 0.38 * p], [s.r - d, a + 0.55 * p], [s.r - d, a + 0.88 * p]];
      pts.forEach(([r, ang], k) => (i === 0 && k === 0 ? shape.moveTo : shape.lineTo).call(shape, r * Math.cos(ang), r * Math.sin(ang)));
    }
    shape.closePath();
    return toAxis(extrude(shape, s.h, 0, 1), s.axis);
  },
  // surface of revolution from a [radius, z] profile
  lathe: (s) => {
    const g = new THREE.LatheGeometry(s.profile.map(([r, z]) => new THREE.Vector2(r, z)), s.segments ?? 72);
    g.rotateX(Math.PI / 2); // lathe axis Y -> Z
    return toAxis(g, s.axis);
  },
  sphere: (s) => new THREE.SphereGeometry(s.r, s.segments ?? 48, (s.segments ?? 48) / 2),
};

// ---------- edge extraction ----------
// Returns feature edges (static) and smooth edges with both face normals (for silhouettes).
function extractEdges(geom, thresholdDeg) {
  const pos = geom.attributes.position, idx = geom.index;
  const q = 1e5, ids = new Map(), verts = [], remap = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const key = `${Math.round(x * q)},${Math.round(y * q)},${Math.round(z * q)}`;
    let id = ids.get(key);
    if (id === undefined) { id = verts.length / 3; ids.set(key, id); verts.push(x, y, z); }
    remap[i] = id;
  }
  const nv = verts.length / 3, tri = idx ? idx.count / 3 : pos.count / 3;
  const normals = new Float32Array(tri * 3), edges = new Map();
  const v = (i, k) => verts[i * 3 + k];
  for (let t = 0; t < tri; t++) {
    const a = remap[idx ? idx.getX(3 * t) : 3 * t], b = remap[idx ? idx.getX(3 * t + 1) : 3 * t + 1], c = remap[idx ? idx.getX(3 * t + 2) : 3 * t + 2];
    if (a === b || b === c || a === c) continue;
    const ux = v(b, 0) - v(a, 0), uy = v(b, 1) - v(a, 1), uz = v(b, 2) - v(a, 2);
    const wx = v(c, 0) - v(a, 0), wy = v(c, 1) - v(a, 1), wz = v(c, 2) - v(a, 2);
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-14) continue;
    normals[3 * t] = nx / l; normals[3 * t + 1] = ny / l; normals[3 * t + 2] = nz / l;
    for (const [p, r] of [[a, b], [b, c], [c, a]]) {
      const lo = Math.min(p, r), hi = Math.max(p, r), key = lo * nv + hi;
      const e = edges.get(key);
      if (e) e.push(t); else edges.set(key, [lo, hi, t]);
    }
  }
  const cosT = Math.cos(thresholdDeg * DEG), feature = [], smooth = [];
  for (const e of edges.values()) {
    const [a, b] = e, fs = e.slice(2);
    const seg = [v(a, 0), v(a, 1), v(a, 2), v(b, 0), v(b, 1), v(b, 2)];
    if (fs.length !== 2) { feature.push(...seg); continue; }
    const [f1, f2] = fs;
    const d = normals[3 * f1] * normals[3 * f2] + normals[3 * f1 + 1] * normals[3 * f2 + 1] + normals[3 * f1 + 2] * normals[3 * f2 + 2];
    if (d < cosT) feature.push(...seg);
    else if (d < 0.99999) smooth.push(...seg, normals[3 * f1], normals[3 * f1 + 1], normals[3 * f1 + 2], normals[3 * f2], normals[3 * f2 + 1], normals[3 * f2 + 2]);
  }
  return { feature, smooth };
}

// ---------- materials ----------
const REVEAL_GLSL = /* glsl */ `
  uniform float uProgress; uniform int uAxis; uniform float uPhase;
  float revealT(vec3 p) {
    vec2 q = uAxis == 0 ? p.yz : (uAxis == 1 ? p.zx : p.xy);
    return fract(atan(q.y, q.x) / 6.2831853 + 0.5 + uPhase);
  }
  float revealed(vec3 p, float soft) { return clamp((uProgress * (1.0 + soft) - revealT(p)) / soft, 0.0, 1.0); }
`;
function revealUniforms(axis, phase) {
  return { uProgress: { value: 0 }, uAxis: { value: { x: 0, y: 1, z: 2 }[axis] ?? 2 }, uPhase: { value: phase } };
}
function lineMaterial(color, uniforms, widthPx) {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, color: { value: new THREE.Color(color) }, linewidth: { value: widthPx * SUPERSAMPLE }, resolution: { value: new THREE.Vector2(W * SUPERSAMPLE, H * SUPERSAMPLE) } },
    transparent: true, depthWrite: false, depthTest: true,
    vertexShader: /* glsl */ `
      uniform float linewidth; uniform vec2 resolution;
      attribute vec3 instanceStart; attribute vec3 instanceEnd;
      varying vec2 vUv; varying vec3 vLocal;
      void main() {
        float aspect = resolution.x / resolution.y;
        vec4 start = modelViewMatrix * vec4(instanceStart, 1.0);
        vec4 end = modelViewMatrix * vec4(instanceEnd, 1.0);
        vLocal = position.y < 0.5 ? instanceStart : instanceEnd;
        vUv = uv;
        vec4 clipStart = projectionMatrix * start, clipEnd = projectionMatrix * end;
        vec2 dir = clipEnd.xy / clipEnd.w - clipStart.xy / clipStart.w;
        dir.x *= aspect; dir = length(dir) > 1e-9 ? normalize(dir) : vec2(1.0, 0.0);
        vec2 offset = vec2(dir.y, -dir.x);
        dir.x /= aspect; offset.x /= aspect;
        if (position.x < 0.0) offset *= -1.0;
        if (position.y < 0.0) offset += -dir; else if (position.y > 1.0) offset += dir;
        offset *= linewidth / resolution.y;
        vec4 clip = position.y < 0.5 ? clipStart : clipEnd;
        clip.xy += offset * clip.w;
        gl_Position = clip;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color; ${REVEAL_GLSL}
      varying vec2 vUv; varying vec3 vLocal;
      void main() {
        float r = abs(vUv.x);
        if (abs(vUv.y) > 1.0) { float b = vUv.y > 0.0 ? vUv.y - 1.0 : vUv.y + 1.0; r = length(vec2(vUv.x, b)); }
        float aa = max(fwidth(r), 1e-4) * 1.2;
        float a = (1.0 - smoothstep(1.0 - aa, 1.0, r)) * revealed(vLocal, 0.035);
        if (a < 0.004) discard;
        gl_FragColor = vec4(color, a);
      }`,
  });
}
function faceMaterial(color, uniforms, extra = "") {
  return new THREE.ShaderMaterial({
    uniforms: { ...uniforms, color: { value: new THREE.Color(color) } },
    polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 2, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      attribute float aOn; varying float vOn; varying vec3 vLocal;
      void main() { vOn = aOn; vLocal = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 color; ${REVEAL_GLSL}
      varying float vOn; varying vec3 vLocal;
      void main() { ${extra} if (revealed(vLocal, 0.035) < 0.5) discard; gl_FragColor = vec4(color, 1.0); }`,
  });
}

// ---------- part building ----------
function shapeMatrix(s) {
  const m = new THREE.Matrix4();
  const r = s.rot ?? [0, 0, 0];
  m.compose(new THREE.Vector3(...(s.pos ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0] * DEG, r[1] * DEG, r[2] * DEG)), new THREE.Vector3(...(s.scale ?? [1, 1, 1])));
  return m;
}
// Expand array helpers into concrete offsets: grid {n:[nx,ny,nz], step:[dx,dy,dz]}, ring {n, r, axis, start}, at [[x,y,z],...]
function copiesOf(s) {
  if (s.at) return s.at;
  if (s.grid) {
    const [nx, ny, nz = 1] = s.grid.n, [dx, dy, dz = 0] = s.grid.step, out = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++)
      out.push([(i - (nx - 1) / 2) * dx, (j - (ny - 1) / 2) * dy, (k - (nz - 1) / 2) * dz]);
    return out;
  }
  if (s.ring) {
    const { n, r, axis = "z", start = 0 } = s.ring, out = [];
    for (let i = 0; i < n; i++) {
      const a = start * DEG + (i / n) * Math.PI * 2, c = r * Math.cos(a), d = r * Math.sin(a);
      out.push(axis === "z" ? [c, d, 0] : axis === "x" ? [0, c, d] : [c, 0, d]);
    }
    return out;
  }
  return [[0, 0, 0]];
}

function buildPart(spec, opts) {
  const group = new THREE.Group();
  const uniforms = revealUniforms(spec.sweepAxis ?? opts.axis, spec.sweepPhase ?? 0.25);
  const lineColor = spec.accent ? opts.palette.accent : opts.palette.line;
  const lineMat = lineMaterial(lineColor, uniforms, spec.lineWidth ?? opts.lineWidth);
  const faceGeoms = [], feature = [], smooth = [];
  let dotMatrix = null;

  for (const s of spec.shapes) {
    const base = shapeMatrix(s);
    if (s.type === "lines") {
      const segs = s.segments.flat();
      const v = new THREE.Vector3();
      for (let i = 0; i < segs.length; i += 3) { v.set(segs[i], segs[i + 1], segs[i + 2]).applyMatrix4(base); feature.push(v.x, v.y, v.z); }
      continue;
    }
    if (s.type === "dotMatrix") { dotMatrix = buildDotMatrix(s, base, uniforms, opts, faceGeoms, feature, smooth); continue; }
    const proto = primitives[s.type](s);
    const geoms = copiesOf(s).map((o) => {
      const g = proto.clone();
      g.applyMatrix4(base.clone().multiply(new THREE.Matrix4().makeTranslation(o[0], o[1], o[2])));
      return g;
    });
    const merged = geoms.length > 1 ? mergeGeometries(geoms.map((g) => stripToPosition(g))) : stripToPosition(geoms[0]);
    const e = extractEdges(merged, s.threshold ?? opts.threshold);
    feature.push(...e.feature); smooth.push(...e.smooth);
    if (s.faces !== false && spec.faces !== false) faceGeoms.push(merged);
  }

  if (faceGeoms.length) {
    const g = mergeGeometries(faceGeoms);
    g.setAttribute("aOn", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(1), 1));
    const mesh = new THREE.Mesh(g, faceMaterial(spec.fill ?? opts.palette.paper, uniforms));
    mesh.renderOrder = 0; mesh.frustumCulled = false;
    group.add(mesh);
  }
  const staticGeo = new LineSegmentsGeometry().setPositions(feature);
  const staticLines = new THREE.Mesh(staticGeo, lineMat);
  staticLines.renderOrder = 1; staticLines.frustumCulled = false;
  group.add(staticLines);

  // silhouettes: preallocated dynamic buffer, refilled each frame
  const nSmooth = smooth.length / 12;
  let sil = null;
  if (nSmooth) {
    const arr = new Float32Array(nSmooth * 6), buf = new THREE.InstancedInterleavedBuffer(arr, 6, 1);
    buf.setUsage(THREE.DynamicDrawUsage);
    const g = new LineSegmentsGeometry();
    g.setAttribute("instanceStart", new THREE.InterleavedBufferAttribute(buf, 3, 0));
    g.setAttribute("instanceEnd", new THREE.InterleavedBufferAttribute(buf, 3, 3));
    g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, lineMat);
    mesh.renderOrder = 1; mesh.frustumCulled = false;
    group.add(mesh);
    sil = { data: new Float32Array(smooth), arr, buf, geo: g, n: nSmooth };
  }
  return { spec, group, uniforms, sil, dotMatrix, segments: feature.length / 6 };
}
function stripToPosition(g) {
  const out = new THREE.BufferGeometry();
  const ng = g.index ? g.toNonIndexed() : g;
  out.setAttribute("position", ng.attributes.position.clone());
  return out;
}

// Dot-matrix: raised square cells plus a fill layer whose lit cells are switched per frame.
function buildDotMatrix(s, base, uniforms, opts, faceGeoms, feature, smooth) {
  const { cols, rows, pitch, cell, height = 0.01 } = s;
  const cellGeo = new THREE.BoxGeometry(cell, cell, height);
  const boxes = [], fillPos = [], fillOn = [];
  const x0 = -((cols - 1) / 2) * pitch, y0 = ((rows - 1) / 2) * pitch, hc = cell / 2, zt = height / 2 + 0.0005;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = x0 + c * pitch, y = y0 - r * pitch;
    boxes.push(cellGeo.clone().translate(x, y, 0));
    fillPos.push(x - hc, y - hc, zt, x + hc, y - hc, zt, x + hc, y + hc, zt, x - hc, y - hc, zt, x + hc, y + hc, zt, x - hc, y + hc, zt);
    for (let k = 0; k < 6; k++) fillOn.push(0);
  }
  const merged = mergeGeometries(boxes.map(stripToPosition));
  merged.applyMatrix4(base);
  const e = extractEdges(merged, opts.threshold);
  feature.push(...e.feature); smooth.push(...e.smooth);
  faceGeoms.push(merged);
  const fg = new THREE.BufferGeometry();
  fg.setAttribute("position", new THREE.Float32BufferAttribute(fillPos, 3));
  fg.applyMatrix4(base);
  const on = new THREE.Float32BufferAttribute(new Float32Array(fillOn), 1);
  on.setUsage(THREE.DynamicDrawUsage);
  fg.setAttribute("aOn", on);
  const mesh = new THREE.Mesh(fg, faceMaterial(s.litColor ?? opts.palette.line, uniforms, "if (vOn < 0.5) discard;"));
  mesh.material.polygonOffsetFactor = 0.6; mesh.material.polygonOffsetUnits = 1;
  mesh.renderOrder = 0; mesh.frustumCulled = false;
  return { mesh, on, cols, rows, lit: s.lit };
}

// ---------- scene ----------
export function createScene(subject, { canvas, svg }) {
  const palette = { paper: "#DEDAD5", line: "#7A7570", accent: "#F26B1F", ...(subject.palette ?? {}) };
  const opts = { palette, threshold: subject.threshold ?? 30, lineWidth: subject.lineWidth ?? 1.6, axis: subject.axis ?? "z" };
  const T = { duration: 8000, drawEnd: 2.2, drawEach: 1.05, assembleStart: 2.2, assembleEnd: 4.8, assembleEach: 1.55, calloutsStart: 4.8, calloutEach: 1.1, calloutStagger: 0.45, ...(subject.timing ?? {}) };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.setPixelRatio(SUPERSAMPLE);
  renderer.setSize(W, H, false);
  renderer.setClearColor(new THREE.Color(palette.paper), 1);
  renderer.sortObjects = true;

  const scene = new THREE.Scene();
  const cam = subject.camera;
  const camera = new THREE.PerspectiveCamera(cam.fov ?? 16, W / H, 0.5, 200);

  const parts = subject.parts.map((p) => {
    const part = buildPart(p, opts);
    if (part.dotMatrix) part.group.add(part.dotMatrix.mesh);
    scene.add(part.group);
    return part;
  });
  const byId = Object.fromEntries(parts.map((p) => [p.spec.id, p]));

  // draw-on order: listed order; assembly order: innermost (smallest explode distance) first
  const nP = parts.length;
  parts.forEach((p, i) => {
    p.drawStart = p.spec.drawAt ?? (nP > 1 ? (i / (nP - 1)) * (T.drawEnd - T.drawEach) : 0);
  });
  const byDist = [...parts].sort((a, b) => len(a.spec.explode) - len(b.spec.explode));
  const groups = [...new Set(byDist.map((p) => len(p.spec.explode).toFixed(3)))];
  byDist.forEach((p) => {
    const gi = groups.indexOf(len(p.spec.explode).toFixed(3));
    p.assembleStart = T.assembleStart + (groups.length > 1 ? (gi / (groups.length - 1)) * (T.assembleEnd - T.assembleStart - T.assembleEach) : 0);
  });

  const tmpV = new THREE.Vector3(), tmpM = new THREE.Matrix4();
  // framing: bounding box of the part positions at an explode factor k (1 = exploded, 0 = assembled)
  const boxAt = (k) => {
    const b = new THREE.Box3();
    for (const p of parts) { const e = p.spec.explode ?? [0, 0, 0], at = p.spec.at ?? [0, 0, 0]; b.expandByPoint(new THREE.Vector3(at[0] + e[0] * k, at[1] + e[1] * k, at[2] + e[2] * k)); }
    return b;
  };
  const boxE = boxAt(1), boxA = boxAt(0);
  const sizeE = boxE.getSize(new THREE.Vector3()).length(), sizeA = boxA.getSize(new THREE.Vector3()).length();
  const offE = new THREE.Vector3(...cam.targetExploded).sub(boxE.getCenter(new THREE.Vector3()));
  const offA = new THREE.Vector3(...cam.targetAssembled).sub(boxA.getCenter(new THREE.Vector3()));

  function poseAt(t) {
    // parts
    let sumX = 0, sumY = 0, sumZ = 0;
    for (const p of parts) {
      const a = ease.settle(span(t, p.assembleStart, p.assembleStart + T.assembleEach));
      const e = p.spec.explode ?? [0, 0, 0], at = p.spec.at ?? [0, 0, 0];
      p.group.position.set(at[0] + e[0] * (1 - a), at[1] + e[1] * (1 - a), at[2] + e[2] * (1 - a));
      p.uniforms.uProgress.value = ease.draw(span(t, p.drawStart, p.drawStart + T.drawEach));
    }
    // camera: framing follows the live bounding box of the parts, so nothing in flight is cropped,
    // easing from the exploded framing to the assembled one; plus a slow orbit over the whole piece
    const box = new THREE.Box3();
    for (const p of parts) box.expandByPoint(p.group.position);
    const g = clamp01((box.getSize(tmpV).length() - sizeA) / (sizeE - sizeA || 1));
    const target = box.getCenter(new THREE.Vector3()).add(offA.clone().lerp(offE, g));
    const dist = cam.distAssembled + (cam.distExploded - cam.distAssembled) * g;
    const o = ease.inOutSine(t / (T.duration / 1000)) - 0.5;
    const az = (cam.azimuth + o * (cam.orbit ?? 6)) * DEG, el = (cam.elevation + o * (cam.orbitElevation ?? 1.5)) * DEG;
    camera.position.set(target.x + dist * Math.sin(az) * Math.cos(el), target.y + dist * Math.sin(el), target.z + dist * Math.cos(az) * Math.cos(el));
    camera.lookAt(target);
    // screen offset so the subject can sit off-centre
    const sh = cam.screenShift ?? [0, 0];
    camera.setViewOffset(W, H, -sh[0] * W, -sh[1] * H, W, H);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);
    // dot-matrix cells
    for (const p of parts) if (p.dotMatrix) {
      const dm = p.dotMatrix, arr = dm.on.array;
      arr.fill(0);
      for (const [c, r] of dm.lit(t)) if (c >= 0 && c < dm.cols && r >= 0 && r < dm.rows) arr.fill(1, (r * dm.cols + c) * 6, (r * dm.cols + c) * 6 + 6);
      dm.on.needsUpdate = true;
    }
  }

  function updateSilhouettes() {
    for (const p of parts) {
      const s = p.sil;
      if (!s) continue;
      tmpM.copy(p.group.matrixWorld).invert();
      tmpV.copy(camera.position).applyMatrix4(tmpM);
      const d = s.data, out = s.arr, cx = tmpV.x, cy = tmpV.y, cz = tmpV.z;
      let n = 0;
      for (let i = 0; i < d.length; i += 12) {
        const mx = (d[i] + d[i + 3]) * 0.5, my = (d[i + 1] + d[i + 4]) * 0.5, mz = (d[i + 2] + d[i + 5]) * 0.5;
        const vx = cx - mx, vy = cy - my, vz = cz - mz;
        const s1 = d[i + 6] * vx + d[i + 7] * vy + d[i + 8] * vz, s2 = d[i + 9] * vx + d[i + 10] * vy + d[i + 11] * vz;
        if ((s1 > 0) !== (s2 > 0)) { for (let k = 0; k < 6; k++) out[n * 6 + k] = d[i + k]; n++; }
      }
      s.geo.instanceCount = n;
      s.buf.needsUpdate = true;
    }
  }

  // ---------- callouts (SVG overlay) ----------
  const NS = "http://www.w3.org/2000/svg";
  const callouts = (subject.callouts ?? []).map((c, i) => {
    const g = document.createElementNS(NS, "g");
    const path = document.createElementNS(NS, "polyline");
    path.setAttribute("fill", "none"); path.setAttribute("stroke", palette.line); path.setAttribute("stroke-width", "1.6");
    path.setAttribute("stroke-linecap", "round"); path.setAttribute("stroke-linejoin", "round");
    const dot = document.createElementNS(NS, "circle");
    dot.setAttribute("r", "3.6"); dot.setAttribute("fill", palette.paper); dot.setAttribute("stroke", palette.line); dot.setAttribute("stroke-width", "1.6");
    const num = document.createElementNS(NS, "text");
    num.setAttribute("class", "num");
    const text = document.createElementNS(NS, "text");
    text.setAttribute("class", "label"); text.textContent = c.label;
    g.append(path, dot, num, text);
    svg.appendChild(g);
    return { ...c, g, path, dot, num, text, start: T.calloutsStart + i * T.calloutStagger };
  });
  function anchorScreen(c) {
    const p = byId[c.part];
    tmpV.set(...c.anchor).applyMatrix4(p.group.matrixWorld).project(camera);
    return [(tmpV.x + 1) * 0.5 * W, (1 - tmpV.y) * 0.5 * H];
  }
  // rows assigned once (at the assembled pose) so leaders never cross: sort by x + y of the anchor
  if (callouts.length) {
    poseAt(T.calloutsStart);
    const rowsY = subject.calloutRows.y;
    [...callouts].sort((a, b) => { const A = anchorScreen(a), B = anchorScreen(b); return A[0] + A[1] - (B[0] + B[1]); })
      .forEach((c, i) => { c.rowY = rowsY[i]; c.num.textContent = String(i + 1).padStart(2, "0"); c.start = T.calloutsStart + i * T.calloutStagger; });
  }
  function drawCallouts(t) {
    const lx = subject.calloutRows.x;
    for (const c of callouts) {
      const k = span(t, c.start, c.start + T.calloutEach);
      if (k <= 0) { c.g.setAttribute("opacity", "0"); continue; }
      c.g.setAttribute("opacity", "1");
      const [ax, ay] = anchorScreen(c);
      const dy = c.rowY - ay, ex = ax - Math.abs(dy), pts = [[ax, ay], [ex, c.rowY], [lx, c.rowY]];
      const L1 = Math.hypot(ex - ax, dy), L = L1 + Math.abs(ex - lx);
      const drawn = ease.draw(span(k, 0.08, 0.78)) * L;
      c.path.setAttribute("points", pts.map((q) => q.map((v) => v.toFixed(2)).join(",")).join(" "));
      c.path.setAttribute("stroke-dasharray", `${L.toFixed(2)} ${L.toFixed(2)}`);
      c.path.setAttribute("stroke-dashoffset", (L - drawn).toFixed(2));
      const ds = ease.outCubic(span(k, 0, 0.18));
      c.dot.setAttribute("cx", ax.toFixed(2)); c.dot.setAttribute("cy", ay.toFixed(2)); c.dot.setAttribute("r", (3.6 * ds).toFixed(2));
      const tk = ease.outCubic(span(k, 0.6, 1));
      const shift = (1 - tk) * 10;
      c.num.setAttribute("x", (lx + 2 + shift).toFixed(2)); c.num.setAttribute("y", (c.rowY - 14).toFixed(2)); c.num.setAttribute("opacity", tk.toFixed(3));
      c.text.setAttribute("x", (lx + 36 + shift).toFixed(2)); c.text.setAttribute("y", (c.rowY - 14).toFixed(2)); c.text.setAttribute("opacity", tk.toFixed(3));
    }
  }

  function seek(ms) {
    const t = Math.min(Math.max(ms, 0), T.duration) / 1000;
    poseAt(t);
    updateSilhouettes();
    renderer.render(scene, camera);
    drawCallouts(t);
  }
  const stats = { parts: parts.length, segments: parts.reduce((a, p) => a + p.segments, 0), silhouetteCandidates: parts.reduce((a, p) => a + (p.sil?.n ?? 0), 0) };
  return { duration: T.duration, seek, stats };
}
const len = (v) => (v ? Math.hypot(...v) : 0);

// Standard page bootstrap: capture mode (?capture=1) waits for seek; otherwise plays live in a loop.
export function mount(subject) {
  const canvas = document.getElementById("c"), svg = document.getElementById("o");
  const s = createScene(subject, { canvas, svg });
  window.scene = { duration: s.duration, ready: true, seek: (ms) => { s.seek(ms); }, stats: s.stats };
  if (!new URLSearchParams(location.search).has("capture")) {
    const t0 = performance.now();
    const loop = (now) => { s.seek((now - t0) % s.duration); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  } else s.seek(0);
}
