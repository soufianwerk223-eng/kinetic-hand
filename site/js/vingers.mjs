export const vingerNamen = [
  "Duim",
  "Wijsvinger",
  "Middelvinger",
  "Ringvinger",
  "Pink",
];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rad = Math.PI / 180;
const v = (a, b) => [b.x - a.x, b.y - a.y, b.z - a.z];
const dot = (a, b) => a.reduce((r, p, i) => r + p * b[i], 0);
const norm = (v) => Math.hypot(...v);
const angle = (a, b) => {
  const d = norm(a) * norm(b);
  return d > 1e-10 ? Math.acos(clamp(dot(a, b) / d, -1, 1)) : 0;
};
export const chains = [
  [1, 2, 3, 4],
  [5, 6, 7, 8],
  [9, 10, 11, 12],
  [13, 14, 15, 16],
  [17, 18, 19, 20],
];
export const verbindingen = [
  [0, 1],
  [0, 5],
  [0, 9],
  [0, 13],
  [0, 17],
  [5, 9],
  [9, 13],
  [13, 17],
  ...chains.flatMap((f) => f.slice(1).map((b, i) => [f[i], b])),
];
const valid = (a) =>
  a?.length === 21 &&
  a.every(
    (p) =>
      Number.isFinite(p?.x) && Number.isFinite(p.y) && Number.isFinite(p.z),
  );
const weighted = (l, ratio) =>
  l.map((p) => ({ x: p.x * ratio, y: p.y, z: p.z * ratio }));
const fn = (land, a, b, c) => angle(v(land[a], land[b]), v(land[b], land[c]));
export function leesHand(screen, world, aspect = 1) {
  if (!valid(screen)) return null;
  const l = valid(world) ? world : weighted(screen, aspect);
  if (norm(v(l[0], l[9])) < 1e-5) return null;
  const across = v(l[17], l[5]);
  const up = v(l[0], l[9]);
  const thumb = chains[0],
    thumbBase = angle(v(l[thumb[0]], l[thumb[1]]), v(l[0], l[5]));
  const thumbOpposition = clamp((1.45 - thumbBase) / 1.2);
  const fingers = [
    [
      thumbOpposition * 0.95,
      clamp(fn(l, 1, 2, 3) - 0.07, 0, 1.05),
      clamp(fn(l, 2, 3, 4) - 0.09, 0, 1.16),
    ],
    ...chains
      .slice(1)
      .map(([m, p, d, t]) => [
        clamp(angle(up, v(l[m], l[p])) - 0.18, 0, 1.48),
        clamp(fn(l, m, p, d) - 0.07, 0, 1.67),
        clamp(fn(l, p, d, t) - 0.06, 0, 1.35),
      ]),
  ];
  const direction = v(weighted(screen, aspect)[0], weighted(screen, aspect)[9]);
  const roll = clamp(Math.atan2(-direction[0], -direction[1]), -0.95, 0.95);
  const pitch = clamp((up[2] / Math.max(norm(up), 1e-5)) * 1.24, -0.65, 0.65);
  const yaw = clamp(
    (across[2] / Math.max(norm(across), 1e-5)) * 0.82,
    -0.62,
    0.62,
  );
  return { fingers, roll, pitch, yaw };
}
export function vingerBuiging(f, i) {
  const sums = i === 0 ? 2.45 : 3.85;
  return clamp(f.reduce((a, b) => a + b, 0) / sums);
}
export function maakHouding(values, roll = 0) {
  return {
    fingers: values.map((n, i) =>
      i === 0 ? [n * 0.95, n * 0.72, n * 0.78] : [n * 1.27, n * 1.49, n * 1.09],
    ),
    roll,
    pitch: 0,
    yaw: 0,
  };
}
export const houdingen = {
  open: [0.06, 0.02, 0.02, 0.035, 0.063],
  fist: [0.81, 0.92, 0.95, 0.97, 0.94],
  pinch: [0.91, 0.56, 0.11, 0.14, 0.21],
  wave: [0.14, 0.02, 0.03, 0.05, 0.06],
};
