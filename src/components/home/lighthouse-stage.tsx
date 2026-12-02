"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { HERO_ART_LABEL } from "@/components/home/hero-poster";
import {
  buildBeam,
  buildIsland,
  buildLighthouse,
  buildShip,
  buildSky,
  buildStars,
  seeded,
} from "@/components/home/lighthouse/builders";
import { PALETTES, mix } from "@/components/home/lighthouse/palette";
import { MIN_MEDIAN_FPS, medianFps, type HeroTier } from "@/lib/hero-3d";
import { readTheme, type Theme } from "@/lib/theme";

const FPS_SAMPLE = 60;
/** Skip the first frames: shader compilation makes them slow on every device. */
const FPS_WARMUP = 20;
const BASE_SWEEP = 0.55;
const BOOST_SWEEP = 1.6;
const BOOST_SECONDS = 4;
/** On wide screens the island sits right of centre so the headline has room. */
const WIDE_PX = 1024;
const WIDE_SHIFT = 0.2;

interface ShipState {
  mesh: THREE.Group;
  lamp: THREE.Object3D;
  angle: number;
  radius: number;
  speed: number;
  guided: boolean;
}

export interface LighthouseStageProps {
  tier: Exclude<HeroTier, "poster">;
  onReady: () => void;
  onDowngrade: () => void;
  onFail: () => void;
}

