import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import {
  Batch,
  beamBetween,
  flat,
  jitter,
  seeded,
  transform,
} from "@/components/home/lighthouse/geometry";

/** Height of the grassy plateau that the lighthouse and cottage stand on. */
export const PLATEAU_Y = 3;

/** Island outline as a sum of waves: radius by angle. Shared with the sea shader for surf. */
const OUTLINE: readonly (readonly [number, number, number])[] = [
  [2, 0.85, 0.6],
  [3, 0.45, 2.1],
  [5, 0.25, 1.3],
];
const OUTLINE_BASE = 6.6;

export function islandRadius(theta: number): number {
  return OUTLINE.reduce(
    (r, [k, amp, phase]) => r + amp * Math.sin(k * theta + phase),
    OUTLINE_BASE,
  );
}

/** GLSL version of {@link islandRadius}. */
export const ISLAND_RADIUS_GLSL = `float islandRadius(float t){ return ${OUTLINE_BASE.toFixed(2)}${OUTLINE.map(
  ([k, amp, phase]) =>
    ` + ${amp.toFixed(2)} * sin(${k.toFixed(1)} * t + ${phase.toFixed(2)})`,
).join("")}; }`;

/** Where the lighthouse and the keeper's cottage stand on the plateau. */
export const TOWER_AT = new THREE.Vector3(1.3, PLATEAU_Y, -0.9);
export const HOUSE_AT = new THREE.Vector3(-2.3, PLATEAU_Y, 1.1);
export const HOUSE_TURN = 0.18;
const HOUSE_HALF = { x: 2.1, z: 1.5 };

/** The stair runs from the plateau edge down the cliff to the jetty. */
const STAIR_THETA = 0.15;
const STAIR_TOP_Y = PLATEAU_Y + 0.22;
const STAIR_BOTTOM_Y = 0.55;

interface StairLine {
  top: THREE.Vector3;
  bottom: THREE.Vector3;
  out: THREE.Vector3;
  side: THREE.Vector3;
}

function stairLine(): StairLine {
  const r = islandRadius(STAIR_THETA);
  const out = new THREE.Vector3(
    Math.cos(STAIR_THETA),
    0,
    Math.sin(STAIR_THETA),
  );
  // Run the stair across the slope a little, as in a real cliff path.
  const along = out
    .clone()
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.35)
    .normalize();
  const top = out
    .clone()
    .multiplyScalar(r - 2.2)
    .setY(STAIR_TOP_Y);
  const bottom = top.clone().addScaledVector(along, 3.9).setY(STAIR_BOTTOM_Y);
  const side = new THREE.Vector3(-along.z, 0, along.x);
  return { top, bottom, out: along, side };
}

/** Height of the stair above a point, or null when the point is clear of it. */
function stairClearance(x: number, z: number, line: StairLine): number | null {
  const ax = line.bottom.x - line.top.x;
  const az = line.bottom.z - line.top.z;
  const len2 = ax * ax + az * az;
  const k = ((x - line.top.x) * ax + (z - line.top.z) * az) / len2;
  if (k < -0.15 || k > 1.6) return null;
  const px = line.top.x + ax * k;
  const pz = line.top.z + az * k;
  if (Math.hypot(x - px, z - pz) > 1.6) return null;
  const kk = Math.min(Math.max(k, 0), 1);
  return line.top.y + (line.bottom.y - line.top.y) * kk;
}

function onPlateau(x: number, z: number): boolean {
  const theta = Math.atan2(z, x);
  return Math.hypot(x, z) < islandRadius(theta) - 1.9;
}

function nearBuildings(x: number, z: number): boolean {
  if (Math.hypot(x - TOWER_AT.x, z - TOWER_AT.z) < 2.75) return true;
  const dx = x - HOUSE_AT.x;
  const dz = z - HOUSE_AT.z;
  const c = Math.cos(HOUSE_TURN);
  const s = Math.sin(HOUSE_TURN);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.abs(lx) < HOUSE_HALF.x && Math.abs(lz) < HOUSE_HALF.z;
}

const ROCK_TONES = [0x948e82, 0x857f74, 0xa19a8c, 0x7a756b];
const MOSS = new THREE.Color(0xb5a77a);

