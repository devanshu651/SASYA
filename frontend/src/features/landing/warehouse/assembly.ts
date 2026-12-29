import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Materials } from './materials';
export type Point = [number, number, number];
export type Finish = keyof Materials;
export function sackGeometry() {
  const g = new T.SphereGeometry(1, 22, 14);
  const a = g.attributes.position!;
  const power = (v: number, p: number) =>
    Math.sign(v) * Math.pow(Math.abs(v), p);
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i);
    const crease = 1 - 0.024 * Math.cos(x * 13 + z * 3) * (1 - Math.abs(y));
    a.setXYZ(
      i,
      0.5 * power(x, 0.45) * crease,
      0.5 *
        power(y, 0.62) *
        (1 - 0.24 * Math.pow(Math.abs(x), 3) - 0.045 * Math.cos(z * 6 + x * 5)),
      0.5 * power(z, 0.48) * crease,
    );
  }
  g.computeVertexNormals();
  return g;
}
export function geometryLibrary() {
  return {
    box: new T.BoxGeometry(1, 1, 1),
    rounded: new RoundedBoxGeometry(1, 1, 1, 1, 0.055),
    sack: sackGeometry(),
    cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 16),
    fruit: new T.SphereGeometry(0.5, 10, 8),
    ring: new T.TorusGeometry(0.5, 0.021, 5, 48),
    tire: new T.TorusGeometry(0.36, 0.14, 8, 24),
    leaf: new T.SphereGeometry(0.5, 8, 6),
  };
}
type Shape = keyof ReturnType<typeof geometryLibrary>;
const up = new T.Vector3(0, 1, 0);
export class Assembly {
  group = new T.Group();
  private batches = new Map<
    string,
    { shape: Shape; finish: Finish; matrices: T.Matrix4[] }
  >();
  private temp = new T.Object3D();
  constructor(
    private geometries: ReturnType<typeof geometryLibrary>,
    private materials: Materials,
    name: string,
  ) {
    this.group.name = name;
  }
  part(
    shape: Shape,
    finish: Finish,
    p: Point,
    size: Point,
    rotation: Point = [0, 0, 0],
  ) {
    const o = this.temp;
    o.position.set(...p);
    o.scale.set(...size);
    o.rotation.set(...rotation);
    o.updateMatrix();
    this.add(shape, finish, o.matrix);
  }
  private add(shape: Shape, finish: Finish, matrix: T.Matrix4) {
    const key = shape + '/' + finish;
    let batch = this.batches.get(key);
    if (!batch) {
      batch = { shape, finish, matrices: [] };
      this.batches.set(key, batch);
    }
    batch.matrices.push(matrix.clone());
  }
  box(
    f: Finish,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rot: Point = [0, 0, 0],
  ) {
    this.part('box', f, [x, y, z], [w, h, d], rot);
  }
  beam(f: Finish, a: Point, b: Point, w: number, depth = w, round = false) {
    const start = new T.Vector3(...a),
      end = new T.Vector3(...b);
    const dir = end.clone().sub(start);
    const o = this.temp;
    o.position.copy(start).addScaledVector(dir, 0.5);
    o.scale.set(w, dir.length(), depth);
    o.quaternion.setFromUnitVectors(up, dir.normalize());
    o.updateMatrix();
    this.add(round ? 'cylinder' : 'box', f, o.matrix);
  }
  finish() {
    for (const { shape, finish, matrices } of this.batches.values()) {
      const mesh = new T.InstancedMesh(
        this.geometries[shape],
        this.materials[finish],
        matrices.length,
      );
      matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    }
    this.batches.clear();
    return this.group;
  }
}
