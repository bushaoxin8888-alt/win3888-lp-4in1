/* ============ WIN3888 Three.js 共享舞台、PBR 材质与物理特效工具 ============ */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

export const rand = (a, b) => a + Math.random() * (b - a);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOutBack = (t, c = 1.70158) => 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);

export function shadowAll(obj, cast = true, receive = false) {
  obj.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
}

export function makeCanvasTex(w, h, drawFn, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

export function makeRadialTex(stops) {
  return makeCanvasTex(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    stops.forEach(([o, c]) => r.addColorStop(o, c));
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
  });
}

export const glowMat = (hex, intensity = 1.8) =>
  new THREE.MeshBasicMaterial({
    color: new THREE.Color(hex).multiplyScalar(intensity),
    toneMapped: false,
  });

export function createPBRMaterials() {
  return {
    gold: new THREE.MeshStandardMaterial({ color: 0xffc63b, metalness: 0.96, roughness: 0.2 }),
    goldBright: new THREE.MeshStandardMaterial({ color: 0xffdf6d, metalness: 0.95, roughness: 0.14 }),
    goldAntique: new THREE.MeshStandardMaterial({ color: 0xd09224, metalness: 0.9, roughness: 0.34 }),
    obsidian: new THREE.MeshStandardMaterial({ color: 0x10131d, metalness: 0.72, roughness: 0.26 }),
    obsidianDark: new THREE.MeshStandardMaterial({ color: 0x090b12, metalness: 0.65, roughness: 0.38 }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xdce2ee, metalness: 0.98, roughness: 0.16 }),
    ruby: new THREE.MeshStandardMaterial({
      color: 0xd9183b,
      metalness: 0.25,
      roughness: 0.14,
      emissive: 0x5c0614,
      emissiveIntensity: 0.55,
    }),
    emerald: new THREE.MeshStandardMaterial({
      color: 0x12c979,
      metalness: 0.3,
      roughness: 0.16,
      emissive: 0x054f30,
      emissiveIntensity: 0.5,
    }),
    amethyst: new THREE.MeshStandardMaterial({
      color: 0x5f269e,
      metalness: 0.45,
      roughness: 0.24,
      emissive: 0x22083f,
      emissiveIntensity: 0.4,
    }),
    crimson: new THREE.MeshStandardMaterial({
      color: 0x9b1122,
      metalness: 0.45,
      roughness: 0.26,
      emissive: 0x3b040b,
      emissiveIntensity: 0.42,
    }),
  };
}

