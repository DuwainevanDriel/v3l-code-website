import * as THREE from "three";

/** Small seeded generator so the island looks the same on every load. */
export function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

function flat(color: number, roughness = 0.9) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    flatShading: true,
  });
}

export function buildIsland(): THREE.Group {
  const group = new THREE.Group();
  const rand = seeded(7);
  const rock = flat(0x77736a);
  const rockLight = flat(0x8a857a);
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + rand() * 0.3;
    const dist = 3 + rand() * 3.2;
    const mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.4 + rand() * 1.6, 0),
      i % 3 === 0 ? rockLight : rock,
    );
    mesh.position.set(
      Math.cos(angle) * dist,
      -0.6 + rand() * 1.6,
      Math.sin(angle) * dist,
    );
    mesh.scale.set(1, 0.8 + rand() * 1.1, 1);
    mesh.rotation.set(rand() * 3, rand() * 3, rand() * 3);
    group.add(mesh);
  }
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(4.6, 6.2, 4.5, 9, 1),
    rock,
  );
  core.position.y = 0.2;
  group.add(core);

  const grass = new THREE.Mesh(
    new THREE.CylinderGeometry(4.3, 4.6, 0.5, 9),
    flat(0x8c8a4a),
  );
  grass.position.y = 2.7;
  group.add(grass);
  const tuftMat = flat(0xb0a35a);
  for (let i = 0; i < 48; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = rand() * 4.1;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.5, 4), tuftMat);
    tuft.position.set(Math.cos(angle) * dist, 3.2, Math.sin(angle) * dist);
    tuft.rotation.set((rand() - 0.5) * 0.4, 0, (rand() - 0.5) * 0.4);
    group.add(tuft);
  }

  for (let i = 0; i < 8; i++) {
    const angle = rand() * Math.PI * 2;
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.5 + rand() * 0.8, 0),
      rock,
    );
    boulder.position.set(
      Math.cos(angle) * (7 + rand() * 2),
      -0.3,
      Math.sin(angle) * (7 + rand() * 2),
    );
    group.add(boulder);
  }

  const wood = flat(0x6b4a2f);
  const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1), wood);
  pier.position.set(6.4, 0.5, 1.5);
  group.add(pier);
  for (let i = 0; i < 9; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.12, 0.5), wood);
    step.position.set(4.4 + i * 0.22, 0.7 + i * 0.22, 1.2 - i * 0.12);
    group.add(step);
  }
  for (let i = 0; i < 10; i++) {
    const angle = -1.2 + i * 0.2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.08), wood);
    post.position.set(Math.cos(angle) * 3.9, 3.2, Math.sin(angle) * 3.9 + 0.2);
    group.add(post);
  }
  return group;
}

export interface LighthouseParts {
  group: THREE.Group;
  lampY: number;
}

export function buildLighthouse(
  windowMat: THREE.MeshStandardMaterial,
  lampMat: THREE.MeshStandardMaterial,
): LighthouseParts {
  const group = new THREE.Group();
  const white = flat(0xefe6d2, 0.8);
  const red = flat(0xb5412f, 0.8);
  const dark = flat(0x2a2f3a, 0.6);

  const radii = [2.1, 1.95, 1.8, 1.68, 1.56, 1.44, 1.34];
  const bandHeight = 1.5;
  radii.slice(0, -1).forEach((bottom, i) => {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(radii[i + 1], bottom, bandHeight, 20),
      i === 2 || i === 3 ? red : white,
    );
    band.position.y = 3 + bandHeight / 2 + i * bandHeight;
    group.add(band);
  });
  const topY = 3 + 6 * bandHeight;

  const door = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.2, 0.2),
    flat(0x5a3a22),
  );
  door.position.set(0, 3.7, 2.05);
  group.add(door);
  [5.5, 8, 10.5].forEach((y, i) => {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.55, 0.15),
      windowMat,
    );
    win.position.set(Math.sin(i * 2) * 1.75, y, Math.cos(i * 2) * 1.75);
    win.lookAt(win.position.clone().multiplyScalar(2));
    group.add(win);
  });

  const gallery = new THREE.Mesh(
    new THREE.CylinderGeometry(2.1, 1.5, 0.35, 20),
    dark,
  );
  gallery.position.y = topY + 0.17;
  group.add(gallery);
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), dark);
    post.position.set(Math.cos(angle) * 2, topY + 0.7, Math.sin(angle) * 2);
    group.add(post);
  }
  const rail = new THREE.Mesh(new THREE.TorusGeometry(2, 0.04, 6, 32), dark);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = topY + 1.05;
  group.add(rail);

  const lampY = topY + 1.4;
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1.5, 12, 1, true),
    new THREE.MeshStandardMaterial({
      color: 0xbfe0ea,
      transparent: true,
      opacity: 0.25,
      roughness: 0.1,
      side: THREE.DoubleSide,
    }),
  );
  glass.position.y = lampY;
  group.add(glass);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.5, 0.06), dark);
    bar.position.set(Math.cos(angle), lampY, Math.sin(angle));
    group.add(bar);
  }
  const lampCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 16, 12),
    lampMat,
  );
  lampCore.position.y = lampY;
  lampCore.name = "lamp";
  group.add(lampCore);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1, 12), red);
  roof.position.y = lampY + 1.25;
  group.add(roof);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), dark);
  tip.position.y = lampY + 1.85;
  group.add(tip);

  const house = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(3, 1.6, 2), flat(0xe3d6b8));
  body.position.y = 0.8;
  house.add(body);
  const houseRoof = new THREE.Mesh(new THREE.ConeGeometry(2.4, 1.1, 4), red);
  houseRoof.rotation.y = Math.PI / 4;
  houseRoof.scale.set(1.25, 1, 0.85);
  houseRoof.position.y = 2.15;
  house.add(houseRoof);
  [-0.8, 0.8].forEach((x) => {
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.55, 0.1),
      windowMat,
    );
    win.position.set(x, 0.9, 1.02);
    house.add(win);
  });
  house.position.set(-2.4, 3, 1.6);
  house.rotation.y = 0.25;
  group.add(house);

  return { group, lampY };
}

