import * as THREE from "three";
import { Batch, flat, transform } from "@/components/home/lighthouse/geometry";

/** A small fishing boat: shaped hull, cabin, mast and sail, with a lamp the beam can catch. */
export function buildShip(): THREE.Group {
  const batch = new Batch();
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.25, 0.55);
  hullShape.lineTo(1.45, 0.62);
  hullShape.quadraticCurveTo(1.15, 0.1, 0.7, -0.05);
  hullShape.lineTo(-1.0, -0.05);
  hullShape.quadraticCurveTo(-1.3, 0.2, -1.25, 0.55);
  const hull = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.8,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 1,
  });
  hull.translate(0, 0, -0.4);
  batch.add(hull, flat(0x7a3b2c), transform([0, 0, 0]));
  batch.add(
    new THREE.BoxGeometry(2.6, 0.08, 0.98),
    flat(0xe9e0cc),
    transform([0.1, 0.62, 0]),
  );
  batch.add(
    new THREE.BoxGeometry(0.7, 0.5, 0.6),
    flat(0xe9e0cc),
    transform([-0.6, 0.9, 0]),
  );
  batch.add(
    new THREE.BoxGeometry(0.82, 0.07, 0.72),
    flat(0x2f4f5e),
    transform([-0.6, 1.18, 0]),
  );
  batch.add(
    new THREE.CylinderGeometry(0.035, 0.045, 2.2, 6),
    flat(0x5b4330),
    transform([0.35, 1.7, 0]),
  );
  const sailShape = new THREE.Shape();
  sailShape.moveTo(0, 0);
  sailShape.lineTo(0, 1.75);
  sailShape.lineTo(1.0, 0.05);
  sailShape.closePath();
  const sailMat = new THREE.MeshStandardMaterial({
    color: 0xf1e9d6,
    roughness: 0.9,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  batch.add(
    new THREE.ShapeGeometry(sailShape),
    sailMat,
    transform([0.4, 0.8, 0]),
  );
  const group = batch.build("ship");
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd27a }),
  );
  lamp.position.set(0.35, 2.85, 0);
  lamp.name = "ship-lamp";
  group.add(lamp);
  return group;
}

export interface BeamParts {
  pivot: THREE.Group;
  material: THREE.ShaderMaterial;
  spot: THREE.SpotLight;
}

/** Two opposite light arms that fade along their length and soften at the edges. */
export function buildBeam(lampY: number, x = 0, z = 0): BeamParts {
  const length = 120;
  const geometry = new THREE.ConeGeometry(8, length, 72, 1, true);
  geometry.translate(0, -length / 2, 0);
  geometry.rotateZ(Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      color: { value: new THREE.Color(0xfff1c4) },
      strength: { value: 0.3 },
      length: { value: length },
    },
    vertexShader: `
      varying float vAlong; varying vec3 vN; varying vec3 vV; uniform float length;
      void main(){
        vAlong = clamp(position.x / length, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 color; uniform float strength; varying float vAlong; varying vec3 vN; varying vec3 vV;
      void main(){
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 2.4);
        float fade = smoothstep(0.0, 0.03, vAlong) * pow(1.0 - vAlong, 1.6);
        gl_FragColor = vec4(color * strength * edge * fade * 2.2, 1.0);
      }`,
  });
  const pivot = new THREE.Group();
  pivot.position.set(x, lampY, z);
  const arm = new THREE.Mesh(geometry, material);
  const twin = arm.clone();
  twin.rotation.y = Math.PI;
  pivot.add(arm, twin);
  const spot = new THREE.SpotLight(0xfff1c4, 300, 140, 0.18, 0.6, 1.2);
  spot.target.position.set(10, -6, 0);
  pivot.add(spot, spot.target);
  return { pivot, material, spot };
}
