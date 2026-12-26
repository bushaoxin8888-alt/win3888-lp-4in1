/* ============ 方案 D：3D 聚宝盆爆倍 · PG 爆款基因（Fortuna x100） ============ */
import * as THREE from 'three';
import {
  createStage,
  createPBRMaterials,
  makeCanvasTex,
  makeRadialTex,
  glowMat,
  createCoinFountain,
  createAmbientDust,
  shadowAll,
  clamp,
} from '../shared/three-kit.js';
import { initLandingUI } from '../shared/ui.js';
import { createCasinoAudio } from '../shared/audio.js';

const canvas = document.getElementById('gl');
const soundBtn = document.getElementById('sound');
const audio = createCasinoAudio(soundBtn, 'fortune');

const ui = initLandingUI({
  pageKey: 'fortune-pot',
  audio,
  onReset: () => resetPot(),
});

const heroGroup = new THREE.Group();
const stage = createStage(canvas, {
  fov: 35,
  fogColor: 0x1c0408,
  fogDensity: 0.022,
  exposure: 0.84,
  envIntensity: 0.35,
  hemiInt: 0.42,
  keyColor: 0xffe4ad,
  keyInt: 1.75,
  rimColor: 0xff4c5e,
  rimInt: 1.45,
  fillColor: 0xffb83c,
  fillInt: 6.5,
  burstColor: 0xffe066,
  bloomStrength: 0.28,
  bloomRadius: 0.34,
  bloomThreshold: 1.12,
  onLayout(isPortrait, aspect, camPos, lookAt) {
    if (isPortrait) {
      const dist = aspect < 0.5 ? 13.8 : 12.6;
      camPos.set(0, 1.0, dist);
      lookAt.set(0, 0.0, 0);
      heroGroup.position.set(0, -0.22, 0);
      heroGroup.scale.setScalar(0.68);
    } else {
      camPos.set(0, 1.0, 11.4);
      lookAt.set(0, 0.08, 0);
      heroGroup.position.set(1.68, -0.25, 0);
      heroGroup.scale.setScalar(0.84);
    }
  },
});

if (!stage) {
  ui.hideLoader();
  throw new Error('WebGL unavailable');
}

const { scene, world, burstLight } = stage;
world.add(heroGroup);
const M = createPBRMaterials();

/* ============ 底座红金光晕 ============ */
{
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({
      map: makeRadialTex([
        [0, '#ffae2a66'],
        [0.42, '#ff264033'],
        [1, '#0000'],
      ]),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -2.2;
  heroGroup.add(glow);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.35, 0.34, 48), M.crimson);
  plinth.position.y = -1.98;
  const plinthTrim = new THREE.Mesh(new THREE.TorusGeometry(2.08, 0.07, 12, 56), M.gold);
  plinthTrim.rotation.x = Math.PI / 2;
  plinthTrim.position.y = -1.82;
  heroGroup.add(plinth, plinthTrim);
}

/* ============ LatheGeometry 精致 3D 鎏金聚宝盆 ============ */
const potGroup = new THREE.Group();
potGroup.position.y = -0.35;
heroGroup.add(potGroup);

const potPts = [
  new THREE.Vector2(0.0, -1.3),
  new THREE.Vector2(0.92, -1.3),
  new THREE.Vector2(1.08, -1.16),
  new THREE.Vector2(0.96, -0.95),
  new THREE.Vector2(1.52, -0.45),
  new THREE.Vector2(1.66, 0.12),
  new THREE.Vector2(1.38, 0.62),
  new THREE.Vector2(1.62, 0.88),
  new THREE.Vector2(1.74, 0.96),
  new THREE.Vector2(1.62, 1.04),
  new THREE.Vector2(1.42, 0.9),
  new THREE.Vector2(1.22, 0.56),
  new THREE.Vector2(0.0, 0.5),
];
const potMesh = new THREE.Mesh(new THREE.LatheGeometry(potPts, 48), M.gold);
potGroup.add(potMesh);

// 红漆浮雕腰带
const belt = new THREE.Mesh(new THREE.TorusGeometry(1.63, 0.11, 14, 52), M.crimson);
belt.rotation.x = Math.PI / 2;
belt.position.y = 0.08;
potGroup.add(belt);

