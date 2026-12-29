import * as T from 'three';

export function sequence(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function surface(kind: 'wood' | 'concrete' | 'burlap') {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const r = sequence(914);
  ctx.fillStyle = '#ece8df';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 6000; i++) {
    const x = r() * 128,
      y = r() * 128;
    ctx.fillStyle =
      'rgba(59,49,34,' +
      r() * (kind === 'concrete' ? 0.024 : kind === 'burlap' ? 0.075 : 0.14) +
      ')';
    ctx.fillRect(x, y, kind === 'wood' ? r() * 29 + 1 : 1, r() * 1.9 + 0.4);
  }
  if (kind === 'burlap') {
    ctx.strokeStyle = 'rgba(54,49,34,.15)';
    ctx.lineWidth = 0.7;
    for (let i = 0; i < 128; i += 3) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 0.6, 128);
      ctx.moveTo(0, i);
      ctx.lineTo(128, i + 0.6);
      ctx.stroke();
    }
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.anisotropy = 4;
  return map;
}
export function createMaterials() {
  const textures = [surface('wood'), surface('concrete'), surface('burlap')];
  const matte = (
    color: string,
    metalness = 0,
    roughness = 0.82,
    map?: T.Texture,
  ) =>
    new T.MeshStandardMaterial({
      color,
      metalness,
      roughness,
      ...(map ? { map } : {}),
    });
  const mats = {
    concrete: matte('#c1bbaa', 0, 0.94, textures[1]),
    floor: matte('#cfc8b5', 0, 0.92, textures[1]),
    foot: matte('#a6a293', 0, 0.98, textures[1]),
    plaster: matte('#d9d4c4', 0.15),
    ridge: matte('#bbb9a9', 0.29),
    trim: matte('#72786b', 0.52),
    steel: matte('#515e60', 0.47),
    lightSteel: matte('#a3adae', 0.53),
    roof: matte('#234e3d', 0.3, 0.68),
    roofTrim: matte('#667668', 0.48),
    solar: matte('#384b52', 0.34),
    wire: matte('#353f37', 0.32),
    wood: matte('#bf945f', 0, 0.88, textures[0]),
    woodLight: matte('#d5b07d', 0, 0.9, textures[0]),
    woodDark: matte('#8f6e49', 0, 0.96, textures[0]),
    bag: matte('#c6a473', 0, 0.98, textures[2]),
    bagLight: matte('#c7b08c', 0, 0.99, textures[2]),
    bagBand: matte('#817955'),
    crate: matte('#587344'),
    crateLight: matte('#778550'),
    orange: matte('#d78128', 0, 0.77),
    gold: matte('#e3a53b'),
    leaf: matte('#667948'),
    leafLight: matte('#89905b'),
    dark: matte('#354038'),
    rubber: matte('#3c4038'),
    amber: matte('#d5a444', 0.2),
    paint: matte('#e0c775'),
    white: matte('#eeebdf'),
    glass: matte('#a7b8ac', 0.42, 0.32),
    led: new T.MeshStandardMaterial({
      color: '#d5ff77',
      emissive: '#9dce4c',
      emissiveIntensity: 0.55,
    }),
    earth: matte('#837354'),
  };
  return { m: mats, textures };
}
export type Materials = ReturnType<typeof createMaterials>['m'];
