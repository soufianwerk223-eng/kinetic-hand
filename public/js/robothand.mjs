import * as T from "../vendor/three.module.js";

// Teken het 3D-model. De camera en de metingen staan in andere bestanden.
export function maakRobothand(host) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(36, 1, 0.1, 65);
  const r = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  r.outputColorSpace = T.SRGBColorSpace;
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.2;
  host.append(r.domElement);
  r.domElement.setAttribute("aria-hidden", "true");
  const amb = new T.HemisphereLight(0xe4f4e3, 0x24352a, 2.1);
  scene.add(amb);
  function light(color, intensity, x, y, z) {
    const l = new T.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  }
  light(0xfff0d7, 3.8, 4, 6, 6);
  light(0xc3eb9e, 2.1, -4, 2, -3);
  light(0xacc5ff, 1.2, -4, -1, 3);
  const ceramic = new T.MeshStandardMaterial({
    color: 0xe6e5d0,
    roughness: 0.43,
    metalness: 0.3,
  });
  const dark = new T.MeshStandardMaterial({
    color: 0x29332c,
    roughness: 0.52,
    metalness: 0.6,
  });
  const steel = new T.MeshStandardMaterial({
    color: 0x96a296,
    roughness: 0.45,
    metalness: 0.72,
  });
  const lime = new T.MeshStandardMaterial({
    color: 0xd9ec73,
    roughness: 0.37,
    metalness: 0.26,
  });
  const black = new T.MeshStandardMaterial({
    color: 0x131a16,
    roughness: 0.75,
  });
  const glow = new T.MeshStandardMaterial({
    color: 0xbed76c,
    emissive: 0xaccf47,
    emissiveIntensity: 0.75,
    roughness: 0.28,
  });
  const rig = new T.Group();
  scene.add(rig);
  const palm = new T.Group();
  rig.add(palm);
  function mesh(parent, g, m, x = 0, y = 0, z = 0) {
    const a = new T.Mesh(g, m);
    a.position.set(x, y, z);
    parent.add(a);
    return a;
  }
  function cyl(parent, top, bottom, h, m, x, y, z, rot = 0, n = 22) {
    const a = mesh(
      parent,
      new T.CylinderGeometry(top, bottom, h, n),
      m,
      x,
      y,
      z,
    );
    a.rotation.z = rot;
    return a;
  }
  function shell(points, depth, bevel) {
    const s = new T.Shape();
    points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
    s.closePath();
    const g = new T.ExtrudeGeometry(s, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      steps: 1,
    });
    g.translate(0, 0, -depth / 2);
    return g;
  }
  function body(p, pts, d, b, m, x = 0, y = 0, z = 0) {
    return mesh(p, shell(pts, d, b), m, x, y, z);
  }
  function screw(p, x, y, z, rr = 0.08) {
    const a = cyl(p, rr, rr, 0.037, steel, x, y, z, 0, 12);
    a.rotation.x = Math.PI / 2;
    mesh(
      p,
      new T.BoxGeometry(rr * 1.05, 0.017, 0.007),
      black,
      x,
      y,
      z + 0.024,
    ).rotation.z = 0.62;
  }
  const main = [
    [-0.86, 0.34],
    [-0.97, 1.24],
    [-0.72, 1.83],
    [0.67, 1.87],
    [0.99, 1.49],
    [0.89, 0.57],
    [0.47, 0.12],
    [-0.48, 0.13],
  ];
  body(palm, main, 0.52, 0.11, dark);
  body(
    palm,
    [
      [-0.72, 0.44],
      [-0.8, 1.18],
      [-0.6, 1.68],
      [0.54, 1.73],
      [0.78, 1.42],
      [0.73, 0.63],
      [0.37, 0.32],
      [-0.32, 0.32],
    ],
    0.14,
    0.07,
    ceramic,
    0,
    0,
    0.32,
  );
  body(
    palm,
    [
      [-0.42, 0.69],
      [-0.46, 1.26],
      [-0.28, 1.45],
      [0.38, 1.48],
      [0.52, 1.26],
      [0.43, 0.88],
      [0.25, 0.68],
    ],
    0.036,
    0.025,
    dark,
    0,
    0,
    0.44,
  );
  body(
    palm,
    [
      [-0.19, 0.88],
      [-0.22, 1.23],
      [-0.11, 1.33],
      [0.21, 1.35],
      [0.32, 1.24],
      [0.24, 0.91],
    ],
    0.026,
    0.018,
    steel,
    0,
    0,
    0.486,
  );
  body(
    palm,
    [
      [-0.07, 1.0],
      [-0.1, 1.16],
      [0.09, 1.31],
      [0.22, 1.25],
      [0.04, 1.09],
      [0.05, 1.0],
    ],
    0.016,
    0.01,
    lime,
    0,
    0,
    0.525,
  );
  for (const [x, y] of [
    [-0.63, 0.61],
    [0.64, 0.72],
    [-0.56, 1.45],
    [0.55, 1.48],
  ])
    screw(palm, x, y, 0.438, 0.068);
  for (let i = 0; i < 4; i++) {
    const a = mesh(
      palm,
      new T.BoxGeometry(0.115, 0.029, 0.031),
      glow,
      -0.22 + i * 0.147,
      0.48,
      0.434,
    );
    a.rotation.z = 0.09;
  }
  cyl(rig, 0.48, 0.57, 0.65, dark, 0, -0.16, 0, 0, 28);
  cyl(rig, 0.52, 0.6, 0.21, steel, 0, -0.35, 0, 0, 28);
  cyl(rig, 0.63, 0.74, 1.35, dark, 0, -1.19, 0, 0, 28);
  cyl(rig, 0.52, 0.51, 0.084, lime, 0, -0.48, 0, 0, 28);
  cyl(rig, 0.74, 0.72, 0.1, steel, 0, -1.87, 0, 0, 28);
  body(
    rig,
    [
      [-0.46, -1.81],
      [-0.55, -1.48],
      [-0.43, -0.65],
      [0.42, -0.65],
      [0.54, -1.47],
      [0.46, -1.81],
    ],
    0.15,
    0.095,
    ceramic,
    0,
    0,
    0.48,
  );
  for (let i = 0; i < 4; i++)
    mesh(
      rig,
      new T.BoxGeometry(0.18, 0.034, 0.035),
      dark,
      0,
      -1.12 - i * 0.105,
      0.652,
    );
  for (const xx of [-0.32, 0.32]) screw(rig, xx, -1.61, 0.64, 0.079);

  function joint(p, w) {
    const hinge = cyl(
      p,
      w * 0.41,
      w * 0.41,
      w * 1.09,
      steel,
      0,
      0,
      0,
      Math.PI / 2,
      24,
    );
    const cap = cyl(
      p,
      w * 0.259,
      w * 0.259,
      0.067,
      dark,
      w * 0.57,
      0,
      0,
      Math.PI / 2,
      22,
    );
    const ring = cyl(
      p,
      w * 0.17,
      w * 0.17,
      0.018,
      lime,
      w * 0.611,
      0,
      0,
      Math.PI / 2,
      20,
    );
    const hub = cyl(
      p,
      w * 0.18,
      w * 0.18,
      0.057,
      black,
      -w * 0.58,
      0,
      0,
      Math.PI / 2,
      18,
    );
    return [hinge, cap, ring, hub];
  }
  function segment(parent, length, width, last) {
    joint(parent, width);
    const deep = width * 0.81;
    const points = [
      [-width * 0.39, 0.075],
      [-width * 0.49, length * 0.32],
      [-width * 0.44, length * 0.74],
      [-width * 0.31, length - 0.042],
      [width * 0.31, length - 0.042],
      [width * 0.44, length * 0.74],
      [width * 0.49, length * 0.32],
      [width * 0.39, 0.075],
    ];
    body(parent, points, deep * 0.78, 0.035, dark);
    const face = [
      [width * -0.31, 0.14],
      [width * -0.35, length * 0.59],
      [width * -0.26, length - 0.093],
      [width * 0.26, length - 0.093],
      [width * 0.35, length * 0.59],
      [width * 0.31, 0.14],
    ];
    if (length > 0.29)
      body(
        parent,
        face,
        0.049,
        0.024,
        last ? lime : ceramic,
        0,
        0,
        deep * 0.43,
      );
    for (const side of [-1, 1])
      mesh(
        parent,
        new T.BoxGeometry(0.032, length * 0.52, 0.032),
        steel,
        side * width * 0.38,
        length * 0.47,
        0.055,
      );
    if (last)
      mesh(
        parent,
        new T.SphereGeometry(width * 0.28, 12, 8),
        black,
        0,
        length - 0.048,
        -0.018,
      ).scale.set(1, 1.25, 1);
  }
  const defs = [
    [-0.86, 0.61, 0.022, 0.94, [0.68, 0.54, 0.42], 0.42],
    [-0.63, 1.67, 0.008, 0.125, [0.79, 0.58, 0.46], 0.37],
    [-0.183, 1.82, 0.017, 0.032, [0.93, 0.64, 0.49], 0.385],
    [0.279, 1.82, 0.006, -0.07, [0.84, 0.61, 0.45], 0.36],
    [0.705, 1.65, -0.026, -0.2, [0.66, 0.47, 0.39], 0.321],
  ];
  const pivots = defs.map(([x, y, z, spread, lengths, width], j) => {
    const base = new T.Group();
    base.position.set(x, y, z);
    base.rotation.z = spread;
    palm.add(base);
    let p = base;
    return lengths.map((len, i) => {
      const bend = new T.Group();
      p.add(bend);
      segment(bend, len, width * (1 - i * 0.11), i === 2);
      p = new T.Group();
      p.position.y = len;
      bend.add(p);
      if (j === 0 && i === 0) p.rotation.z = -0.12;
      return bend;
    });
  });
  const baseGrid = new T.GridHelper(25, 36, 0x5c755f, 0x394a3b);
  baseGrid.position.y = -2.08;
  baseGrid.material.transparent = true;
  baseGrid.material.opacity = 0.27;
  scene.add(baseGrid);
  const ground = new T.Mesh(
    new T.RingGeometry(1.43, 1.455, 96),
    new T.MeshBasicMaterial({
      color: 0xc2db84,
      transparent: true,
      opacity: 0.22,
      side: T.DoubleSide,
    }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -2.071;
  scene.add(ground);
  let desired = 0.52,
    current = 0.52,
    mirror = 1;
  let active = true;
  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.fov = 36;
    camera.updateProjectionMatrix();
    r.setSize(width, height, false);
  };
  const obs = new ResizeObserver(resize);
  obs.observe(host);
  resize();
  r.domElement.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    active = false;
    document.getElementById("render-error").hidden = false;
  });
  r.domElement.addEventListener("webglcontextrestored", () => {
    active = true;
    document.getElementById("render-error").hidden = true;
  });
  return {
    draaiBeeld() {
      desired = desired === 0.52 ? -0.58 : desired === -0.58 ? 0.02 : 0.52;
    },
    update(p, gespiegeld) {
      if (!active) return;
      current += (desired - current) * 0.09;
      const radius =
        camera.aspect < 0.82 ? 10.9 * Math.max(1, 0.72 / camera.aspect) : 10.7;
      camera.position.set(
        Math.sin(current) * radius,
        3.45,
        Math.cos(current) * radius,
      );
      camera.lookAt(0, 0.82, 0);
      mirror = gespiegeld ? -1 : 1;
      palm.scale.x = mirror;
      palm.rotation.set(p.pitch * 0.79, -p.yaw * mirror, p.roll * 0.72);
      pivots.forEach((f, i) =>
        f.forEach((j, k) => {
          j.rotation.x = p.fingers[i][k] * (i === 0 && k === 0 ? 0.34 : 1);
          if (i === 0 && k === 0) j.rotation.z = -p.fingers[i][k] * 1.17;
        }),
      );
      r.render(scene, camera);
    },
  };
}