// 腰带正面发光 "FORTUNA" 圆形金印
const sealTex = makeCanvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#9c0c1c';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffdc64';
  g.lineWidth = 14;
  g.beginPath();
  g.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 94px Impact, Arial Black, sans-serif';
  g.fillStyle = '#ffe680';
  g.fillText('福', w / 2, h / 2 + 6);
});
const seal = new THREE.Mesh(
  new THREE.CircleGeometry(0.42, 32),
  new THREE.MeshBasicMaterial({ map: sealTex })
);
seal.position.set(0, 0.06, 1.82);
potGroup.add(seal);

// 两侧金环耳
[-1.68, 1.68].forEach((x) => {
  const ear = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.07, 12, 28), M.goldBright);
  ear.position.set(x, 0.22, 0);
  ear.rotation.y = Math.PI / 2;
  potGroup.add(ear);
});

// 盆内堆满立体 3D 金元宝与发光红宝石珠
const ingotShape = new THREE.Shape();
ingotShape.moveTo(-0.34, 0.08);
ingotShape.quadraticCurveTo(0, -0.2, 0.34, 0.08);
ingotShape.lineTo(0.24, 0.19);
ingotShape.quadraticCurveTo(0, 0.03, -0.24, 0.19);
ingotShape.closePath();
const ingotGeom = new THREE.ExtrudeGeometry(ingotShape, {
  depth: 0.22,
  bevelEnabled: true,
  bevelThickness: 0.04,
  bevelSize: 0.03,
  bevelSegments: 2,
});
ingotGeom.center();

const heapOffsets = [
  [0, 0.85, 0, 0.1, 0.2],
  [-0.58, 0.72, 0.32, -0.2, 0.8],
  [0.58, 0.72, 0.28, 0.25, -0.6],
  [-0.36, 0.74, -0.46, 0.15, 2.2],
  [0.42, 0.76, -0.42, -0.18, 1.4],
  [0.02, 0.7, 0.62, 0.3, 0.1],
  [-0.86, 0.64, -0.1, 0.2, 1.1],
  [0.86, 0.64, -0.12, -0.22, -1.0],
];
const heapIngots = heapOffsets.map(([x, y, z, rx, ry]) => {
  const m = new THREE.Mesh(ingotGeom, M.goldBright);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, 0);
  potGroup.add(m);
  return m;
});

const innerPoolGlow = new THREE.Mesh(
  new THREE.CircleGeometry(1.38, 36),
  glowMat(0xffd040, 0.9)
);
innerPoolGlow.rotation.x = -Math.PI / 2;
innerPoolGlow.position.y = 0.56;
potGroup.add(innerPoolGlow);

/* ============ 三层斜向交错发光倍率环（x10 / x50 / x100） ============ */
function makeBadgePlane(text, bgHex, fgHex) {
  const tex = makeCanvasTex(256, 128, (g, w, h) => {
    g.fillStyle = bgHex;
    g.beginPath();
    g.roundRect(10, 12, w - 20, h - 24, 28);
    g.fill();
    g.strokeStyle = '#ffe680';
    g.lineWidth = 8;
    g.stroke();
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'italic 900 66px Impact, Arial Black, sans-serif';
    g.fillStyle = fgHex;
    g.fillText(text, w / 2, h / 2 + 4);
  });
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.48),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthTest: false })
  );
  mesh.renderOrder = 10;
  return mesh;
}

const ringSpecs = [
  { label: 'x10', r: 2.15, tiltX: 1.18, tiltZ: 0.25, color: 0xffd24a, badgeBg: '#7a2c05', speed: 0.55 },
  { label: 'x50', r: 2.55, tiltX: 1.32, tiltZ: -0.35, color: 0xff5a3c, badgeBg: '#8c0e22', speed: -0.72 },
  { label: 'x100', r: 2.95, tiltX: 1.05, tiltZ: 0.52, color: 0xffe46b, badgeBg: '#c9122d', speed: 0.48 },
];