export default function LighthouseStage({
  tier,
  onReady,
  onDowngrade,
  onFail,
}: LighthouseStageProps) {
  const mount = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState(0);
  const callbacks = useRef({ onReady, onDowngrade, onFail });

  useEffect(() => {
    callbacks.current = { onReady, onDowngrade, onFail };
  });

  useEffect(() => {
    const host = mount.current;
    if (!host) return undefined;
    const full = tier === "full";
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const renderer = new THREE.WebGLRenderer({
      antialias: full,
      alpha: false,
      powerPreference: "high-performance",
      stencil: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, full ? 1.5 : 1));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);
    const canvas = renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(0xffffff, 0.01);
    scene.fog = fog;
    const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1200);
    camera.position.set(22, 13, 26);

    // Scrolling must keep scrolling the page: wheel only zooms with Ctrl / ⌘ held.
    const gateZoom = (event: WheelEvent) => {
      controls.enableZoom = event.ctrlKey || event.metaKey;
    };
    canvas.addEventListener("wheel", gateZoom, { capture: true });
    const controls = new OrbitControls(camera, canvas);
    controls.target.set(0, 8, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.minDistance = 14;
    controls.maxDistance = 60;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.06;
    canvas.style.touchAction = "pan-y";

    const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x4a4a40, 1);
    const sun = new THREE.DirectionalLight(0xffffff, 2);
    sun.position.set(-30, 25, 18);
    scene.add(hemi, sun);

    const sky = buildSky();
    scene.add(sky.mesh);
    const stars = buildStars();
    scene.add(stars);

    const segments = full ? 80 : 48;
    const oceanGeo = new THREE.PlaneGeometry(400, 400, segments, segments);
    oceanGeo.rotateX(-Math.PI / 2);
    const positions = oceanGeo.attributes.position as THREE.BufferAttribute;
    const base = Float32Array.from(positions.array as Float32Array);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x3d7f98,
      roughness: 0.35,
      metalness: 0.1,
      flatShading: true,
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.y = -0.2;
    scene.add(ocean);

    const hillMat = new THREE.MeshBasicMaterial({ color: 0x8e8a9e });
    (
      [
        [-120, -160, 40, 14],
        [150, -120, 55, 12],
        [10, -230, 70, 10],
      ] as const
    ).forEach(([x, z, w, h]) => {
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(w, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        hillMat,
      );
      hill.scale.set(2, h / w, 1);
      hill.position.set(x, -1, z);
      scene.add(hill);
    });

    scene.add(buildIsland());
    const windowMat = new THREE.MeshStandardMaterial({
      color: 0x6b7b86,
      emissive: 0xffc46b,
      emissiveIntensity: 0,
    });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfff2c0,
      emissive: 0xffe9a8,
      emissiveIntensity: 1,
    });
    const { group: lighthouse, lampY } = buildLighthouse(windowMat, lampMat);
    scene.add(lighthouse);

    const beam = buildBeam(lampY);
    const lampLight = new THREE.PointLight(0xffe2a0, 0, 40, 1.5);
    lampLight.position.set(0, lampY, 0);
    scene.add(beam.pivot, lampLight);

    const rand = seeded(31);
    const ships: ShipState[] = [0, 1, 2].map((i) => {
      const mesh = buildShip();
      scene.add(mesh);
      return {
        mesh,
        lamp: mesh.getObjectByName("ship-lamp") ?? mesh,
        angle: rand() * Math.PI * 2,
        radius: 26 + rand() * 18,
        speed: (0.015 + rand() * 0.02) * (i % 2 ? 1 : -1),
        guided: false,
      };
    });
    let guidedTotal = 0;
    let boost = 0;

    const raycaster = new THREE.Raycaster();
    let down = { x: 0, y: 0 };
    const onDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) return;
      const rect = canvas.getBoundingClientRect();
      raycaster.setFromCamera(
        new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1,
        ),
        camera,
      );
      const hit = raycaster.intersectObject(lighthouse, true)[0];
      if (hit && hit.point.y > lampY - 2.5) boost = BOOST_SECONDS;
    };
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointerup", onUp);

    const colorA = new THREE.Color();
    const colorB = new THREE.Color();
    const applyTheme = (k: number) => {
      const d = PALETTES.day;
      const n = PALETTES.night;
      const lerp = (a: number, b: number) =>
        colorA.set(a).lerp(colorB.set(b), k);
      sky.uniforms.top.value.copy(lerp(d.skyTop, n.skyTop));
      sky.uniforms.bottom.value.copy(lerp(d.skyBottom, n.skyBottom));
      sky.uniforms.glow.value = mix(d.glow, n.glow, k);
      sky.uniforms.moon.value = k;
      fog.color.copy(lerp(d.fog, n.fog));
      fog.density = mix(d.fogDensity, n.fogDensity, k);
      hemi.color.copy(lerp(d.hemiSky, n.hemiSky));
      hemi.groundColor.copy(lerp(d.hemiGround, n.hemiGround));
      hemi.intensity = mix(d.hemiIntensity, n.hemiIntensity, k);
      sun.color.copy(lerp(d.sun, n.sun));
      sun.intensity = mix(d.sunIntensity, n.sunIntensity, k);
      oceanMat.color.copy(lerp(d.water, n.water));
      hillMat.color.copy(lerp(d.hills, n.hills));
      lampMat.emissiveIntensity = mix(d.lamp, n.lamp, k);
      lampLight.intensity = mix(d.lamp, n.lamp, k) * 40;
      beam.spot.intensity = mix(60, 900, k);
      beam.material.uniforms.strength.value = mix(d.beam, n.beam, k);
      windowMat.emissiveIntensity = mix(d.windows, n.windows, k);
      (stars.material as THREE.PointsMaterial).opacity = Math.max(
        0,
        (k - 0.4) / 0.6,
      );
      renderer.toneMappingExposure = mix(d.exposure, n.exposure, k);
    };

    let theme: Theme = readTheme();
    let blend = theme === "night" ? 1 : 0;
    applyTheme(blend);
    const watcher = new MutationObserver(() => {
      theme = readTheme();
    });
    watcher.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });

    const resize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w === 0 || h === 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      if (w >= WIDE_PX) camera.setViewOffset(w, h, -w * WIDE_SHIFT, 0, w, h);
      else camera.clearViewOffset();
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    let lost = false;
    const onContextLost = (event: Event) => {
      event.preventDefault();
      lost = true;
      window.setTimeout(() => {
        if (canvas.isConnected) callbacks.current.onFail();
      }, 0);
    };
    canvas.addEventListener("webglcontextlost", onContextLost, { once: true });

    let onScreen = true;
    const io = new IntersectionObserver(
      ([entry]) => {
        onScreen = entry.intersectionRatio >= 0.05;
      },
      { threshold: [0, 0.05, 0.5] },
    );
    io.observe(host);
    let tabVisible = !document.hidden;
    const onVisibility = () => {
      tabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    const clock = new THREE.Clock();
    const deltas: number[] = [];
    let frames = 0;
    let sampled = false;
    let readyAnnounced = false;
    let sweep = 0;
    let raf = 0;

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (lost || !onScreen || !tabVisible) {
        clock.getDelta();
        return;
      }
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;

      const target = theme === "night" ? 1 : 0;
      if (blend !== target) {
        blend +=
          Math.sign(target - blend) *
          Math.min(Math.abs(target - blend), dt / 1.2);
        applyTheme(blend);
      }

      if (!reduced) {
        for (let i = 0; i < positions.count; i++) {
          const x = base[i * 3];
          const z = base[i * 3 + 2];
          positions.setY(
            i,
            Math.sin(x * 0.12 + t * 0.9) * 0.28 +
              Math.cos(z * 0.16 + t * 0.7) * 0.22 +
              Math.sin((x + z) * 0.35 + t * 1.6) * 0.07,
          );
        }
        positions.needsUpdate = true;
        oceanGeo.computeVertexNormals();
      }

      boost = Math.max(0, boost - dt);
      sweep +=
        dt * (BASE_SWEEP + (boost > 0 ? BOOST_SWEEP : 0)) * (reduced ? 0.4 : 1);
      beam.pivot.rotation.y = sweep;

      for (const ship of ships) {
        ship.angle += ship.speed * dt * 8;
        ship.mesh.position.set(
          Math.cos(ship.angle) * ship.radius,
          -0.1 + Math.sin(t * 1.3 + ship.radius) * 0.12,
          Math.sin(ship.angle) * ship.radius,
        );
        ship.mesh.rotation.y = -ship.angle + (ship.speed > 0 ? 0 : Math.PI);
        ship.mesh.rotation.z = Math.sin(t * 1.1 + ship.radius) * 0.05;
        const bearing = Math.atan2(-ship.mesh.position.z, ship.mesh.position.x);
        const wrapped = (((bearing - sweep) % Math.PI) + Math.PI) % Math.PI;
        const diff = Math.min(wrapped, Math.PI - wrapped);
        const lit = diff < 0.12;
        if (lit && !ship.guided) {
          ship.guided = true;
          guidedTotal += 1;
          setScore(guidedTotal);
        }
        if (!lit && diff > 0.4) ship.guided = false;
        ship.lamp.scale.setScalar(lit ? 2.5 : 1);
      }

      controls.update();
      renderer.render(scene, camera);

      if (!readyAnnounced) {
        readyAnnounced = true;
        callbacks.current.onReady();
      }
      if (!sampled) {
        frames += 1;
        if (frames > FPS_WARMUP) deltas.push(dt);
        if (deltas.length >= FPS_SAMPLE) {
          sampled = true;
          if (medianFps(deltas) < MIN_MEDIAN_FPS)
            callbacks.current.onDowngrade();
        }
      }
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      io.disconnect();
      watcher.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("wheel", gateZoom, { capture: true });
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      controls.dispose();
      scene.traverse((object) => {
        if (!(object instanceof THREE.Mesh || object instanceof THREE.Points))
          return;
        object.geometry.dispose();
        const materials: THREE.Material[] = Array.isArray(object.material)
          ? object.material
          : [object.material];
        materials.forEach((m) => m.dispose());
      });
      renderer.dispose();
      canvas.remove();
    };
  }, [tier]);

  return (
    <div className="absolute inset-0">
      <div
        ref={mount}
        className="absolute inset-0"
        role="img"
        aria-label={`Animation: ${HERO_ART_LABEL}`}
        style={{
          maskImage: "linear-gradient(to bottom, #000 88%, transparent)",
        }}
      />
      <p className="border-border bg-surface/75 text-text pointer-events-none absolute right-4 bottom-4 z-10 max-w-60 rounded-xl border px-4 py-2 text-sm backdrop-blur-md sm:right-8 sm:bottom-8">
        Ships guided: <span className="text-accent font-bold">{score}</span>
        <span className="text-muted block text-xs">
          Sweep the beam over a ship. Click the lamp to spin it faster. Drag to
          look around.
        </span>
      </p>
    </div>
  );
}
