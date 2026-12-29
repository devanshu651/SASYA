import { Assembly, type Point } from './assembly';
import { sequence } from './materials';
function pallet(a: Assembly, x: number, z: number, w = 1.65, d = 1.22, y = 0) {
  for (const dx of [-0.39, 0, 0.39])
    a.box('woodDark', x + dx * w, y + 0.095, z, 0.15, 0.19, d);
  for (let i = 0; i < 6; i++)
    a.box(
      i % 3 ? 'wood' : 'woodLight',
      x - w * 0.5 + ((i + 0.5) * w) / 6,
      y + 0.235,
      z,
      w / 6 - 0.035,
      0.09,
      d,
    );
}
function crate(
  a: Assembly,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  painted: boolean,
) {
  const wood = painted ? 'crate' : 'wood';
  const edge = painted ? 'crateLight' : 'woodLight';
  for (const dx of [-1, 1])
    for (const dz of [-1, 1])
      a.box(
        edge,
        x + dx * (w / 2 - 0.044),
        y + h / 2,
        z + dz * (d / 2 - 0.044),
        0.085,
        h,
        0.085,
      );
  a.box(wood, x, y + 0.048, z, w, 0.085, d);
  for (let i = 0; i < 3; i++) {
    const cy = y + ((i + 0.5) * h) / 3;
    for (const dz of [-1, 1])
      a.box(wood, x, cy, z + (dz * d) / 2, w, h / 3 - 0.038, 0.045);
    for (const dx of [-1, 1])
      a.box(wood, x + (dx * w) / 2, cy, z, 0.045, h / 3 - 0.038, d);
  }
}
export function storage(a: Assembly) {
  const rand = sequence(613);
  // Open industrial shelving with timber decks, diagonal bracing and individual bins.
  for (const cx of [-3.35, -0.62]) {
    const cz = -1.81,
      w = 2.49,
      d = 1.28;
    for (const dx of [-1, 1])
      for (const dz of [-1, 1]) {
        const x = cx + (dx * w) / 2,
          z = cz + (dz * d) / 2;
        a.box('steel', x, 1.24, z, 0.084, 2.48, 0.085);
        a.box('amber', x, 0.21, z, 0.1, 0.42, 0.11);
        for (let row = 0; row < 7; row++)
          a.box(
            'lightSteel',
            x,
            0.66 + row * 0.25,
            z + 0.044,
            0.025,
            0.055,
            0.01,
          );
      }
    a.beam(
      'trim',
      [cx - w / 2, 0.19, cz - d / 2],
      [cx + w / 2, 2.28, cz - d / 2],
      0.055,
    );
    for (const y of [0.16, 1.15, 2.14]) {
      for (const dz of [-1, 1])
        a.box('woodDark', cx, y, cz + (dz * d) / 2, w, 0.12, 0.075);
      a.box('wood', cx, y + 0.09, cz, w, 0.07, d);
      for (const dx of [-0.62, 0.62]) {
        crate(a, cx + dx, y + 0.14, cz, 1.05, 0.98, 0.62, false);
        a.box('woodLight', cx + dx, y + 0.78, cz, 1.06, 0.05, 1.01);
        a.box('woodDark', cx + dx - 0.23, y + 0.82, cz, 0.035, 0.025, 0.96);
      }
    }
  }
  // Varied sack stacks: squashed, slightly creased cloth on real slatted pallets.
  for (const [px, pz, levels] of [
    [-3.25, 0.45, 4],
    [-1.76, 1.78, 4],
    [0.38, -0.43, 5],
    [2.08, -1.85, 4],
  ] as const) {
    pallet(a, px, pz, 1.8, 1.37);
    for (let l = 0; l < levels; l++)
      for (let k = 0; k < 2; k++) {
        const cross = l % 2 === 1;
        const x = px + (cross ? (k - 0.5) * 0.83 : 0) + (rand() - 0.5) * 0.07,
          z = pz + (cross ? 0 : (k - 0.5) * 0.65) + (rand() - 0.5) * 0.06;
        const angle = (cross ? Math.PI / 2 : 0) + (rand() - 0.5) * 0.11;
        const len = cross ? 1.31 : 1.71,
          depth = cross ? 0.83 : 0.67;
        const cy = 0.41 + l * 0.254;
        a.part(
          'sack',
          rand() > 0.55 ? 'bag' : 'bagLight',
          [x, cy, z],
          [len, 0.35 + rand() * 0.035, depth],
          [0, angle, (rand() - 0.5) * 0.045],
        );
        // Woven stitch lines extend along the long folded face.
        const seam: Point = [
          x + Math.sin(angle) * depth * 0.451,
          cy + 0.023,
          z + Math.cos(angle) * depth * 0.451,
        ];
        a.part(
          'leaf',
          'bagBand',
          seam,
          [len * 0.76, 0.018, 0.037],
          [0, angle, 0],
        );
      }
  }
  for (const [x, z, painted] of [
    [1.66, 1.61, true],
    [3.08, 1.66, false],
    [4.05, 0.36, true],
    [2.59, 0.24, false],
  ] as const) {
    pallet(a, x, z, 1.22, 1.06);
    crate(a, x, 0.28, z, 1.15, 0.96, 0.56, painted);
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 5; c++) {
        const fx = x - 0.443 + c * 0.217 + (rand() - 0.5) * 0.04,
          fz = z - 0.345 + r * 0.224 + (rand() - 0.5) * 0.038,
          fy = 0.76 + rand() * 0.058;
        a.part(
          'fruit',
          rand() > 0.35 ? 'orange' : 'gold',
          [fx, fy, fz],
          [0.224, 0.215, 0.221],
        );
        if ((r + c) % 5 === 0)
          a.part(
            'leaf',
            'leaf',
            [fx + 0.026, fy + 0.111, fz],
            [0.08, 0.018, 0.042],
            [0, rand() * 3, 0],
          );
      }
  }
}
export function forklift(a: Assembly, x: number, z: number) {
  const p = (dx: number, y: number, dz: number): Point => [x + dx, y, z + dz];
  const box = (
    finish: Parameters<Assembly['box']>[0],
    dx: number,
    y: number,
    dz: number,
    w: number,
    h: number,
    d: number,
  ) => a.part('box', finish, p(dx, y, dz), [w, h, d]);
  a.part('rounded', 'amber', p(0, 0.36, 0), [1.05, 0.43, 0.65]);
  a.part('rounded', 'amber', p(-0.38, 0.54, 0), [0.36, 0.48, 0.65]);
  box('dark', 0.16, 0.58, 0, 0.47, 0.08, 0.52);
  for (const dx of [-0.34, 0.33])
    for (const dz of [-0.345, 0.345]) {
      a.part('tire', 'rubber', p(dx, 0.225, dz), [0.43, 0.43, 0.43]);
      a.part(
        'cylinder',
        'lightSteel',
        p(dx, 0.225, dz),
        [0.205, 0.12, 0.205],
        [Math.PI / 2, 0, 0],
      );
    }
  box('rubber', -0.06, 0.68, 0, 0.34, 0.1, 0.38);
  box('rubber', -0.22, 0.82, 0, 0.07, 0.34, 0.39);
  for (const dx of [-0.34, 0.31])
    for (const dz of [-0.26, 0.26])
      a.beam('steel', p(dx, 0.55, dz), p(dx + 0.03, 1.41, dz), 0.046);
  for (const dz of [-0.26, 0, 0.26])
    box('dark', 0, 1.44, dz, 0.85, 0.055, 0.048);
  for (const dx of [-0.4, 0.4]) box('dark', dx, 1.43, 0, 0.05, 0.06, 0.6);
  for (const dz of [-0.18, 0.18]) {
    box('steel', 0.55, 0.73, dz, 0.08, 1.44, 0.085);
    box('trim', 0.99, 0.11, dz, 0.89, 0.06, 0.084);
  }
  box('trim', 0.55, 0.35, 0, 0.1, 0.16, 0.49);
  a.beam('dark', p(0.25, 0.6, 0), p(0.2, 0.89, 0), 0.04, 0.04, true);
  a.part('ring', 'dark', p(0.2, 0.9, 0), [0.25, 0.25, 0.25], [1.1, 0, 0]);
}