/** A five- or six-sided rock column with a slanted, mossy top. */
function rockColumn(
  rand: () => number,
  radius: number,
  height: number,
): THREE.BufferGeometry {
  const sides = rand() > 0.5 ? 5 : 6;
  const geometry = new THREE.CylinderGeometry(
    radius * (0.78 + rand() * 0.15),
    radius,
    height,
    sides,
    2,
  );
  geometry.translate(0, height / 2, 0);
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  const tiltX = (rand() - 0.5) * 0.5;
  const tiltZ = (rand() - 0.5) * 0.5;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) > height - 0.01) {
      pos.setY(i, pos.getY(i) + pos.getX(i) * tiltX + pos.getZ(i) * tiltZ);
    }
  }
  jitter(geometry, rand, radius * 0.22);
  const flatGeo = geometry.toNonIndexed();
  geometry.dispose();
  flatGeo.computeVertexNormals();
  const tone = new THREE.Color(ROCK_TONES[Math.floor(rand() * 4)]);
  const normals = flatGeo.getAttribute("normal") as THREE.BufferAttribute;
  const colors = new Float32Array(normals.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < normals.count; i++) {
    // Upward faces catch moss and sun; side faces stay bare rock.
    const up = normals.getY(i);
    c.copy(tone).lerp(MOSS, up > 0.75 ? 0.6 : 0);
    c.multiplyScalar(0.92 + rand() * 0.12);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  flatGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  return flatGeo;
}

