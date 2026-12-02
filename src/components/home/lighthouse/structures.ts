import * as THREE from "three";
import {
  Batch,
  child,
  flat,
  seeded,
  transform,
} from "@/components/home/lighthouse/geometry";
import {
  HOUSE_AT,
  HOUSE_TURN,
  TOWER_AT,
} from "@/components/home/lighthouse/island";

const TOWER_HEIGHT = 9.6;
const BASE_RADIUS = 1.95;
const TOP_RADIUS = 1.35;
/** Bands from the ground up: cream, the red band, then cream to the gallery. */
const BANDS = [
  { from: 0, to: 3.6, red: false },
  { from: 3.6, to: 5.9, red: true },
  { from: 5.9, to: TOWER_HEIGHT, red: false },
] as const;

function radiusAt(y: number): number {
  return BASE_RADIUS + (TOP_RADIUS - BASE_RADIUS) * (y / TOWER_HEIGHT);
}

/** Orientation that faces a part outwards from the tower axis at angle theta. */
function facing(theta: number): number {
  return Math.PI / 2 - theta;
}

interface Palette {
  cream: THREE.Material;
  red: THREE.Material;
  trim: THREE.Material;
  iron: THREE.Material;
  stone: THREE.Material;
  frame: THREE.Material;
  door: THREE.Material;
}

/** A framed window with a cross mullion and a sill, built facing +z. */
function addWindow(
  batch: Batch,
  base: THREE.Matrix4,
  glass: THREE.Material,
  frame: THREE.Material,
  w: number,
  h: number,
) {
  batch.add(new THREE.BoxGeometry(w, h, 0.08), glass, child(base, [0, 0, 0]));
  const t = 0.07;
  batch.add(
    new THREE.BoxGeometry(w + t * 2, t, 0.14),
    frame,
    child(base, [0, h / 2 + t / 2, 0.02]),
  );
  batch.add(
    new THREE.BoxGeometry(w + t * 2.6, t * 1.3, 0.22),
    frame,
    child(base, [0, -h / 2 - t / 2, 0.06]),
  );
  [-1, 1].forEach((s) =>
    batch.add(
      new THREE.BoxGeometry(t, h, 0.14),
      frame,
      child(base, [s * (w / 2 + t / 2), 0, 0.02]),
    ),
  );
  batch.add(
    new THREE.BoxGeometry(0.035, h, 0.1),
    frame,
    child(base, [0, 0, 0.03]),
  );
  batch.add(
    new THREE.BoxGeometry(w, 0.035, 0.1),
    frame,
    child(base, [0, 0, 0.03]),
  );
}

function addTower(batch: Batch, p: Palette, windowMat: THREE.Material) {
  // Octagonal stone plinth with two steps up to the door.
  batch.add(
    new THREE.CylinderGeometry(2.35, 2.5, 0.55, 8),
    p.stone,
    transform([0, 0.27, 0]),
  );
  BANDS.forEach((band) => {
    const h = band.to - band.from;
    batch.add(
      new THREE.CylinderGeometry(
        radiusAt(band.to),
        radiusAt(band.from),
        h,
        48,
        1,
        true,
      ),
      band.red ? p.red : p.cream,
      transform([0, 0.5 + band.from + h / 2, 0]),
    );
  });
  // Thin trim rings where the bands meet, for a crisp painted edge.
  [3.6, 5.9].forEach((y) => {
    batch.add(
      new THREE.CylinderGeometry(
        radiusAt(y) + 0.04,
        radiusAt(y) + 0.04,
        0.08,
        48,
      ),
      p.trim,
      transform([0, 0.5 + y, 0]),
    );
  });

  const doorTheta = 0.95;
  const doorR = radiusAt(0.9);
  const door = transform(
    [Math.cos(doorTheta) * doorR, 1.35, Math.sin(doorTheta) * doorR],
    [0, facing(doorTheta), 0],
  );
  batch.add(
    new THREE.BoxGeometry(0.72, 1.45, 0.12),
    p.frame,
    child(door, [0, 0, 0.02]),
  );
  batch.add(
    new THREE.BoxGeometry(0.56, 1.3, 0.12),
    p.door,
    child(door, [0, -0.05, 0.07]),
  );
  batch.add(
    new THREE.BoxGeometry(0.9, 0.12, 0.25),
    p.frame,
    child(door, [0, 0.8, 0.12]),
  );
  [0, 1].forEach((i) =>
    batch.add(
      new THREE.BoxGeometry(1.1 - i * 0.2, 0.16, 0.45 - i * 0.15),
      p.stone,
      child(door, [0, -0.66 - (1 - i) * 0.16, 0.35 - i * 0.12]),
    ),
  );

  [
    { y: 2.8, theta: 0.35 },
    { y: 4.8, theta: 0.9 },
    { y: 7.2, theta: 0.55 },
    { y: 6.3, theta: 2.6 },
    { y: 8.4, theta: -0.9 },
  ].forEach(({ y, theta }) => {
    const r = radiusAt(y) - 0.02;
    const base = transform(
      [Math.cos(theta) * r, 0.5 + y, Math.sin(theta) * r],
      [0, facing(theta), 0],
    );
    addWindow(batch, base, windowMat, p.frame, 0.36, 0.55);
  });
}

