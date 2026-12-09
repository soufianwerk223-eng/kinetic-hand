// Teken een vervangende hand als de browser geen 3D ondersteunt.
// Tekent dezelfde hand zonder WebGL.
export function maakCanvasHand(host) {
  const view = document.createElement("canvas"),
    c = view.getContext("2d");
  if (!c) throw Error("Canvas 2D unavailable");
  host.append(view);
  view.setAttribute("aria-hidden", "true");
  let w = 0,
    h = 0,
    ratio = 1,
    side = 0.45,
    goal = 0.45;
  function fit() {
    w = host.clientWidth;
    h = host.clientHeight;
    ratio = Math.min(devicePixelRatio || 1, 2);
    view.width = Math.ceil(w * ratio);
    view.height = Math.ceil(h * ratio);
  }
  new ResizeObserver(fit).observe(host);
  fit();
  const rotX = ([x, y, z], a) => [
    x,
    y * Math.cos(a) - z * Math.sin(a),
    y * Math.sin(a) + z * Math.cos(a),
  ];
  const rotY = ([x, y, z], a) => [
    x * Math.cos(a) + z * Math.sin(a),
    y,
    -x * Math.sin(a) + z * Math.cos(a),
  ];
  const rotZ = ([x, y, z], a) => [
    x * Math.cos(a) - y * Math.sin(a),
    x * Math.sin(a) + y * Math.cos(a),
    z,
  ];
  const add = ([x, y, z], [u, v, r]) => [x + u, y + v, z + r];
  const sections = [
    [-0.86, 0.52, 0.97, [0.65, 0.53, 0.42], 0.42],
    [-0.65, 1.63, 0.13, [0.77, 0.57, 0.45], 0.36],
    [-0.205, 1.78, 0.035, [0.92, 0.64, 0.48], 0.38],
    [0.26, 1.77, -0.064, [0.83, 0.6, 0.44], 0.35],
    [0.69, 1.6, -0.205, [0.66, 0.47, 0.37], 0.31],
  ];
  const aluminum = [
    "#737f73",
    "#a8b5a3",
    "#e5e9d8",
    "#a7b49f",
    "#d4ddc8",
    "#8e9a8b",
  ];
  const graphite = [
    "#283a32",
    "#415147",
    "#5f6e5f",
    "#3a4b41",
    "#526153",
    "#35423a",
  ];
  const acid = [
    "#83934d",
    "#a9bb5a",
    "#dfef87",
    "#a1b453",
    "#c8db73",
    "#819449",
  ];
  return {
    draaiBeeld() {
      goal = goal === 0.45 ? -0.58 : goal === -0.58 ? 0.02 : 0.45;
    },
    update(p, mirror) {
      if (!w || !h) return;
      side += (goal - side) * 0.1;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      c.clearRect(0, 0, w, h);
      const size = Math.min(h / 8.05, w / 5.75),
        ox = w * 0.49,
        oy = h * 0.57;
      function pr(v) {
        const [x, y, z] = rotX(rotY(v, side), 0.25);
        const k = 11 / (11 - z);
        return [ox + x * size * k, oy - y * size * k, z];
      }
      const wrist = (v) =>
        rotZ(
          rotY(
            rotX([mirror ? -v[0] : v[0], v[1], v[2]], p.pitch * 0.57),
            -p.yaw,
          ),
          p.roll * 0.7,
        );
      const identity = (v) => v,
        surfaces = [];
      function shape(pts, fill, edge, offset = 0) {
        const poly = pts.map(pr),
          z = poly.reduce((s, p) => s + p[2], 0) / poly.length + offset;
        surfaces.push([z, poly, fill, edge]);
      }
      function body(profile, depth, palette, tf = identity, center = 0) {
        const face = (z) => profile.map(([x, y]) => tf([x, y, z]));
        const near = face(center + depth / 2),
          far = face(center - depth / 2);
        // Geef de achterkant en zijkanten een eigen tint.
        shape(far, palette[0], "#26342b");
        shape(near, palette[2], "#445547");
        for (let i = 0; i < profile.length; i++) {
          const j = (i + 1) % profile.length;
          shape(
            [near[i], far[i], far[j], near[j]],
            palette[[1, 3, 4, 5][i % 4]],
            "#35443a",
          );
        }
      }
      function circle(tf, x, y, z, r, fill, edge = "#546257", offset = 0.006) {
        const poly = Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return tf([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
        });
        shape(poly, fill, edge, offset);
      }
      const gridY = -2.06;
      c.strokeStyle = "#7fa38738";
      c.lineWidth = 1;
      for (let i = -6; i <= 6; i++) {
        for (const [a, b] of [
          [
            [i * 0.56, gridY, -3],
            [i * 0.56, gridY, 3],
          ],
          [
            [-3, gridY, i * 0.56],
            [3, gridY, i * 0.56],
          ],
        ]) {
          c.beginPath();
          c.moveTo(...pr(a).slice(0, 2));
          c.lineTo(...pr(b).slice(0, 2));
          c.stroke();
        }
      }
      body(
        [
          [-0.72, -1.92],
          [-0.6, -1.6],
          [-0.53, -0.42],
          [-0.37, -0.13],
          [0.37, -0.13],
          [0.53, -0.42],
          [0.6, -1.6],
          [0.72, -1.92],
        ],
        0.72,
        graphite,
      );
      body(
        [
          [-0.45, -1.8],
          [-0.48, -1.47],
          [-0.36, -0.65],
          [0.36, -0.65],
          [0.48, -1.47],
          [0.45, -1.8],
        ],
        0.09,
        aluminum,
        identity,
        0.43,
      );
      for (const x of [-0.3, 0.3])
        circle(identity, x, -1.58, 0.497, 0.073, "#495447");
      for (let j = 0; j < 4; j++)
        body(
          [
            [-0.11, -0.94 - j * 0.125],
            [-0.11, -0.98 - j * 0.125],
            [0.11, -0.98 - j * 0.125],
            [0.11, -0.94 - j * 0.125],
          ],
          0.011,
          graphite,
          identity,
          0.5,
        );
      body(
        [
          [-0.38, -0.24],
          [-0.4, -0.04],
          [-0.31, 0.27],
          [0.31, 0.27],
          [0.4, -0.04],
          [0.38, -0.24],
        ],
        0.55,
        graphite,
      );
      body(
        [
          [-0.36, -0.09],
          [-0.36, -0.012],
          [0.36, -0.012],
          [0.36, -0.09],
        ],
        0.03,
        acid,
        identity,
        0.32,
      );
      body(
        [
          [-0.86, 0.32],
          [-0.94, 1.21],
          [-0.7, 1.81],
          [0.65, 1.86],
          [0.94, 1.47],
          [0.86, 0.54],
          [0.45, 0.12],
          [-0.44, 0.12],
        ],
        0.63,
        graphite,
        wrist,
      );
      body(
        [
          [-0.71, 0.42],
          [-0.78, 1.15],
          [-0.6, 1.68],
          [0.54, 1.71],
          [0.78, 1.43],
          [0.69, 0.63],
          [0.34, 0.32],
          [-0.32, 0.32],
        ],
        0.14,
        aluminum,
        wrist,
        0.37,
      );
      body(
        [
          [-0.4, 0.69],
          [-0.45, 1.25],
          [-0.22, 1.45],
          [0.36, 1.45],
          [0.49, 1.24],
          [0.39, 0.8],
          [0.22, 0.69],
        ],
        0.04,
        graphite,
        wrist,
        0.49,
      );
      body(
        [
          [-0.19, 0.88],
          [-0.22, 1.2],
          [-0.11, 1.34],
          [0.2, 1.34],
          [0.33, 1.21],
          [0.23, 0.9],
        ],
        0.026,
        aluminum,
        wrist,
        0.55,
      );
      body(
        [
          [-0.11, 0.98],
          [-0.12, 1.14],
          [0.1, 1.31],
          [0.22, 1.24],
          [0.04, 1.1],
          [0.04, 0.98],
        ],
        0.014,
        acid,
        wrist,
        0.576,
      );
      for (const [x, y] of [
        [-0.61, 0.63],
        [0.61, 0.71],
        [-0.55, 1.42],
        [0.55, 1.46],
      ])
        circle(wrist, x, y, 0.458, 0.066, "#526252");
      for (let j = 0; j < 4; j++)
        circle(wrist, -0.19 + j * 0.13, 0.5, 0.453, 0.028, "#d7ec75");
      for (const [i, [x, y, spread, lengths, width]] of sections.entries()) {
        const vinger = (v) => wrist(add(rotZ(v, spread), [x, y, 0]));
        let tf = vinger;
        for (const [j, l] of lengths.entries()) {
          const prev = tf,
            bend = p.fingers[i][j],
            u = width * (1 - j * 0.1),
            a = u / 2;
          tf = (v) =>
            prev(
              i === 0 && j === 0
                ? rotZ(rotX(v, bend * 0.35), -bend * 1.14)
                : rotX(v, bend),
            );
          const cur = tf;
          body(
            [
              [-a, -0.06],
              [-a, 0.124],
              [a, 0.124],
              [a, -0.06],
            ],
            a * 1.75,
            graphite,
            cur,
          );
          circle(cur, 0, 0.03, a * 0.94, a * 0.65, "#536555");
          circle(cur, 0, 0.03, a * 0.98, a * 0.28, "#b9cc70");
          body(
            [
              [-a * 0.66, 0.105],
              [-a, 0.24],
              [-a * 0.81, l - 0.07],
              [-a * 0.59, l - 0.024],
              [a * 0.59, l - 0.024],
              [a * 0.81, l - 0.07],
              [a, 0.24],
              [a * 0.66, 0.105],
            ],
            u * 0.58,
            j === 2 ? acid : aluminum,
            cur,
            0.035,
          );
          if (l > 0.42)
            circle(cur, 0, l - 0.099, u * 0.325, u * 0.095, "#3c4b3b");
          tf = (v) => cur(add(v, [0, l, 0]));
        }
      }
      surfaces.sort((a, b) => a[0] - b[0]);
      for (const [, poly, fill, edge] of surfaces) {
        c.beginPath();
        c.moveTo(...poly[0].slice(0, 2));
        for (const q of poly.slice(1)) c.lineTo(...q.slice(0, 2));
        c.closePath();
        c.fillStyle = fill;
        c.fill();
        if (edge) {
          c.strokeStyle = edge;
          c.lineWidth = 0.85;
          c.stroke();
        }
      }
    },
  };
}