export type SkyUniforms = {
  top: THREE.IUniform<THREE.Color>;
  bottom: THREE.IUniform<THREE.Color>;
  sunDir: THREE.IUniform<THREE.Vector3>;
  glow: THREE.IUniform<number>;
  moon: THREE.IUniform<number>;
};

export function buildSky(): { mesh: THREE.Mesh; uniforms: SkyUniforms } {
  const uniforms: SkyUniforms = {
    top: { value: new THREE.Color() },
    bottom: { value: new THREE.Color() },
    sunDir: { value: new THREE.Vector3(-0.8, 0.12, -0.6).normalize() },
    glow: { value: 1 },
    moon: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms,
    vertexShader:
      "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
    fragmentShader: `
      uniform vec3 top; uniform vec3 bottom; uniform vec3 sunDir;
      uniform float glow; uniform float moon; varying vec3 vP;
      void main(){
        float t = smoothstep(-0.05, 0.6, vP.y);
        vec3 col = mix(bottom, top, t);
        float d = max(dot(normalize(vP), sunDir), 0.0);
        col += vec3(1.0, 0.82, 0.55) * pow(d, 24.0) * 0.55 * glow;
        col += vec3(1.0, 0.95, 0.8) * smoothstep(0.9985, 0.9993, d) * glow;
        col += vec3(0.85, 0.9, 1.0) * smoothstep(0.9988, 0.9994, d) * moon;
        col += vec3(0.4, 0.5, 0.7) * pow(d, 18.0) * 0.18 * moon;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  return {
    mesh: new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), material),
    uniforms,
  };
}

export function buildStars(): THREE.Points {
  const count = 700;
  const positions = new Float32Array(count * 3);
  const rand = seeded(99);
  for (let i = 0; i < count; i++) {
    const u = rand() * Math.PI * 2;
    const v = 0.08 + rand() * 0.9;
    const radius = 420;
    positions[i * 3] = Math.cos(u) * Math.sqrt(1 - v * v) * radius;
    positions[i * 3 + 1] = v * radius;
    positions[i * 3 + 2] = Math.sin(u) * Math.sqrt(1 - v * v) * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return new THREE.Points(
    geometry,
    new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.6,
      sizeAttenuation: false,
      transparent: true,
      opacity: 0,
      fog: false,
      depthWrite: false,
    }),
  );
}

export function buildShip(): THREE.Group {
  const group = new THREE.Group();
  const hull = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 0.5, 0.8),
    flat(0x5a3a22),
  );
  hull.position.y = 0.25;
  const sail = new THREE.Mesh(
    new THREE.ConeGeometry(0.7, 1.8, 3),
    flat(0xf2ecdc),
  );
  sail.position.y = 1.2;
  const lamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xffd27a }),
  );
  lamp.position.set(0, 0.45, 0);
  lamp.name = "ship-lamp";
  group.add(hull, sail, lamp);
  return group;
}

export interface BeamParts {
  pivot: THREE.Group;
  material: THREE.ShaderMaterial;
  spot: THREE.SpotLight;
}

/** Two opposite light arms that fade along their length and soften at the edges. */
export function buildBeam(lampY: number): BeamParts {
  const length = 120;
  const geometry = new THREE.ConeGeometry(7, length, 28, 1, true);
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
        float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.4);
        float fade = smoothstep(0.0, 0.04, vAlong) * pow(1.0 - vAlong, 1.3);
        gl_FragColor = vec4(color * strength * edge * fade * 2.2, 1.0);
      }`,
  });
  const pivot = new THREE.Group();
  pivot.position.set(0, lampY, 0);
  const arm = new THREE.Mesh(geometry, material);
  const twin = arm.clone();
  twin.rotation.y = Math.PI;
  pivot.add(arm, twin);
  const spot = new THREE.SpotLight(0xfff1c4, 300, 140, 0.18, 0.6, 1.2);
  spot.target.position.set(10, -6, 0);
  pivot.add(spot, spot.target);
  return { pivot, material, spot };
}