export function createStage(canvas, opts = {}) {
  const isMobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: !isMobile,
      alpha: true,
      powerPreference: 'high-performance',
    });
  } catch (err) {
    console.warn('WebGL no disponible:', err);
    return null;
  }

  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = opts.exposure ?? 0.82;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  if (opts.fogColor != null) {
    scene.fog = new THREE.FogExp2(opts.fogColor, opts.fogDensity ?? 0.028);
  }
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = opts.envIntensity ?? 0.36;

  const camera = new THREE.PerspectiveCamera(opts.fov ?? 36, 1, 0.1, 120);
  const world = new THREE.Group();
  scene.add(world);

  // 基础三点布光 + 爆奖动态点光
  scene.add(new THREE.HemisphereLight(opts.hemiSky ?? 0x9bb2ff, opts.hemiGround ?? 0x422416, opts.hemiInt ?? 0.44));
  const key = new THREE.DirectionalLight(opts.keyColor ?? 0xffe6ba, opts.keyInt ?? 1.7);
  key.position.set(-5, 10, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -6, near: 1, far: 30 });
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.025;
  scene.add(key);

  const rim = new THREE.DirectionalLight(opts.rimColor ?? 0x6ea8ff, opts.rimInt ?? 1.25);
  rim.position.set(7, 5, -7);
  scene.add(rim);

  const frontFill = new THREE.PointLight(opts.fillColor ?? 0xffca66, opts.fillInt ?? 6.0, 22, 1.5);
  frontFill.position.set(0, 1.6, 5.5);
  scene.add(frontFill);

  const burstLight = new THREE.PointLight(opts.burstColor ?? 0xffd56a, 0, 22, 1.4);
  burstLight.position.set(0, 2.2, 3.2);
  scene.add(burstLight);

  // 后处理柔和泛光（严格控阈值避免冲白文字）
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(innerWidth, innerHeight),
    opts.bloomStrength ?? 0.28,
    opts.bloomRadius ?? 0.34,
    opts.bloomThreshold ?? 1.15
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  let width = 1;
  let height = 1;
  let isPortrait = false;
  let shakePower = 0;
  let zoomPunch = 0;
  let pointerX = 0;
  let pointerY = 0;

  const baseCamPos = new THREE.Vector3(0, 0.8, 9);
  const baseLookAt = new THREE.Vector3(0, 0.2, 0);

  function resize() {
    width = Math.max(1, innerWidth);
    height = Math.max(1, innerHeight);
    const aspect = width / height;
    isPortrait = aspect <= 1.1;
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    bloom.setSize(width, height);
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    if (typeof opts.onLayout === 'function') {
      opts.onLayout(isPortrait, aspect, baseCamPos, baseLookAt, camera);
    }
  }

  window.addEventListener('resize', resize);
  window.addEventListener(
    'pointermove',
    (e) => {
      pointerX = (e.clientX / Math.max(1, width)) * 2 - 1;
      pointerY = -(e.clientY / Math.max(1, height)) * 2 + 1;
    },
    { passive: true }
  );
  resize();

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(clientX, clientY, targets) {
    ndc.x = (clientX / Math.max(1, width)) * 2 - 1;
    ndc.y = -(clientY / Math.max(1, height)) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    return raycaster.intersectObjects(targets, true);
  }

  function updateCamera(dt) {
    shakePower = Math.max(0, shakePower - dt * 2.4);
    zoomPunch = Math.max(0, zoomPunch - dt * 2.2);
    const sx = shakePower ? (Math.random() * 2 - 1) * shakePower * 0.16 : 0;
    const sy = shakePower ? (Math.random() * 2 - 1) * shakePower * 0.12 : 0;
    const parallaxX = isPortrait ? pointerX * 0.12 : pointerX * 0.28;
    const parallaxY = isPortrait ? pointerY * 0.08 : pointerY * 0.16;

    camera.position.set(
      baseCamPos.x + parallaxX + sx,
      baseCamPos.y + parallaxY + sy,
      baseCamPos.z - zoomPunch * 0.8
    );
    camera.lookAt(baseLookAt.x, baseLookAt.y, baseLookAt.z);
  }

  return {
    renderer,
    scene,
    camera,
    world,
    composer,
    bloom,
    burstLight,
    frontFill,
    key,
    rim,
    isMobile,
    get isPortrait() { return isPortrait; },
    shake: (p = 1) => { shakePower = Math.max(shakePower, p); },
    punchZoom: (p = 0.8) => { zoomPunch = Math.max(zoomPunch, p); },
    pick,
    resize,
    updateCamera,
    render: (dt) => {
      updateCamera(dt);
      composer.render();
    },
  };
}

