import * as T from 'three';
import { Assembly, type Point } from './assembly';

export function structure(a: Assembly) {
  // Floor datum is y=0. Wall modules and detached roof share the same column grid.
  a.part('rounded', 'foot', [0, -0.4, 0], [12.6, 0.32, 8.5]);
  a.part('rounded', 'concrete', [0, -0.21, 0], [12.65, 0.18, 8.55]);
  a.box('floor', 0, -0.07, 0, 11.45, 0.14, 7.2);
  for (const x of [-3, 0, 3]) a.box('ridge', x, 0.007, 0, 0.012, 0.008, 7.05);
  for (const z of [-1.8, 1.7]) a.box('ridge', 0, 0.009, z, 11.4, 0.008, 0.013);
  a.box('plaster', 0, 1.56, -3.22, 10.3, 3.12, 0.09);
  a.box('plaster', -5.13, 1.56, 0, 0.1, 3.12, 6.48);
  for (let i = 0; i < 93; i++)
    a.box('ridge', -5.08 + i * 0.11, 1.56, -3.16, 0.018, 3.1, 0.027);
  for (let i = 0; i < 59; i++)
    a.box('ridge', -5.065, 1.56, -3.2 + i * 0.11, 0.026, 3.1, 0.018);
  // Stepped cutaway side panel and low agricultural loading curb.
  for (const [z, len, h] of [
    [-2.2, 2.1, 2.85],
    [-0.65, 1, 1.5],
    [1.25, 2.8, 0.55],
  ] as const) {
    a.box('plaster', 5.13, h / 2, z, 0.12, h, len);
    a.box('trim', 5.13, h + 0.022, z, 0.17, 0.055, len + 0.03);
    for (let i = 0; i < len / 0.12; i++)
      a.box('ridge', 5.204, h / 2, z - len / 2 + i * 0.12, 0.025, h, 0.023);
  }
  a.box('plaster', 2.63, 0.24, 3.22, 5.1, 0.48, 0.12);
  a.box('trim', 2.63, 0.5, 3.22, 5.15, 0.06, 0.18);
  for (let i = 0; i < 45; i++)
    a.box('ridge', 0.09 + i * 0.115, 0.24, 3.29, 0.022, 0.48, 0.022);
  for (const x of [-5.1, -2.55, 0, 2.55, 5.1]) {
    for (const z of [-3.12, 3.12]) {
      const h = z > 0 && x > -5 ? 0.48 : 3.24;
      a.box('steel', x, h / 2, z, 0.095, h, 0.16);
      a.box('trim', x, h / 2, z - 0.09, 0.21, h, 0.035);
      a.box('lightSteel', x, h / 2, z + 0.09, 0.21, h, 0.035);
      a.box('steel', x, 0.06, z, 0.33, 0.12, 0.34);
    }
  }
  a.box('trim', 0, 3.18, -3.19, 10.45, 0.16, 0.22);
  a.box('trim', -5.13, 3.18, 0, 0.22, 0.16, 6.5);
  // High clerestory bands with recessed glazing, rails and mullions.
  for (const x of [-3.95, 0.1, 2.1, 4.08]) {
    a.box('trim', x, 2.52, -3.09, 1.58, 0.72, 0.12);
    a.box('glass', x, 2.52, -3.012, 1.45, 0.6, 0.04);
    a.box('lightSteel', x, 2.52, -2.978, 0.047, 0.63, 0.05);
  }
  for (const z of [-2.25, -0.5, 1.3]) {
    a.box('trim', -5, 2.49, z, 0.1, 0.72, 1.38);
    a.box('glass', -4.925, 2.49, z, 0.05, 0.59, 1.25);
    a.box('trim', -4.88, 2.49, z, 0.04, 0.6, 0.04);
  }
  // Partly open roller door with roll housing, guides, handle and striped bollards.
  a.box('plaster', -4.17, 1.26, 3.14, 1.91, 2.52, 0.16);
  a.box('steel', -4.18, 1.03, 3.245, 1.48, 2.08, 0.075);
  a.box('ridge', -4.18, 1.24, 3.3, 1.32, 1.58, 0.04);
  for (let i = 0; i < 19; i++)
    a.box('lightSteel', -4.18, 0.49 + i * 0.084, 3.34, 1.36, 0.025, 0.035);
  a.box('trim', -4.18, 2.12, 3.28, 1.63, 0.22, 0.22);
  a.box('dark', -4.18, 0.85, 3.37, 0.21, 0.034, 0.025);
  for (const x of [-5, -3.32, 0.15, 5.08]) {
    a.part('cylinder', 'amber', [x, 0.29, 3.55], [0.11, 0.58, 0.11]);
    a.part('cylinder', 'dark', [x, 0.39, 3.55], [0.113, 0.09, 0.113]);
    a.box('trim', x, 0.028, 3.55, 0.19, 0.05, 0.19);
  }
  for (const z of [0.05, 2.64])
    for (let i = 0; i < 10; i++)
      a.box('paint', -3.75 + i * 0.85, 0.014, z, 0.48, 0.014, 0.046);
}