const rings = ringSpecs.map((spec) => {
  const pivot = new THREE.Group();
  pivot.position.y = 0.25;
  pivot.rotation.set(spec.tiltX, 0, spec.tiltZ);
  const torusMat = glowMat(spec.color, 1.05);
  const torus = new THREE.Mesh(new THREE.TorusGeometry(spec.r, 0.048, 12, 72), torusMat);
  pivot.add(torus);

  const badge = makeBadgePlane(spec.label, spec.badgeBg, '#fff7ba');
  badge.position.set(spec.r, 0, 0.12);
  badge.rotation.x = -spec.tiltX;
  pivot.add(badge);

  heroGroup.add(pivot);
  return { pivot, torus, torusMat, badge, spec, lit: false };
});

/* ============ 背景漂浮东方金红灯笼 ============ */
const lanterns = [];
function buildLantern(x, y, z, scale = 1) {
  const lg = new THREE.Group();
  lg.position.set(x, y, z);
  lg.scale.setScalar(scale);
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 18, 14),
    new THREE.MeshStandardMaterial({
      color: 0xe61c2e,
      emissive: 0xff4022,
      emissiveIntensity: 0.85,
      roughness: 0.45,
    })
  );
  body.scale.set(1, 0.82, 1);
  const capT = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.09, 14), M.gold);
  capT.position.y = 0.34;
  const capB = capT.clone();
  capB.position.y = -0.34;
  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 0.42, 8), M.goldBright);
  tassel.position.y = -0.58;
  lg.add(body, capT, capB, tassel);
  heroGroup.add(lg);
  lanterns.push({ group: lg, baseY: y, phase: Math.random() * Math.PI * 2 });
}
buildLantern(-2.9, 2.1, -2.1, 0.92);
buildLantern(2.85, 2.25, -2.2, 1.05);
buildLantern(-2.4, -0.5, -2.6, 0.72);
buildLantern(2.55, -0.2, -2.5, 0.76);

shadowAll(potGroup, true, true);

/* ============ 双喷泉：3D 金元宝瀑布 + 金币雨 ============ */
const ingots = createCoinFountain(heroGroup, { max: 110, floorY: -1.82, kind: 'ingot' });
const coins = createCoinFountain(heroGroup, { max: 160, floorY: -1.82, kind: 'coin' });
const dust = createAmbientDust(scene, 0xffd26a, 140, 9.5);

/* ============ 3 阶充能飙升状态机：x1 → x10 → x50 → x100 ============ */
let state = 'idle'; // idle | charging | bursting | won
let chargeTime = 0;
let currentTier = 0; // 0..3
let burstFlash = 0;
let modalTimer = 0;

function triggerCharge() {
  if (state !== 'idle') return;
  audio.unlock();
  audio.playClick();
  state = 'charging';
  chargeTime = 0;
  currentTier = 0;
  ui.showHint(false);
  ui.setCta('¡Subiendo multiplicador…!', true);
  ui.setStatus('Multiplicador actual: <b>x1 → ¡Cargando!</b>');
}

function resetPot() {
  clearTimeout(modalTimer);
  state = 'idle';
  chargeTime = 0;
  currentTier = 0;
  burstFlash = 0;
  burstLight.intensity = 0;
  ingots.clear();
  coins.clear();
  rings.forEach((r) => {
    r.lit = false;
    r.torusMat.color.setHex(r.spec.color).multiplyScalar(1.05);
  });
  innerPoolGlow.material.color.setHex(0xffd040).multiplyScalar(0.9);
  ui.setCta('¡Activar Bono x100!', false);
  ui.setStatus('Multiplicador actual: <b>x1</b>');
  ui.showHint(true, '👆 ¡Toca la olla dorada!');
}

ui.ctaBtn.addEventListener('click', triggerCharge);

const pickTargets = [potMesh, belt, seal, ...heapIngots];
canvas.addEventListener('pointermove', (e) => {
  const hit = stage.pick(e.clientX, e.clientY, pickTargets).length > 0;
  canvas.classList.toggle('hover', hit && state === 'idle');
  if (hit && state === 'idle') audio.playHover();
});
canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'idle') return;
  audio.unlock();
  if (stage.pick(e.clientX, e.clientY, pickTargets).length > 0) {
    triggerCharge();
  }
});

