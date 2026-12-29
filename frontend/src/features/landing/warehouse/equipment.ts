import { Assembly } from './assembly';
import { sequence } from './materials';
export function ventilation(a: Assembly, rotor: Assembly) {
  const x = 0,
    y = 0,
    z = 0;
  a.box('steel', x, y, z, 1.28, 1.27, 0.16);
  a.part(
    'cylinder',
    'dark',
    [x, y, z + 0.1],
    [1.14, 0.12, 1.14],
    [Math.PI / 2, 0, 0],
  );
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 3;
    rotor.part(
      'leaf',
      'lightSteel',
      [Math.cos(t) * 0.27, Math.sin(t) * 0.27, 0],
      [0.53, 0.229, 0.069],
      [0.15, -0.16, t + 0.35],
    );
  }
  rotor.part(
    'cylinder',
    'trim',
    [0, 0, 0.054],
    [0.23, 0.145, 0.23],
    [Math.PI / 2, 0, 0],
  );
  rotor.group.position.set(x, y, z + 0.205);
  for (const d of [0.3, 0.55, 0.8, 1.05])
    a.part('ring', 'lightSteel', [x, y, z + 0.315], [d, d, 0.6]);
  for (let i = 0; i < 6; i++) {
    const t = (i * Math.PI) / 6;
    a.beam(
      'trim',
      [x - 0.55 * Math.cos(t), y - 0.55 * Math.sin(t), z + 0.32],
      [x + 0.55 * Math.cos(t), y + 0.55 * Math.sin(t), z + 0.32],
      0.014,
      0.014,
      true,
    );
  }
  for (const dx of [-0.54, 0.54])
    for (const dy of [-0.54, 0.54])
      a.part(
        'fruit',
        'lightSteel',
        [x + dx, y + dy, z + 0.087],
        [0.065, 0.065, 0.032],
      );
}
export function equipment(a: Assembly) {
  // Galvanised supply trunk with successive collars and two take-offs.
  a.beam(
    'lightSteel',
    [-4.78, 2.99, -2.57],
    [4.7, 2.99, -2.57],
    0.25,
    0.25,
    true,
  );
  for (let i = 0; i < 12; i++)
    a.beam(
      'trim',
      [-4.65 + i * 0.82, 2.99, -2.57],
      [-4.62 + i * 0.82, 2.99, -2.57],
      0.265,
      0.265,
      true,
    );
  for (const dx of [-1.16, 3.78]) {
    a.beam(
      'lightSteel',
      [dx, 2.99, -2.57],
      [dx, 2.99, -0.65],
      0.19,
      0.19,
      true,
    );
    a.beam('trim', [dx, 2.99, -0.71], [dx, 2.99, -0.55], 0.24, 0.24, true);
  }
  // Sensor module on the left wall, separate controller on the right cutaway.
  a.box('white', -4.92, 2.05, 1.92, 0.24, 0.54, 0.38);
  for (let i = 0; i < 5; i++)
    a.box('trim', -4.793, 1.92 + i * 0.045, 1.92, 0.014, 0.014, 0.23);
  a.part('fruit', 'led', [-4.777, 2.24, 1.92], [0.06, 0.055, 0.055]);
  a.box('trim', 4.996, 1.69, -1.4, 0.23, 0.97, 0.77);
  a.box('plaster', 4.85, 1.69, -1.4, 0.08, 0.89, 0.69);
  a.box('dark', 4.799, 1.84, -1.4, 0.025, 0.26, 0.45);
  a.box('led', 4.78, 1.81, -1.38, 0.02, 0.025, 0.25);
  a.box('plaster', 5.24, 1.57, -1.4, 0.19, 0.83, 0.69);
  a.box('dark', 5.344, 1.69, -1.39, 0.03, 0.23, 0.44);
  a.box('led', 5.365, 1.69, -1.41, 0.013, 0.05, 0.19);
  for (const dx of [-4.986, 4.972]) {
    a.beam('trim', [dx, 0.1, -2.7], [dx, 1.65, -2.7], 0.045, 0.045, true);
    a.beam(
      'trim',
      [dx, 1.65, -2.7],
      [dx, 1.65, dx < 0 ? 1.94 : -1.42],
      0.045,
      0.045,
      true,
    );
  }
  for (const dz of [-1.59, -1.33])
    a.beam('dark', [5.27, 0.27, dz], [5.27, 1.17, dz], 0.03, 0.03, true);
  const rand = sequence(281);
  for (const [px, pz] of [
    [-5.65, -1],
    [-5.64, 1.6],
    [5.72, -2.5],
  ] as const) {
    a.part('cylinder', 'foot', [px, -0.012, pz], [0.5, 0.29, 0.5]);
    a.part('cylinder', 'earth', [px, 0.14, pz], [0.43, 0.045, 0.43]);
    for (let i = 0; i < 15; i++) {
      const t = rand() * Math.PI * 2,
        r = rand() * 0.18;
      const ty = 0.23 + rand() * 0.3;
      a.part(
        'leaf',
        i % 3 ? 'leaf' : 'leafLight',
        [px + Math.sin(t) * r, ty, pz + Math.cos(t) * r],
        [0.085, 0.36 + rand() * 0.29, 0.045],
        [Math.cos(t) * 0.61, t, Math.sin(t) * 0.45],
      );
    }
  }
}
