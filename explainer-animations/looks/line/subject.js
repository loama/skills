// Subject: the Duo device, exploded along its depth axis (Z, front is +Z).
// Units: the body is 2.3 wide, 1.0 tall, 0.72 deep.
// Each part: assembled position `at`, offset `explode` (exploded = at + explode), and shapes in part-local coords.

const W = 2.3, H = 1.0, R = 0.27;

// "^ ^" eyes on a 32 x 13 grid, blinking once near the end (t in seconds)
const EYE = [[1, 0], [2, 0], [3, 0], [0, 1], [4, 1], [0, 2], [4, 2]];
const SHUT = [[0, 2], [1, 2], [2, 2], [3, 2], [4, 2]];
const eyes = (t) => {
  const shape = t > 7.22 && t < 7.4 ? SHUT : EYE;
  return [9, 18].flatMap((c0) => shape.map(([c, r]) => [c0 + c, 4 + r]));
};

// one knob, built outward from the shell side along +X (sign = -1 mirrors it to the left side)
const knob = (sign) => {
  const x = (v) => v * sign;
  return [
    { type: "cylinder", axis: "x", r: 0.06, h: 0.12, pos: [x(-0.04), 0, 0] }, // axle into the shell
    { type: "cylinder", axis: "x", r: 0.135, h: 0.025, pos: [x(0.0125), 0, 0] }, // collar
    { type: "knurl", axis: "x", r: 0.19, h: 0.11, teeth: 44, depth: 0.016, pos: [x(0.08), 0, 0] },
    { type: "cylinder", axis: "x", r: 0.168, r2: 0.15, h: 0.022, pos: [x(0.146), 0, 0], rot: sign < 0 ? [0, 180, 0] : [0, 0, 0] }, // chamfered cap
    { type: "cylinder", axis: "x", r: 0.1, h: 0.006, pos: [x(0.159), 0, 0] }, // cap dimple ring
  ];
};

// a screw pointing +Z (head at the back)
const screw = (pos) => [
  { type: "cylinder", r: 0.05, r2: 0.05, h: 0.025, pos: [pos[0], pos[1], pos[2]] },
  { type: "box", w: 0.07, h: 0.012, d: 0.006, pos: [pos[0], pos[1], pos[2] - 0.0135] },
  { type: "box", w: 0.012, h: 0.07, d: 0.006, pos: [pos[0], pos[1], pos[2] - 0.0135] },
  { type: "cylinder", r: 0.018, h: 0.16, pos: [pos[0], pos[1], pos[2] + 0.09] },
  { type: "cylinder", r: 0.025, r2: 0.025, h: 0.007, pos: [pos[0], pos[1], pos[2] + 0.05], grid: { n: [1, 1, 6], step: [0, 0, 0.022] } },
];
const corners = (x, y) => [[-x, -y], [x, -y], [x, y], [-x, y]];