/* ============ 主循环 ============ */
let prev = performance.now();
let elapsed = 0;
ui.hideLoader();
setTimeout(() => {
  if (state === 'idle') ui.showHint(true);
}, 900);

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - prev) / 1000);
  prev = now;
  elapsed += dt;

  // 灯笼柔和起伏
  lanterns.forEach((l) => {
    l.group.position.y = l.baseY + Math.sin(elapsed * 1.3 + l.phase) * 0.14;
    l.group.rotation.y += dt * 0.3;
  });

  // 聚宝盆呼吸与缓慢自转
  if (state === 'idle') {
    potGroup.position.y = -0.35 + Math.sin(elapsed * 1.8) * 0.06;
    potGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.16;
  }

  // 三层倍率环旋转（充能/爆奖时加速高亮）
  rings.forEach((r, idx) => {
    const mult =
      state === 'bursting' || state === 'won'
        ? 3.8
        : r.lit
          ? 2.8 + idx * 0.5
          : state === 'charging'
            ? 1.9
            : 1.0;
    r.pivot.rotation.z += r.spec.speed * mult * dt;
    r.badge.lookAt(stage.camera.position);
  });

  if (state === 'charging') {
    chargeTime += dt;
    const targetTier = chargeTime >= 1.75 ? 3 : chargeTime >= 1.1 ? 2 : chargeTime >= 0.48 ? 1 : 0;
    if (targetTier > currentTier) {
      currentTier = targetTier;
      const tierLabels = ['x10', 'x50', 'x100'];
      const r = rings[currentTier - 1];
      r.lit = true;
      r.torusMat.color.setHex(0xfff08a).multiplyScalar(2.6);
      audio.playChargeStep(currentTier);
      stage.shake(0.28 + currentTier * 0.16);
      stage.punchZoom(0.25 + currentTier * 0.15);
      innerPoolGlow.material.color.setHex(0xffe066).multiplyScalar(1.3 + currentTier * 0.7);
      ui.setStatus(`🔥 Multiplicador: <b>${tierLabels[currentTier - 1]}</b>`);
      // 每升一档喷射一小波元宝
      ingots.burst(new THREE.Vector3(0, 0.55, 0), 18, {
        vx: 3.2,
        vyMin: 4.0,
        vyMax: 7.4,
        vzMin: 0.4,
        vzMax: 2.8,
      });
    }

    // 聚宝盆剧烈储能抖动
    const p = clamp(chargeTime / 2.05, 0, 1);
    potGroup.rotation.z = Math.sin(elapsed * 42) * (0.02 + p * 0.08);
    potGroup.position.y = -0.35 + Math.sin(elapsed * 30) * 0.04;

    if (chargeTime >= 2.05) {
      state = 'bursting';
      burstFlash = 1.0;
      potGroup.rotation.z = 0;
      audio.playChestBurst();
      audio.playMegaWin();
      stage.shake(1.25);
      stage.punchZoom(1.0);
      ui.setStatus('🧧 <b>¡JACKPOT x100 DESBORDADO!</b>');
      ingots.burst(new THREE.Vector3(0, 0.7, 0.1), 72, {
        vx: 4.6,
        vyMin: 5.4,
        vyMax: 10.6,
        vzMin: 0.8,
        vzMax: 4.6,
      });
      coins.burst(new THREE.Vector3(0, 0.75, 0.2), 115, {
        vx: 5.2,
        vyMin: 4.8,
        vyMax: 9.8,
        vzMin: 0.8,
        vzMax: 5.0,
      });
      modalTimer = setTimeout(() => {
        if (state === 'bursting') {
          state = 'won';
          ui.openWinModal();
        }
      }, 650);
    }
  } else if (state === 'bursting' || state === 'won') {
    potGroup.position.y = -0.35 + Math.sin(elapsed * 2.2) * 0.05;
  }

  if (burstFlash > 0) {
    burstFlash = Math.max(0, burstFlash - dt * 0.82);
    burstLight.intensity = burstFlash * 42;
  }

  ingots.update(dt);
  coins.update(dt);
  dust.update(dt, elapsed);
  stage.render(dt);
}

requestAnimationFrame(tick);
