import * as THREE from "three";
import { seeded } from "@/components/home/lighthouse/geometry";
import { ISLAND_RADIUS_GLSL } from "@/components/home/lighthouse/island";

const NOISE_GLSL = `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p){
    vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p){
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }`;

/** Where the sun (by day) and the moon (by night) sit: low, behind the island. */
export const SUN_DIR = new THREE.Vector3(-0.8, 0.19, -0.57).normalize();

export type SkyUniforms = {
  top: THREE.IUniform<THREE.Color>;
  bottom: THREE.IUniform<THREE.Color>;
  horizon: THREE.IUniform<THREE.Color>;
  sunGlow: THREE.IUniform<THREE.Color>;
  cloudLight: THREE.IUniform<THREE.Color>;
  cloudShade: THREE.IUniform<THREE.Color>;
  cloudAmount: THREE.IUniform<number>;
  sunDir: THREE.IUniform<THREE.Vector3>;
  glow: THREE.IUniform<number>;
  moon: THREE.IUniform<number>;
  time: THREE.IUniform<number>;
};

/** Gradient sky with horizon haze, a soft sun or moon, and drifting cloud streaks. */
export function buildSky(): { mesh: THREE.Mesh; uniforms: SkyUniforms } {
  const uniforms: SkyUniforms = {
    top: { value: new THREE.Color() },
    bottom: { value: new THREE.Color() },
    horizon: { value: new THREE.Color() },
    sunGlow: { value: new THREE.Color() },
    cloudLight: { value: new THREE.Color() },
    cloudShade: { value: new THREE.Color() },
    cloudAmount: { value: 1 },
    sunDir: { value: SUN_DIR.clone() },
    glow: { value: 1 },
    moon: { value: 0 },
    time: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader:
      "varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform vec3 top; uniform vec3 bottom; uniform vec3 horizon; uniform vec3 sunGlow;
      uniform vec3 cloudLight; uniform vec3 cloudShade; uniform float cloudAmount;
      uniform vec3 sunDir; uniform float glow; uniform float moon; uniform float time;
      varying vec3 vP;
      ${NOISE_GLSL}
      void main(){
        vec3 d = normalize(vP);
        float h = d.y;
        vec3 col = mix(bottom, top, pow(smoothstep(-0.02, 0.62, h), 0.75));
        col = mix(col, horizon, exp(-max(h, 0.0) * 9.0) * 0.9);
        float s = max(dot(d, normalize(sunDir)), 0.0);
        col += sunGlow * (pow(s, 5.0) * 0.32 + pow(s, 40.0) * 0.45) * glow;
        col += vec3(0.9, 0.93, 1.0) * smoothstep(0.99978, 0.99988, s) * moon;
        col += vec3(0.35, 0.45, 0.65) * pow(s, 24.0) * 0.25 * moon;
        if (h > 0.0) {
          vec2 uv = d.xz / (h + 0.08);
          float n = fbm(vec2(uv.x * 0.35 + time * 0.006, uv.y * 3.2 + time * 0.002));
          n *= 0.75 + 0.5 * fbm(vec2(uv.x * 1.4 - time * 0.01, uv.y * 7.0));
          float cover = smoothstep(0.6 - cloudAmount * 0.08, 0.95, n);
          cover *= smoothstep(0.0, 0.06, h) * (1.0 - smoothstep(0.55, 0.95, h));
          vec3 cloud = mix(cloudShade, cloudLight, smoothstep(0.55, 1.1, n));
          cloud += sunGlow * pow(s, 6.0) * 0.4 * glow;
          col = mix(col, cloud, cover * 0.6);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  });
  return {
    mesh: new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), material),
    uniforms,
  };
}

export function buildStars(): THREE.Points {
  const count = 900;
  const positions = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const rand = seeded(99);
  for (let i = 0; i < count; i++) {
    const u = rand() * Math.PI * 2;
    const v = 0.05 + rand() * 0.93;
    const radius = 520;
    positions[i * 3] = Math.cos(u) * Math.sqrt(1 - v * v) * radius;
    positions[i * 3 + 1] = v * radius;
    positions[i * 3 + 2] = Math.sin(u) * Math.sqrt(1 - v * v) * radius;
    sizes[i] = rand();
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.5,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    }),
  );
}