function addCliffs(batch: Batch, rock: THREE.Material, line: StairLine) {
  const rand = seeded(7);
  // Three stepped rings: low outer ledges, a middle band, the tall cliff edge.
  const rings = [
    { inset: -0.2, count: 38, min: 0.4, max: 1.4, size: [0.8, 1.3] },
    { inset: 0.9, count: 32, min: 1.5, max: 2.5, size: [0.9, 1.3] },
    { inset: 1.85, count: 28, min: 2.55, max: 3.05, size: [0.95, 1.35] },
  ] as const;
  rings.forEach((ring) => {
    for (let i = 0; i < ring.count; i++) {
      const theta = (i / ring.count) * Math.PI * 2 + (rand() - 0.5) * 0.12;
      const r = islandRadius(theta) - ring.inset + (rand() - 0.5) * 0.5;
      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      let top = ring.min + rand() * (ring.max - ring.min);
      const clearance = stairClearance(x, z, line);
      if (clearance !== null) top = Math.min(top, clearance - 0.35);
      if (top < 0.2) continue;
      const radius = ring.size[0] + rand() * (ring.size[1] - ring.size[0]);
      const base = -1.6;
      batch.add(
        rockColumn(rand, radius, top - base),
        rock,
        transform([x, base, z], [0, rand() * Math.PI, 0]),
      );
    }
  });
  // Solid core so no gaps show between the columns.
  const shape = new THREE.Shape();
  for (let i = 0; i <= 48; i++) {
    const theta = (i / 48) * Math.PI * 2;
    const r = islandRadius(theta) - 2.1;
    const x = Math.cos(theta) * r;
    const y = Math.sin(theta) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const core = new THREE.ExtrudeGeometry(shape, {
    depth: PLATEAU_Y + 1.5,
    bevelEnabled: false,
  });
  const coreColors = new Float32Array(
    core.getAttribute("position").count * 3,
  ).fill(0.42);
  core.setAttribute("color", new THREE.BufferAttribute(coreColors, 3));
  batch.add(
    core,
    rock,
    transform([0, PLATEAU_Y - 0.05, 0], [Math.PI / 2, 0, 0]),
  );

  // Boulders tumbled into the surf.
  for (let i = 0; i < 30; i++) {
    const theta = rand() * Math.PI * 2;
    const r = islandRadius(theta) + 0.4 + rand() * 1.9;
    const size = 0.3 + rand() * 0.75;
    const g = new THREE.DodecahedronGeometry(size, 0);
    jitter(g, rand, size * 0.3);
    const flatGeo = g.toNonIndexed();
    g.dispose();
    const tone = new THREE.Color(ROCK_TONES[i % 4]).multiplyScalar(0.85);
    const colors = new Float32Array(flatGeo.getAttribute("position").count * 3);
    for (let v = 0; v < colors.length; v += 3)
      colors.set([tone.r, tone.g, tone.b], v);
    flatGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    batch.add(
      flatGeo,
      rock,
      transform(
        [Math.cos(theta) * r, -0.35 + rand() * 0.3, Math.sin(theta) * r],
        [rand() * 3, rand() * 3, rand() * 3],
        [1, 0.55 + rand() * 0.3, 1],
      ),
    );
  }
}

function addPlateau(batch: Batch, grass: THREE.Material, soil: THREE.Material) {
  const rand = seeded(11);
  const shape = new THREE.Shape();
  for (let i = 0; i <= 64; i++) {
    const theta = (i / 64) * Math.PI * 2;
    const r = islandRadius(theta) - 1.45 + (rand() - 0.5) * 0.25;
    const x = Math.cos(theta) * r;
    const y = Math.sin(theta) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  const top = new THREE.ExtrudeGeometry(shape, {
    depth: 0.32,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.25,
    bevelSegments: 1,
  });
  batch.add(
    top,
    grass,
    transform([0, PLATEAU_Y + 0.12, 0], [Math.PI / 2, 0, 0]),
  );
  const under = new THREE.ExtrudeGeometry(shape, {
    depth: 0.4,
    bevelEnabled: false,
  });
  batch.add(
    under,
    soil,
    transform([0, PLATEAU_Y - 0.1, 0], [Math.PI / 2, 0, 0]),
  );
}

const TUFT_TONES = [0xc8b46a, 0xb3a157, 0x9d9550, 0xd8c983, 0x8c8a4c];

/** Clumps of dry coastal grass, drawn in one instanced call. */
function buildTufts(line: StairLine): THREE.InstancedMesh {
  const rand = seeded(23);
  const blades: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 5; i++) {
    const blade = new THREE.ConeGeometry(0.05, 0.55 + (i % 3) * 0.12, 3);
    blade.translate(0, 0.27, 0);
    const lean = (i / 5) * Math.PI * 2;
    blade.applyMatrix4(
      transform(
        [Math.cos(lean) * 0.06, 0, Math.sin(lean) * 0.06],
        [Math.sin(lean) * 0.35, 0, Math.cos(lean) * 0.35],
      ),
    );
    blades.push(blade.toNonIndexed());
    blade.dispose();
  }
  const tuft = mergeGeometries(blades, false);
  blades.forEach((b) => b.dispose());
  const material = new THREE.MeshStandardMaterial({
    roughness: 1,
    flatShading: true,
  });
  const spots: THREE.Matrix4[] = [];
  let guard = 0;
  while (spots.length < 520 && guard < 6000) {
    guard += 1;
    const x = (rand() - 0.5) * 15;
    const z = (rand() - 0.5) * 15;
    if (!onPlateau(x, z) || nearBuildings(x, z)) continue;
    if (
      stairClearance(x, z, line) !== null &&
      Math.hypot(x - line.top.x, z - line.top.z) < 1
    )
      continue;
    const s = 0.55 + rand() * 0.9;
    spots.push(
      transform(
        [x, PLATEAU_Y + 0.18, z],
        [(rand() - 0.5) * 0.3, rand() * Math.PI, (rand() - 0.5) * 0.3],
        [s, s * (0.8 + rand() * 0.5), s],
      ),
    );
  }
  // Grass on the rock ledges, so the cliff looks weathered rather than cut.
  for (let i = 0; i < 90; i++) {
    const theta = rand() * Math.PI * 2;
    const r = islandRadius(theta) - 1.3 - rand() * 0.3;
    const s = 0.5 + rand() * 0.6;
    spots.push(
      transform(
        [Math.cos(theta) * r, PLATEAU_Y + 0.15, Math.sin(theta) * r],
        [(rand() - 0.5) * 0.6, rand() * Math.PI, (rand() - 0.5) * 0.6],
        [s, s, s],
      ),
    );
  }
  const mesh = new THREE.InstancedMesh(tuft, material, spots.length);
  const color = new THREE.Color();
  spots.forEach((m, i) => {
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(
      i,
      color.set(TUFT_TONES[Math.floor(rand() * TUFT_TONES.length)]),
    );
  });
  mesh.receiveShadow = true;
  return mesh;
}

function addFence(
  batch: Batch,
  wood: THREE.Material,
  rand: () => number,
  from: number,
  to: number,
) {
  const posts: THREE.Vector3[] = [];
  const steps = Math.max(2, Math.round(Math.abs(to - from) * 6));
  for (let i = 0; i <= steps; i++) {
    const theta = from + ((to - from) * i) / steps;
    const r = islandRadius(theta) - 2.05;
    posts.push(
      new THREE.Vector3(
        Math.cos(theta) * r,
        PLATEAU_Y + 0.4,
        Math.sin(theta) * r,
      ),
    );
  }
  posts.forEach((p) => {
    batch.add(
      new THREE.BoxGeometry(0.1, 0.85, 0.1),
      wood,
      transform(
        [p.x, p.y + 0.2, p.z],
        [(rand() - 0.5) * 0.12, rand(), (rand() - 0.5) * 0.12],
      ),
    );
  });
  for (let i = 0; i < posts.length - 1; i++) {
    [0.3, 0.55].forEach((h) => {
      const a = posts[i].clone().setY(posts[i].y + h);
      const b = posts[i + 1]
        .clone()
        .setY(posts[i + 1].y + h + (rand() - 0.5) * 0.05);
      const { geometry, matrix } = beamBetween(a, b, 0.06, 0.07);
      batch.add(geometry, wood, matrix);
    });
  }
}

function addStairAndJetty(
  batch: Batch,
  wood: THREE.Material,
  dark: THREE.Material,
  line: StairLine,
) {
  const steps = 16;
  const width = 0.95;
  const run = new THREE.Vector3().subVectors(line.bottom, line.top);
  const yaw = Math.atan2(line.out.x, line.out.z);
  for (let i = 0; i < steps; i++) {
    const k = (i + 0.5) / steps;
    const p = line.top.clone().addScaledVector(run, k);
    batch.add(
      new THREE.BoxGeometry(width, 0.08, 0.28),
      wood,
      transform([p.x, p.y, p.z], [0, yaw, 0]),
    );
  }
  // Stringers each side, then posts and a handrail on the open side.
  [-1, 1].forEach((side) => {
    const off = line.side.clone().multiplyScalar((width / 2 + 0.05) * side);
    const a = line.top
      .clone()
      .add(off)
      .setY(line.top.y - 0.05);
    const b = line.bottom
      .clone()
      .add(off)
      .setY(line.bottom.y - 0.15);
    const stringer = beamBetween(a, b, 0.08, 0.18);
    batch.add(stringer.geometry, dark, stringer.matrix);
    const posts: THREE.Vector3[] = [];
    for (let i = 0; i <= 4; i++) {
      const p = a.clone().lerp(b, i / 4);
      posts.push(p);
      batch.add(
        new THREE.BoxGeometry(0.07, 0.85, 0.07),
        wood,
        transform([p.x, p.y + 0.45, p.z]),
      );
    }
    const rail = beamBetween(
      posts[0].clone().setY(posts[0].y + 0.85),
      posts[4].clone().setY(posts[4].y + 0.85),
      0.06,
      0.06,
    );
    batch.add(rail.geometry, wood, rail.matrix);
  });

  // Jetty: planks on two bearers, standing on piles in the water.
  const start = line.bottom.clone();
  const length = 3;
  const deckY = STAIR_BOTTOM_Y - 0.08;
  for (let i = 0; i < 12; i++) {
    const p = start.clone().addScaledVector(line.out, 0.15 + (i / 12) * length);
    batch.add(
      new THREE.BoxGeometry(1.5, 0.07, 0.22),
      wood,
      transform([p.x, deckY, p.z], [0, yaw, (i % 3) * 0.01]),
    );
  }
  [-0.6, 0.6].forEach((s) => {
    const a = start
      .clone()
      .addScaledVector(line.side, s)
      .setY(deckY - 0.1);
    const b = a.clone().addScaledVector(line.out, length + 0.1);
    const bearer = beamBetween(a, b, 0.1, 0.12);
    batch.add(bearer.geometry, dark, bearer.matrix);
    [0.3, length * 0.5, length].forEach((d) => {
      const p = a.clone().addScaledVector(line.out, d);
      batch.add(
        new THREE.CylinderGeometry(0.09, 0.1, 2.2, 6),
        dark,
        transform([p.x, deckY - 1.1, p.z]),
      );
    });
  });
}

/** The rocky island with its plateau, grass, fences, stair and jetty. */
export function buildIsland(): THREE.Group {
  const batch = new Batch();
  const rock = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    flatShading: true,
  });
  const grass = flat(0xb1a35f);
  const soil = flat(0x6f6143);
  const wood = flat(0x8d6c4a);
  const darkWood = flat(0x5e4630);
  const line = stairLine();
  addCliffs(batch, rock, line);
  addPlateau(batch, grass, soil);
  const rand = seeded(41);
  addFence(batch, wood, rand, 1.55, 2.5);
  addFence(batch, wood, rand, 3.4, 4.1);
  addFence(batch, wood, rand, -1.25, -0.45);
  addStairAndJetty(batch, wood, darkWood, line);
  const group = batch.build("island");
  group.add(buildTufts(line));
  return group;
}