/* ============ InstancedMesh 高性能 3D 物理金币/元宝喷泉 ============ */
export function createCoinFountain(scene, opts = {}) {
  const max = opts.max ?? 220;
  const floorY = opts.floorY ?? -2.45;
  const kind = opts.kind ?? 'coin'; // 'coin' | 'ingot'

  let geom;
  let mat;
  if (kind === 'ingot') {
    // 简约立体金元宝造型（拉伸六边形舟形）
    const shape = new THREE.Shape();
    shape.moveTo(-0.24, 0.08);
    shape.quadraticCurveTo(0, -0.14, 0.24, 0.08);
    shape.lineTo(0.18, 0.14);
    shape.quadraticCurveTo(0, 0.02, -0.18, 0.14);
    shape.closePath();
    geom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 2,
    });
    geom.center();
    mat = new THREE.MeshStandardMaterial({
      color: 0xffd04a,
      metalness: 0.96,
      roughness: 0.16,
      emissive: 0x4f2600,
      emissiveIntensity: 0.22,
    });
  } else {
    geom = new THREE.CylinderGeometry(0.19, 0.19, 0.055, 20);
    geom.rotateX(Math.PI / 2);
    mat = new THREE.MeshStandardMaterial({
      color: 0xffd24c,
      metalness: 0.97,
      roughness: 0.15,
      emissive: 0x4a2400,
      emissiveIntensity: 0.2,
    });
  }

  const mesh = new THREE.InstancedMesh(geom, mat, max);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  scene.add(mesh);

  const items = Array.from({ length: max }, () => ({
    active: false,
    life: 0,
    maxLife: 4,
    p: new THREE.Vector3(0, -99, 0),
    v: new THREE.Vector3(),
    r: new THREE.Euler(),
    rv: new THREE.Vector3(),
    s: 1,
  }));

  const dummy = new THREE.Object3D();
  let cursor = 0;

  // 初始隐藏所有实例
  for (let i = 0; i < max; i++) {
    dummy.position.set(0, -99, 0);
    dummy.scale.setScalar(0.001);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;

  function burst(origin = new THREE.Vector3(0, 0, 0), count = 90, spread = {}) {
    const vxR = spread.vx ?? 4.8;
    const vyMin = spread.vyMin ?? 4.5;
    const vyMax = spread.vyMax ?? 9.5;
    const vzMin = spread.vzMin ?? 0.6;
    const vzMax = spread.vzMax ?? 4.8;
    const scaleMin = spread.scaleMin ?? 0.72;
    const scaleMax = spread.scaleMax ?? 1.2;

    for (let i = 0; i < count; i++) {
      const it = items[cursor % max];
      cursor++;
      it.active = true;
      it.life = 0;
      it.maxLife = rand(2.8, 4.6);
      it.p.set(
        origin.x + rand(-0.35, 0.35),
        origin.y + rand(-0.15, 0.25),
        origin.z + rand(-0.2, 0.3)
      );
      it.v.set(
        rand(-vxR, vxR),
        rand(vyMin, vyMax),
        rand(vzMin, vzMax)
      );
      it.r.set(rand(0, Math.PI * 2), rand(0, Math.PI * 2), rand(0, Math.PI * 2));
      it.rv.set(rand(-11, 11), rand(-13, 13), rand(-9, 9));
      it.s = rand(scaleMin, scaleMax);
    }
  }

  function clear() {
    for (let i = 0; i < max; i++) {
      items[i].active = false;
      dummy.position.set(0, -99, 0);
      dummy.scale.setScalar(0.001);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function update(dt) {
    let dirty = false;
    for (let i = 0; i < max; i++) {
      const it = items[i];
      if (!it.active) continue;
      dirty = true;
      it.life += dt;
      it.v.y -= 13.8 * dt;
      it.p.addScaledVector(it.v, dt);
      it.r.x += it.rv.x * dt;
      it.r.y += it.rv.y * dt;
      it.r.z += it.rv.z * dt;

      if (it.p.y < floorY) {
        it.p.y = floorY;
        it.v.y = Math.abs(it.v.y) * 0.44;
        it.v.x *= 0.78;
        it.v.z *= 0.78;
        it.rv.multiplyScalar(0.75);
      }

      const fade = it.life > it.maxLife - 0.7 ? clamp((it.maxLife - it.life) / 0.7, 0, 1) : 1;
      if (it.life >= it.maxLife) {
        it.active = false;
        dummy.position.set(0, -99, 0);
        dummy.scale.setScalar(0.001);
      } else {
        dummy.position.copy(it.p);
        dummy.rotation.copy(it.r);
        dummy.scale.setScalar(Math.max(0.001, it.s * fade));
      }
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    if (dirty) mesh.instanceMatrix.needsUpdate = true;
  }

  return { burst, clear, update, mesh };
}

/* ============ 氛围星尘漂浮粒子 ============ */
export function createAmbientDust(scene, color = 0xffd26a, count = 130, radius = 9) {
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = rand(-radius, radius);
    pos[i * 3 + 1] = rand(-3.5, 5.5);
    pos[i * 3 + 2] = rand(-radius * 0.9, 3.5);
    vel[i] = rand(0.18, 0.55);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.14,
    map: makeRadialTex([
      [0, '#ffffff'],
      [0.35, '#ffe79e'],
      [1, '#00000000'],
    ]),
    color,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geom, mat);
  scene.add(pts);

  return {
    points: pts,
    update(dt, t) {
      const a = geom.attributes.position.array;
      for (let i = 0; i < count; i++) {
        a[i * 3 + 1] += vel[i] * dt;
        a[i * 3] += Math.sin(t * 0.6 + i) * 0.14 * dt;
        if (a[i * 3 + 1] > 5.8) a[i * 3 + 1] = -3.4;
      }
      geom.attributes.position.needsUpdate = true;
    },
  };
}