/** Low ranges of hills on the horizon, as layered silhouettes. */
export function buildHills(): {
  group: THREE.Group;
  near: THREE.MeshBasicMaterial;
  far: THREE.MeshBasicMaterial;
} {
  const near = new THREE.MeshBasicMaterial({
    fog: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const far = new THREE.MeshBasicMaterial({
    fog: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const group = new THREE.Group();
  const rand = seeded(17);
  const ranges = [
    { from: -2.75, to: -1.2, dist: 330, height: 15, mat: far },
    { from: -1.35, to: -0.55, dist: 300, height: 11, mat: near },
    { from: -2.35, to: -1.75, dist: 280, height: 9, mat: near },
    { from: 0.4, to: 1.5, dist: 340, height: 13, mat: far },
    { from: 2.1, to: 3.3, dist: 310, height: 10, mat: near },
    { from: 3.9, to: 4.6, dist: 335, height: 17, mat: far },
  ];
  ranges.forEach(({ from, to, dist, height, mat }) => {
    const segs = 90;
    const verts: number[] = [];
    const phase = rand() * 10;
    const tops: number[] = [];
    for (let i = 0; i <= segs; i++) {
      const k = i / segs;
      const envelope = Math.sin(Math.PI * k) ** 0.6;
      const ridge =
        0.55 +
        0.3 * Math.sin(k * 7 + phase) +
        0.15 * Math.sin(k * 19 + phase * 2) +
        0.06 * Math.sin(k * 53 + phase);
      tops.push(Math.max(0, envelope * ridge * height));
    }
    for (let i = 0; i < segs; i++) {
      const a0 = from + ((to - from) * i) / segs;
      const a1 = from + ((to - from) * (i + 1)) / segs;
      const p = (a: number, y: number) => [
        Math.cos(a) * dist,
        y,
        Math.sin(a) * dist,
      ];
      verts.push(
        ...p(a0, -2),
        ...p(a1, -2),
        ...p(a1, tops[i + 1]),
        ...p(a0, -2),
        ...p(a1, tops[i + 1]),
        ...p(a0, tops[i]),
      );
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(verts), 3),
    );
    group.add(new THREE.Mesh(geometry, mat));
  });
  return { group, near, far };
}

export type OceanUniforms = {
  time: THREE.IUniform<number>;
  deep: THREE.IUniform<THREE.Color>;
  shallow: THREE.IUniform<THREE.Color>;
  skyLow: THREE.IUniform<THREE.Color>;
  skyHigh: THREE.IUniform<THREE.Color>;
  sunDir: THREE.IUniform<THREE.Vector3>;
  sunColor: THREE.IUniform<THREE.Color>;
  sparkle: THREE.IUniform<number>;
  foam: THREE.IUniform<THREE.Color>;
  beamAngle: THREE.IUniform<number>;
  beamStrength: THREE.IUniform<number>;
  beamColor: THREE.IUniform<THREE.Color>;
  waveScale: THREE.IUniform<number>;
};

/**
 * The sea: waves move on the GPU; the surface reflects the sky, sparkles in the
 * sun, foams around the island and lights up where the beam sweeps across it.
 */
export function buildOcean(segments: number): {
  mesh: THREE.Mesh;
  uniforms: OceanUniforms;
} {
  const own: OceanUniforms = {
    time: { value: 0 },
    deep: { value: new THREE.Color() },
    shallow: { value: new THREE.Color() },
    skyLow: { value: new THREE.Color() },
    skyHigh: { value: new THREE.Color() },
    sunDir: { value: SUN_DIR.clone() },
    sunColor: { value: new THREE.Color() },
    sparkle: { value: 1 },
    foam: { value: new THREE.Color() },
    beamAngle: { value: 0 },
    beamStrength: { value: 0 },
    beamColor: { value: new THREE.Color(0xe8edf2) },
    waveScale: { value: 1 },
  };
  const material = new THREE.ShaderMaterial({
    fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
    vertexShader: `
      uniform float time; uniform float waveScale;
      varying vec3 vWorld;
      #include <fog_pars_vertex>
      float swell(vec2 p){
        return (sin(p.x * 0.11 + time * 0.8) * 0.22 + cos(p.y * 0.14 + time * 0.65) * 0.18
          + sin((p.x + p.y) * 0.3 + time * 1.4) * 0.06) * waveScale;
      }
      void main(){
        vec4 w = modelMatrix * vec4(position, 1.0);
        w.y += swell(w.xz);
        vWorld = w.xyz;
        vec4 mvPosition = viewMatrix * w;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float time; uniform float waveScale;
      uniform vec3 deep; uniform vec3 shallow; uniform vec3 skyLow; uniform vec3 skyHigh;
      uniform vec3 sunDir; uniform vec3 sunColor; uniform float sparkle; uniform vec3 foam;
      uniform float beamAngle; uniform float beamStrength; uniform vec3 beamColor;
      varying vec3 vWorld;
      #include <common>
      #include <fog_pars_fragment>
      ${NOISE_GLSL}
      ${ISLAND_RADIUS_GLSL}
      vec2 ripple(vec2 p, vec2 dir, float freq, float amp, float speed){
        float ph = dot(dir, p) * freq + time * speed;
        return dir * freq * amp * cos(ph);
      }
      void main(){
        vec2 p = vWorld.xz;
        vec2 g = vec2(
          cos(p.x * 0.11 + time * 0.8) * 0.22 * 0.11 + cos((p.x + p.y) * 0.3 + time * 1.4) * 0.06 * 0.3,
          -sin(p.y * 0.14 + time * 0.65) * 0.18 * 0.14 + cos((p.x + p.y) * 0.3 + time * 1.4) * 0.06 * 0.3
        ) * waveScale;
        g += ripple(p, normalize(vec2(1.0, 0.3)), 1.7, 0.016, 1.9);
        g += ripple(p, normalize(vec2(-0.4, 1.0)), 2.3, 0.013, 2.3);
        g += ripple(p, normalize(vec2(0.8, -0.7)), 3.9, 0.008, 3.1);
        g += ripple(p, normalize(vec2(-1.0, -0.2)), 6.1, 0.005, 4.2);
        g += (vec2(noise(p * 1.3 + time * 0.3), noise(p * 1.3 - time * 0.25 + 9.0)) - 0.5) * 0.06;
        float dist = length(cameraPosition - vWorld);
        g *= mix(1.0, 0.12, smoothstep(20.0, 160.0, dist));
        vec3 N = normalize(vec3(-g.x, 1.0, -g.y));
        vec3 V = normalize(cameraPosition - vWorld);
        float fres = 0.02 + 0.98 * pow(1.0 - max(dot(N, V), 0.0), 5.0);

        float theta = atan(p.y, p.x);
        float edge = length(p) - islandRadius(theta);
        vec3 water = mix(deep, shallow, (1.0 - smoothstep(0.0, 9.0, edge)) * 0.7);

        vec3 R = reflect(-V, N);
        vec3 sky = mix(skyLow, skyHigh, smoothstep(0.0, 0.45, R.y));
        vec3 col = mix(water, sky, clamp(fres, 0.0, 1.0) * 0.6);

        vec3 L = normalize(sunDir);
        float sd = max(dot(R, L), 0.0);
        col += sunColor * (pow(sd, 600.0) * 1.6 + pow(sd, 30.0) * 0.08) * sparkle;

        float bearing = atan(-vWorld.z, vWorld.x);
        float diff = mod(bearing - beamAngle, PI);
        diff = min(diff, PI - diff);
        float r = length(p);
        float wedge = smoothstep(0.2, 0.0, diff) * smoothstep(4.0, 14.0, r) * exp(-r / 70.0);
        col += beamColor * beamStrength * wedge * (0.55 + 0.45 * fres);

        float surf = (1.0 - smoothstep(0.0, 2.8, edge)) * smoothstep(-0.6, 0.2, edge);
        float lace = noise(p * 2.2 + vec2(time * 0.35, -time * 0.25));
        surf *= smoothstep(0.35, 0.75, lace + 0.35 * sin(edge * 5.0 - time * 1.8));
        col = mix(col, foam, surf * 0.75);

        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  Object.assign(material.uniforms, own);
  const geometry = new THREE.PlaneGeometry(1100, 1100, segments, segments);
  geometry.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = -0.2;
  mesh.frustumCulled = false;
  return { mesh, uniforms: own };
}

interface Bird {
  pivot: THREE.Group;
  left: THREE.Mesh;
  right: THREE.Mesh;
  speed: number;
  phase: number;
}

/** A loose flock of gulls gliding in wide circles. */
export function buildBirds(): {
  group: THREE.Group;
  material: THREE.MeshBasicMaterial;
  update: (t: number) => void;
} {
  const rand = seeded(61);
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({
    color: 0x3b3a3f,
    side: THREE.DoubleSide,
    transparent: true,
  });
  const wing = new THREE.BufferGeometry();
  wing.setAttribute(
    "position",
    new THREE.BufferAttribute(
      new Float32Array([
        0, 0, -0.12, 0, 0, 0.14, 0.9, 0.05, -0.05, 0.9, 0.05, -0.05, 0, 0, 0.14,
        0.45, 0, 0.12,
      ]),
      3,
    ),
  );
  wing.computeVertexNormals();
  const birds: Bird[] = [];
  for (let i = 0; i < 9; i++) {
    const pivot = new THREE.Group();
    const body = new THREE.Group();
    const left = new THREE.Mesh(wing, material);
    const right = new THREE.Mesh(wing, material);
    right.scale.x = -1;
    body.add(left, right);
    const radius = 32 + rand() * 40;
    body.position.set(radius, 16 + rand() * 12, 0);
    body.rotation.y = Math.PI;
    body.scale.setScalar(0.8 + rand() * 0.4);
    pivot.add(body);
    pivot.position.set(-70 + rand() * 30, 0, -90 + rand() * 30);
    group.add(pivot);
    birds.push({
      pivot,
      left,
      right,
      speed: (0.05 + rand() * 0.04) * (i % 3 === 0 ? -1 : 1),
      phase: rand() * Math.PI * 2,
    });
  }
  const update = (t: number) => {
    birds.forEach((b) => {
      b.pivot.rotation.y = b.phase + t * b.speed;
      // Flap for a while, then glide.
      const flapping = Math.sin(t * 0.4 + b.phase) > -0.2;
      const flap = flapping ? Math.sin(t * 7 + b.phase * 3) * 0.55 : 0.08;
      b.left.rotation.z = flap;
      b.right.rotation.z = -flap;
    });
  };
  return { group, material, update };
}
