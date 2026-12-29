import * as T from 'three';
import { createMaterials } from './materials';
import { Assembly, geometryLibrary } from './assembly';
import { structure, roof } from './structure';
import { storage, forklift } from './storage';
import { equipment, ventilation } from './equipment';
function sign(text: string, width: number, height: number, reverse = false) {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = reverse ? '#203f34' : '#d5cbb1';
  ctx.fillRect(0, 0, 768, 144);
  ctx.fillStyle = reverse ? '#efeeda' : '#3b453a';
  ctx.font = 'bold 78px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 384, 76);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshStandardMaterial({ map, roughness: 0.92 }),
  );
}
export function buildWarehouse() {
  const { m, textures } = createMaterials(),
    geos = geometryLibrary();
  const kit = (name: string) => new Assembly(geos, m, name);
  const root = new T.Group(),
    shell = kit('Architectural shell'),
    stock = kit('Pallets, racking and inventory'),
    devices = kit('Mechanical services'),
    blades = kit('Axial impeller'),
    vehicle = kit('Electric pallet truck');
  structure(shell);
  storage(stock);
  equipment(devices);
  const casing = kit('Extraction fan housing');
  ventilation(casing, blades);
  forklift(vehicle, 0.18, 2.62);
  const roofGroup = roof(kit('Detachable roof'), m.roof),
    fan = blades.finish();
  const extractor = casing.finish();
  extractor.add(fan);
  extractor.rotation.y = Math.PI / 2;
  extractor.position.set(5.22, 2.06, -2.55);
  root.add(
    shell.finish(),
    stock.finish(),
    devices.finish(),
    vehicle.finish(),
    roofGroup,
    extractor,
  );
  const shade = document.createElement('canvas');
  shade.width = 256;
  shade.height = 192;
  const ctx = shade.getContext('2d')!;
  ctx.shadowColor = 'rgba(45,42,33,.43)';
  ctx.shadowBlur = 9;
  ctx.fillStyle = 'rgba(45,42,33,.20)';
  ctx.fillRect(28, 30, 200, 133);
  const shadowMap = new T.CanvasTexture(shade);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(16.2, 12.3),
    new T.MeshBasicMaterial({
      map: shadowMap,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0.18, -0.582, -0.09);
  root.add(shadow);
  const plaque = sign('SASYA', 1.44, 0.28, true);
  plaque.position.set(-4.17, 2.36, 3.237);
  root.add(plaque);
  const bay = sign('BAY   02', 0.96, 0.2);
  bay.position.set(1.29, 2.22, -3.06);
  root.add(bay);
  const staging = sign('CROP  STORAGE', 1.64, 0.27, true);
  staging.position.set(3.42, 0.28, 3.318);
  root.add(staging);
  const ends: number[] = [];
  for (const x of [-5.1, 5.1])
    for (const z of [-3.12, 3.12]) ends.push(x, 3.18, z, x, 4.18, z);
  const guides = new T.LineSegments(
    new T.BufferGeometry().setAttribute(
      'position',
      new T.Float32BufferAttribute(ends, 3),
    ),
    new T.LineDashedMaterial({
      color: '#738477',
      dashSize: 0.095,
      gapSize: 0.085,
      transparent: true,
      opacity: 0.65,
    }),
  );
  guides.computeLineDistances();
  root.add(guides);
  function dispose() {
    const geometry = new Set<T.BufferGeometry>(Object.values(geos)),
      materials = new Set<T.Material>(Object.values(m)),
      maps = new Set<T.Texture>(textures);
    root.traverse((obj) => {
      if (obj instanceof T.Mesh || obj instanceof T.LineSegments) {
        geometry.add(obj.geometry);
        for (const mat of [obj.material].flat()) {
          materials.add(mat);
          if ('map' in mat && mat.map instanceof T.Texture) maps.add(mat.map);
        }
      }
      if (obj instanceof T.InstancedMesh) obj.dispose();
    });
    geometry.forEach((g) => g.dispose());
    materials.forEach((mat) => mat.dispose());
    maps.forEach((map) => map.dispose());
  }
  return { root, roof: roofGroup, fan, guides, dispose };
}
