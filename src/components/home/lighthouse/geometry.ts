import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Small seeded generator so the scene looks the same on every load. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

export type Vec3 = readonly [number, number, number];

const position = new THREE.Vector3();
const quaternion = new THREE.Quaternion();
const euler = new THREE.Euler();
const scale = new THREE.Vector3();

/** Builds a transform from position, Euler rotation (XYZ) and scale. */
export function transform(
  p: Vec3,
  r: Vec3 = [0, 0, 0],
  s: Vec3 = [1, 1, 1],
): THREE.Matrix4 {
  return new THREE.Matrix4().compose(
    position.set(...p),
    quaternion.setFromEuler(euler.set(...r)),
    scale.set(...s),
  );
}

/** Same as {@link transform} but applied after a parent transform. */
export function child(
  parent: THREE.Matrix4,
  p: Vec3,
  r: Vec3 = [0, 0, 0],
  s: Vec3 = [1, 1, 1],
): THREE.Matrix4 {
  return parent.clone().multiply(transform(p, r, s));
}

/**
 * Collects many small parts per material and merges them into one mesh per
 * material, so a detailed model still costs only a handful of draw calls.
 */
export class Batch {
  private readonly parts = new Map<THREE.Material, THREE.BufferGeometry[]>();

  add(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    matrix: THREE.Matrix4,
  ): void {
    const prepared = geometry.index ? geometry.toNonIndexed() : geometry;
    if (prepared !== geometry) geometry.dispose();
    prepared.applyMatrix4(matrix);
    if (!prepared.getAttribute("uv")) {
      const count = prepared.getAttribute("position").count;
      prepared.setAttribute(
        "uv",
        new THREE.BufferAttribute(new Float32Array(count * 2), 2),
      );
    }
    const list = this.parts.get(material) ?? [];
    list.push(prepared);
    this.parts.set(material, list);
  }

  build(name?: string): THREE.Group {
    const group = new THREE.Group();
    if (name) group.name = name;
    this.parts.forEach((geometries, material) => {
      const merged = mergeGeometries(geometries, false);
      geometries.forEach((g) => g.dispose());
      if (!merged) return;
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    });
    this.parts.clear();
    return group;
  }
}

/** Faceted, matte material: the look of the whole scene. */
export function flat(
  color: number,
  options: { roughness?: number; smooth?: boolean } = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.9,
    flatShading: !options.smooth,
  });
}

/** Moves every vertex by a small seeded amount, for hand-made irregularity. */
export function jitter(
  geometry: THREE.BufferGeometry,
  rand: () => number,
  amount: number,
): THREE.BufferGeometry {
  const pos = geometry.getAttribute("position") as THREE.BufferAttribute;
  // Shared corners must move together or the mesh opens up: key by position.
  const moved = new Map<string, Vec3>();
  for (let i = 0; i < pos.count; i++) {
    const key = `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
    let offset = moved.get(key);
    if (!offset) {
      offset = [
        (rand() - 0.5) * amount,
        (rand() - 0.5) * amount,
        (rand() - 0.5) * amount,
      ];
      moved.set(key, offset);
    }
    pos.setXYZ(
      i,
      pos.getX(i) + offset[0],
      pos.getY(i) + offset[1],
      pos.getZ(i) + offset[2],
    );
  }
  geometry.computeVertexNormals();
  return geometry;
}

/** A box stretched between two points, e.g. a rail, stringer or beam. */
export function beamBetween(
  a: THREE.Vector3,
  b: THREE.Vector3,
  width: number,
  height: number,
): { geometry: THREE.BufferGeometry; matrix: THREE.Matrix4 } {
  const dir = new THREE.Vector3().subVectors(b, a);
  const length = dir.length();
  const geometry = new THREE.BoxGeometry(width, height, length);
  const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
  const look = new THREE.Matrix4().lookAt(mid, b, new THREE.Vector3(0, 1, 0));
  const matrix = new THREE.Matrix4()
    .makeTranslation(mid.x, mid.y, mid.z)
    .multiply(new THREE.Matrix4().extractRotation(look));
  return { geometry, matrix };
}