function addGallery(
  batch: Batch,
  p: Palette,
  glass: THREE.Material,
  lampMat: THREE.Material,
): number {
  const top = 0.5 + TOWER_HEIGHT;
  // Flared corbel band and the brackets carrying the walkway.
  batch.add(
    new THREE.CylinderGeometry(2.0, TOP_RADIUS + 0.02, 0.55, 40),
    p.iron,
    transform([0, top + 0.02, 0]),
  );
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    batch.add(
      new THREE.BoxGeometry(0.08, 0.42, 0.34),
      p.iron,
      transform(
        [
          Math.cos(a) * (TOP_RADIUS + 0.2),
          top - 0.28,
          Math.sin(a) * (TOP_RADIUS + 0.2),
        ],
        [0, facing(a), 0],
      ),
    );
  }
  const deckY = top + 0.33;
  batch.add(
    new THREE.CylinderGeometry(2.15, 2.12, 0.12, 48),
    p.iron,
    transform([0, deckY, 0]),
  );
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const thick = i % 5 === 0;
    batch.add(
      new THREE.BoxGeometry(thick ? 0.07 : 0.035, 0.78, thick ? 0.07 : 0.035),
      p.iron,
      transform([Math.cos(a) * 2.06, deckY + 0.42, Math.sin(a) * 2.06]),
    );
  }
  [0.82, 0.45, 0.12].forEach((h, i) =>
    batch.add(
      new THREE.TorusGeometry(2.06, i === 0 ? 0.045 : 0.025, 6, 64),
      p.iron,
      transform([0, deckY + h, 0], [Math.PI / 2, 0, 0]),
    ),
  );

  // Lantern room: iron base, glazed drum with astragals, red domed roof.
  const roomBase = deckY + 0.06;
  batch.add(
    new THREE.CylinderGeometry(1.2, 1.25, 0.75, 16),
    p.iron,
    transform([0, roomBase + 0.37, 0]),
  );
  const glassFrom = roomBase + 0.75;
  const glassH = 1.45;
  const lampY = glassFrom + glassH / 2;
  batch.add(
    new THREE.CylinderGeometry(1.08, 1.08, glassH, 16, 1, true),
    glass,
    transform([0, lampY, 0]),
  );
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    batch.add(
      new THREE.BoxGeometry(0.06, glassH, 0.06),
      p.iron,
      transform([Math.cos(a) * 1.1, lampY, Math.sin(a) * 1.1]),
    );
  }
  [glassFrom, lampY, glassFrom + glassH].forEach((y) =>
    batch.add(
      new THREE.TorusGeometry(1.1, 0.04, 5, 32),
      p.iron,
      transform([0, y, 0], [Math.PI / 2, 0, 0]),
    ),
  );
  // Fresnel lens: stacked glowing drums around the lamp.
  [-0.42, -0.2, 0, 0.2, 0.42].forEach((dy, i) => {
    const r = 0.44 - Math.abs(dy) * 0.35;
    batch.add(
      new THREE.CylinderGeometry(r, r, 0.17, 20),
      lampMat,
      transform([0, lampY + dy, 0], [0, i * 0.3, 0]),
    );
  });

  const roofFrom = glassFrom + glassH;
  const profile: THREE.Vector2[] = [];
  for (let i = 0; i <= 12; i++) {
    const k = i / 12;
    profile.push(
      new THREE.Vector2(
        1.38 * Math.cos(k * Math.PI * 0.5) ** 0.85 + 0.04,
        1.05 * Math.sin(k * Math.PI * 0.5) ** 1.3,
      ),
    );
  }
  batch.add(
    new THREE.LatheGeometry(profile, 32),
    p.red,
    transform([0, roofFrom + 0.05, 0]),
  );
  batch.add(
    new THREE.CylinderGeometry(1.42, 1.42, 0.1, 32),
    p.iron,
    transform([0, roofFrom + 0.04, 0]),
  );
  batch.add(
    new THREE.CylinderGeometry(0.1, 0.16, 0.3, 10),
    p.iron,
    transform([0, roofFrom + 1.2, 0]),
  );
  batch.add(
    new THREE.SphereGeometry(0.2, 14, 10),
    p.iron,
    transform([0, roofFrom + 1.45, 0]),
  );
  batch.add(
    new THREE.ConeGeometry(0.035, 0.55, 6),
    p.iron,
    transform([0, roofFrom + 1.85, 0]),
  );
  return lampY;
}