function roofSheet(x0: number, x1: number, z0: number, z1: number) {
  const points: number[] = [],
    ind: number[] = [];
  const n = Math.ceil((x1 - x0) * 18);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n;
    const flute = i % 3 === 1 ? 0.048 : 0;
    for (const z of [z0, z1])
      points.push(x, 4.51 - Math.abs(z) * 0.337 + flute, z);
    if (i < n) {
      const k = i * 2;
      ind.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setIndex(ind);
  g.computeVertexNormals();
  return g;
}
export function roof(a: Assembly, material: T.MeshStandardMaterial) {
  const sheets = new T.Group();
  material.side = T.DoubleSide;
  for (const [x0, x1, z0, z1] of [
    [-5.49, 5.49, -3.56, 0.03],
    [-5.49, -2.41, 0, 3.56],
    [2.82, 5.49, 0, 3.56],
    ] as const) {
    const sheet = new T.Mesh(roofSheet(x0, x1, z0, z1), material);
    sheet.castShadow = true;
    sheet.receiveShadow = true;
    sheets.add(sheet);
    for (const x of [x0, x1])
      a.beam(
        'roofTrim',
        [x, 4.49 - Math.abs(z0) * 0.337, z0],
        [x, 4.49 - Math.abs(z1) * 0.337, z1],
        0.08,
        0.085,
      );
    a.box(
      'roofTrim',
      (x0 + x1) / 2,
      4.48 - Math.abs(z1) * 0.337,
      z1,
      x1 - x0,
      0.095,
      0.09,
    );
  }
  a.box('roofTrim', 0, 4.55, 0, 11.08, 0.075, 0.14);
  for (const x of [-5.17, -2.52, 0.05, 2.85, 5.17]) {
    a.beam('lightSteel', [x, 3.24, -3.32], [x, 4.46, 0], 0.07, 0.075);
    a.beam('lightSteel', [x, 4.46, 0], [x, 3.24, 3.32], 0.07, 0.075);
    a.box('trim', x, 3.22, 0, 0.09, 0.095, 6.65);
    for (let i = 0; i < 6; i++) {
      const z = -3.29 + i * 1.1;
      const za = i % 2 === 0 ? z : z + 1.1;
      const zb = i % 2 === 0 ? z + 1.1 : z;
      a.beam(
        'roofTrim',
        [x, 3.26, za],
        [x, 4.38 - Math.abs(zb) * 0.337, zb],
        0.042,
        0.042,
      );
    }
  }
  for (const z of [-2.52, -1.2])
    a.box('trim', 0, 4.41 - Math.abs(z) * 0.337, z, 10.85, 0.07, 0.08);
  // Photovoltaic cassettes follow the pitch of the east roof panel.
  const pitch = Math.atan(0.337);
  for (const x of [3.53, 4.73])
    for (const z of [0.96, 2.4]) {
      const panel = (dx: number, dz: number, dy: number): Point => [
        x + dx,
        4.63 - z * 0.337 - Math.sin(pitch) * dz + dy,
        z + Math.cos(pitch) * dz,
      ];
      a.part(
        'box',
        'lightSteel',
        panel(0, 0, 0),
        [1.08, 0.045, 1.29],
        [pitch, 0, 0],
      );
      a.part(
        'box',
        'solar',
        panel(0, 0, 0.035),
        [1.01, 0.025, 1.22],
        [pitch, 0, 0],
      );
      for (const dx of [-0.25, 0, 0.25])
        a.part(
          'box',
          'ridge',
          panel(dx, 0, 0.054),
          [0.008, 0.006, 1.22],
          [pitch, 0, 0],
        );
      for (const dz of [-0.4, -0.2, 0, 0.2, 0.4])
        a.part(
          'box',
          'ridge',
          panel(0, dz, 0.055),
          [1.02, 0.006, 0.01],
          [pitch, 0, 0],
        );
    }
  const group = a.finish();
  group.add(sheets);
  return group;
}