export default {
  axis: "z",
  threshold: 30,
  lineWidth: 1.6,
  camera: {
    fov: 15, azimuth: -40, elevation: 23, orbit: 7, orbitElevation: 2,
    targetExploded: [0, 0.05, 1.15], distExploded: 19,
    targetAssembled: [0, 0, 0], distAssembled: 12.8,
    screenShift: [0.045, -0.035],
  },
  parts: [
    {
      id: "screws", at: [0, 0, 0], explode: [0, 0, -2.3],
      shapes: corners(0.98, 0.34).flatMap(([x, y]) => screw([x, y, -0.39])).map((sh) => ({ ...sh, scale: [1.35, 1.35, 1.35], pos: sh.pos.map((v, i) => (i < 2 ? v : -0.39 + (v + 0.39) * 1.35)) })),
    },
    {
      id: "shell", at: [0, 0, 0], explode: [0, 0, -1.15],
      shapes: [
        { type: "roundedRing", w: W, h: H, r: R, wall: 0.06, d: 0.66, bevel: 0.022, pos: [0, 0, 0.03] },
        { type: "roundedBox", w: W, h: H, r: R, d: 0.06, bevel: 0.022, pos: [0, 0, -0.33] },
        // inside floor: speaker grille, battery bay rails, screw bosses
        { type: "cylinder", r: 0.016, h: 0.01, pos: [0.55, 0, -0.295], ring: { n: 12, r: 0.13 } },
        { type: "cylinder", r: 0.016, h: 0.01, pos: [0.55, 0, -0.295], ring: { n: 6, r: 0.065, start: 30 } },
        { type: "box", w: 1.05, h: 0.02, d: 0.04, pos: [-0.4, 0, -0.28], grid: { n: [1, 2], step: [0, 0.58] } },
        { type: "tube", r: 0.05, ri: 0.022, h: 0.1, pos: [0, 0, -0.25], at: corners(0.98, 0.34).map(([x, y]) => [x, y, 0]) },
        // top speaker grille slots and two mic holes
        { type: "roundedBox", axis: "y", w: 0.026, h: 0.18, r: 0.012, d: 0.008, pos: [0.55, H / 2 + 0.002, -0.02], grid: { n: [11, 1], step: [0.05, 0] } },
        { type: "tube", axis: "y", r: 0.016, ri: 0.008, h: 0.008, pos: [-0.7, H / 2 + 0.002, -0.02], grid: { n: [2, 1], step: [0.09, 0] } },
        // knob collars on the side walls
        { type: "tube", axis: "x", r: 0.09, ri: 0.06, h: 0.01, pos: [W / 2 + 0.005, 0, 0] },
        { type: "tube", axis: "x", r: 0.09, ri: 0.06, h: 0.01, pos: [-W / 2 - 0.005, 0, 0] },
      ],
    },
    { id: "knobL", at: [-W / 2, 0, 0], explode: [-1.25, 0, -1.15], accent: true, sweepAxis: "x", shapes: knob(-1) },
    { id: "knobR", at: [W / 2, 0, 0], explode: [1.25, 0, -1.15], accent: true, sweepAxis: "x", shapes: knob(1) },
    {
      id: "speaker", at: [0.55, 0, -0.17], explode: [0, 0, 0.75],
      shapes: [
        { type: "tube", r: 0.2, ri: 0.175, h: 0.05, pos: [0, 0, 0.02] },
        { type: "lathe", profile: [[0.175, 0.04], [0.16, 0.05], [0.145, 0.04], [0.09, 0.0], [0.055, -0.01], [0.055, 0.015], [0.0, 0.02]], segments: 72 },
        { type: "cylinder", r: 0.11, h: 0.07, pos: [0, 0, -0.04] },
        { type: "cylinder", r: 0.08, h: 0.02, pos: [0, 0, -0.085] },
      ],
    },
    {
      id: "battery", at: [-0.4, 0, -0.17], explode: [0, 0, 0.75],
      shapes: [
        { type: "roundedBox", w: 1.0, h: 0.5, r: 0.07, d: 0.13, bevel: 0.015 },
        { type: "box", w: 0.66, h: 0.3, d: 0.004, pos: [-0.08, 0, 0.067] },
        { type: "box", w: 0.1, h: 0.06, d: 0.004, pos: [0.36, 0.12, 0.067] },
        { type: "box", w: 0.06, h: 0.03, d: 0.04, pos: [0.52, -0.12, 0.02], grid: { n: [1, 2], step: [0, 0.07] } },
      ],
    },
    {
      id: "pcb", at: [0, 0, 0.06], explode: [0, 0, 1.65],
      shapes: [
        { type: "box", w: 2.0, h: 0.8, d: 0.03 },
        { type: "tube", r: 0.05, ri: 0.024, h: 0.034, at: corners(0.98, 0.34).map(([x, y]) => [x, y, 0]) },
        // SoC with pins on four sides
        { type: "box", w: 0.32, h: 0.32, d: 0.045, pos: [-0.15, 0.04, 0.037] },
        { type: "box", w: 0.22, h: 0.22, d: 0.01, pos: [-0.15, 0.04, 0.065] },
        { type: "box", w: 0.012, h: 0.03, d: 0.008, pos: [-0.15, 0.22, 0.019], grid: { n: [11, 1], step: [0.026, 0] } },
        { type: "box", w: 0.012, h: 0.03, d: 0.008, pos: [-0.15, -0.14, 0.019], grid: { n: [11, 1], step: [0.026, 0] } },
        { type: "box", w: 0.03, h: 0.012, d: 0.008, pos: [-0.33, 0.04, 0.019], grid: { n: [1, 11], step: [0, 0.026] } },
        { type: "box", w: 0.03, h: 0.012, d: 0.008, pos: [0.03, 0.04, 0.019], grid: { n: [1, 11], step: [0, 0.026] } },
        // memory, radio, passives
        { type: "box", w: 0.3, h: 0.15, d: 0.03, pos: [0.25, 0.14, 0.03] },
        { type: "box", w: 0.16, h: 0.16, d: 0.025, pos: [0.25, -0.12, 0.027] },
        { type: "box", w: 0.04, h: 0.02, d: 0.015, pos: [0.52, 0.0, 0.022], grid: { n: [4, 6], step: [0.055, 0.04] } },
        { type: "cylinder", r: 0.045, h: 0.09, pos: [-0.62, 0.18, 0.06], grid: { n: [2, 1], step: [0.12, 0] } },
        { type: "cylinder", r: 0.03, h: 0.06, pos: [-0.62, -0.1, 0.045], grid: { n: [3, 1], step: [0.08, 0] } },
        // connector with contacts, and the flex cable to the display
        { type: "box", w: 0.36, h: 0.08, d: 0.05, pos: [-0.62, -0.26, 0.04] },
        { type: "box", w: 0.012, h: 0.03, d: 0.004, pos: [-0.62, -0.26, 0.067], grid: { n: [10, 1], step: [0.03, 0] } },
        { type: "box", w: 0.4, h: 0.006, d: 0.006, pos: [0.7, 0.3, 0.018], grid: { n: [1, 3], step: [0, 0.03] } },
      ],
    },
    {
      id: "frame", at: [0, 0, 0.19], explode: [0, 0, 2.45],
      shapes: [
        { type: "roundedRing", w: 2.18, h: 0.88, r: 0.21, wall: 0.07, d: 0.06, bevel: 0.01 },
        { type: "box", w: 2.04, h: 0.04, d: 0.03, pos: [0, 0, -0.015], grid: { n: [1, 2], step: [0, 0.5] } },
        { type: "tube", r: 0.05, ri: 0.022, h: 0.08, pos: [0, 0, -0.04], at: corners(0.98, 0.34).map(([x, y]) => [x, y, 0]) },
      ],
    },
    {
      id: "panel", at: [0, 0, 0.27], explode: [0, 0, 3.2],
      shapes: [
        { type: "roundedBox", w: 2.08, h: 0.82, r: 0.13, d: 0.05, bevel: 0.008 },
        { type: "dotMatrix", cols: 32, rows: 13, pitch: 0.058, cell: 0.037, height: 0.012, pos: [0, 0, 0.031], lit: eyes },
        { type: "box", w: 0.5, h: 0.08, d: 0.008, pos: [0.7, -0.42, -0.02] },
      ],
    },
    {
      id: "glass", at: [0, 0, 0.335], explode: [0, 0, 3.95], faces: false,
      shapes: [
        { type: "roundedBox", w: 2.16, h: 0.88, r: 0.17, d: 0.022 },
        { type: "lines", pos: [0, 0, 0.012], segments: [[0.72, 0.38, 0, 0.9, 0.16, 0], [0.8, 0.39, 0, 0.96, 0.2, 0]] },
      ],
    },
  ],
  callouts: [
    { part: "panel", anchor: [-0.72, -0.26, 0.043], label: "Dot-matrix display" },
    { part: "knobL", anchor: [-0.16, -0.1, 0.06], label: "Orange knobs" },
    { part: "shell", anchor: [-1.15, 0.3, -0.18], label: "Titanium shell" },
  ],
  calloutRows: { x: 150, y: [742, 822, 902] },
};