export interface LighthouseParts {
  group: THREE.Group;
  /** World height of the lamp, where the beam pivots. */
  lampY: number;
}

/** The striped tower, gallery and lantern, standing at {@link TOWER_AT}. */
export function buildLighthouse(
  windowMat: THREE.MeshStandardMaterial,
  lampMat: THREE.MeshStandardMaterial,
): LighthouseParts {
  const palette: Palette = {
    cream: flat(0xefe5cf, { roughness: 0.85, smooth: true }),
    red: flat(0xb3412f, { roughness: 0.8, smooth: true }),
    trim: flat(0xd9cdb2, { smooth: true }),
    iron: flat(0x262a31, { roughness: 0.55 }),
    stone: flat(0x9a948a),
    frame: flat(0xf6f0e3, { roughness: 0.7 }),
    door: flat(0x4f3526, { roughness: 0.8 }),
  };
  const glass = new THREE.MeshStandardMaterial({
    color: 0xcfe6ee,
    transparent: true,
    opacity: 0.22,
    roughness: 0.05,
    metalness: 0.1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const batch = new Batch();
  addTower(batch, palette, windowMat);
  const lampLocalY = addGallery(batch, palette, glass, lampMat);
  const group = batch.build("lighthouse");
  group.position.copy(TOWER_AT);
  group.children.forEach((c) => {
    if ((c as THREE.Mesh).material === glass) c.castShadow = false;
  });
  return { group, lampY: TOWER_AT.y + lampLocalY };
}

const HOUSE = { w: 3.7, d: 2.5, wall: 1.75, ridge: 1.25, overhang: 0.32 };

function addRoof(
  batch: Batch,
  base: THREE.Matrix4,
  red: THREE.Material,
): THREE.InstancedMesh {
  const { w, d, wall, ridge, overhang } = HOUSE;
  const pitch = Math.atan2(ridge, d / 2);
  const slope = (d / 2 + overhang) / Math.cos(pitch);
  const rows = 6;
  const perRow = 13;
  const rowLen = slope / rows;
  const tileW = (w + overhang * 2) / perRow;
  const ridgeY = wall + ridge + 0.12;
  const tiles = new THREE.InstancedMesh(
    new THREE.BoxGeometry(tileW * 0.94, 0.07, rowLen * 1.18),
    new THREE.MeshStandardMaterial({ roughness: 0.8, flatShading: true }),
    rows * perRow * 2 + 2 * perRow,
  );
  const rand = seeded(53);
  const tones = [0xb9493a, 0xa63f30, 0xc65a42, 0x9a3a2c, 0xb24a36];
  const color = new THREE.Color();
  let n = 0;
  [-1, 1].forEach((side) => {
    const down = new THREE.Vector3(0, -Math.sin(pitch), side * Math.cos(pitch));
    const normal = new THREE.Vector3(
      0,
      Math.cos(pitch),
      side * Math.sin(pitch),
    );
    for (let r = 0; r < rows; r++) {
      for (let i = 0; i < perRow; i++) {
        const x = -w / 2 - overhang + tileW * (i + 0.5 + (r % 2 ? 0.5 : 0));
        if (x > w / 2 + overhang) continue;
        const c = new THREE.Vector3(x, ridgeY, 0)
          .addScaledVector(down, rowLen * (r + 0.5))
          .addScaledVector(normal, 0.06 + (rand() - 0.5) * 0.02);
        tiles.setMatrixAt(
          n,
          child(
            base,
            [c.x, c.y, c.z],
            [side * pitch - side * 0.07, 0, (rand() - 0.5) * 0.03],
          ),
        );
        tiles.setColorAt(
          n,
          color.set(tones[Math.floor(rand() * tones.length)]),
        );
        n += 1;
      }
    }
    // Underlay so no light shows between the tiles.
    const under = new THREE.Vector3(0, ridgeY, 0)
      .addScaledVector(down, slope / 2)
      .addScaledVector(normal, -0.02);
    batch.add(
      new THREE.BoxGeometry(w + overhang * 2, 0.08, slope),
      red,
      child(base, [under.x, under.y, under.z], [side * pitch, 0, 0]),
    );
  });
  tiles.count = n;
  tiles.castShadow = true;
  tiles.receiveShadow = true;
  batch.add(
    new THREE.BoxGeometry(w + overhang * 2 + 0.05, 0.16, 0.26),
    red,
    child(base, [0, ridgeY + 0.06, 0], [Math.PI / 4, 0, 0]),
  );
  return tiles;
}

/** The keeper's cottage beside the tower, standing at {@link HOUSE_AT}. */
export function buildHouse(windowMat: THREE.MeshStandardMaterial): THREE.Group {
  const { w, d, wall, ridge } = HOUSE;
  const batch = new Batch();
  const plaster = flat(0xe8dcc0, { roughness: 0.95 });
  const stone = flat(0x8f897e);
  const red = flat(0xa9432f);
  const brick = flat(0xa35640);
  const cap = flat(0x5d4a40);
  const shutter = flat(0x4d6656);
  const frame = flat(0xf3ede0, { roughness: 0.7 });

  batch.add(
    new THREE.BoxGeometry(w + 0.14, 0.32, d + 0.14),
    stone,
    transform([0, 0.16, 0]),
  );
  batch.add(
    new THREE.BoxGeometry(w, wall, d),
    plaster,
    transform([0, 0.3 + wall / 2, 0]),
  );
  const gable = new THREE.Shape();
  gable.moveTo(-d / 2, 0);
  gable.lineTo(d / 2, 0);
  gable.lineTo(0, ridge);
  gable.closePath();
  const prism = new THREE.ExtrudeGeometry(gable, {
    depth: w,
    bevelEnabled: false,
  });
  batch.add(
    prism,
    plaster,
    transform([-w / 2, 0.3 + wall, 0], [0, Math.PI / 2, 0]),
  );

  const roofBase = transform([0, 0.3, 0]);
  const tiles = addRoof(batch, roofBase, red);

  [-0.95, 1.05].forEach((x, i) => {
    const h = 1.05 + i * 0.15;
    const y = 0.3 + wall + ridge * 0.55 + h / 2;
    batch.add(
      new THREE.BoxGeometry(0.38, h, 0.38),
      brick,
      transform([x, y, -0.35]),
    );
    batch.add(
      new THREE.BoxGeometry(0.48, 0.1, 0.48),
      cap,
      transform([x, y + h / 2 + 0.05, -0.35]),
    );
    batch.add(
      new THREE.CylinderGeometry(0.06, 0.06, 0.16, 6),
      cap,
      transform([x, y + h / 2 + 0.18, -0.35]),
    );
  });

  // Front: a door between two shuttered windows, and a small lamp.
  const front = d / 2 + 0.01;
  batch.add(
    new THREE.BoxGeometry(0.72, 1.3, 0.08),
    frame,
    transform([0.05, 0.3 + 0.65, front]),
  );
  batch.add(
    new THREE.BoxGeometry(0.58, 1.2, 0.08),
    shutter,
    transform([0.05, 0.3 + 0.6, front + 0.04]),
  );
  batch.add(
    new THREE.BoxGeometry(0.9, 0.14, 0.5),
    stone,
    transform([0.05, 0.07, front + 0.25]),
  );
  batch.add(
    new THREE.BoxGeometry(0.14, 0.2, 0.14),
    windowMat,
    transform([0.6, 0.3 + 1.45, front + 0.07]),
  );
  const addShuttered = (m: THREE.Matrix4) => {
    addWindow(batch, m, windowMat, frame, 0.55, 0.62);
    [-1, 1].forEach((s) =>
      batch.add(
        new THREE.BoxGeometry(0.28, 0.72, 0.05),
        shutter,
        child(m, [s * 0.47, 0, 0.05]),
      ),
    );
  };
  [-1.2, 1.25].forEach((x) => addShuttered(transform([x, 0.3 + 1.0, front])));
  addShuttered(transform([w / 2 + 0.01, 0.3 + 1.0, 0.1], [0, Math.PI / 2, 0]));
  addShuttered(
    transform([-w / 2 - 0.01, 0.3 + 1.0, -0.2], [0, -Math.PI / 2, 0]),
  );

  const group = batch.build("cottage");
  group.add(tiles);
  group.position.copy(HOUSE_AT);
  group.rotation.y = HOUSE_TURN;
  return group;
}
