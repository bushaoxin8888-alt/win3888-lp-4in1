/* ============ 方案 B：3D 皇家鎏金幸运转盘（Ruleta Dorada 3D） ============ */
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
const audio = createCasinoAudio(soundBtn, 'wheel');

const ui = initLandingUI({
  pageKey: 'wheel-gold',
  audio,
  onReset: () => resetWheel(),
});

const rig = new THREE.Group();
const stage = createStage(canvas, {
  fov: 35,
  fogColor: 0x0f0624,
  fogDensity: 0.022,
  exposure: 0.82,
  envIntensity: 0.34,
  hemiInt: 0.42,
  keyColor: 0xffe8c2,
  keyInt: 1.65,
  rimColor: 0xc06bff,
  rimInt: 1.4,
  fillColor: 0xffc857,
  fillInt: 5.5,
  burstColor: 0xffda5c,
  bloomStrength: 0.26,
  bloomRadius: 0.32,
  bloomThreshold: 1.18,
  onLayout(isPortrait, aspect, camPos, lookAt) {
    if (isPortrait) {
      const dist = aspect < 0.5 ? 12.2 : 11.2;
      camPos.set(0, 0.45, dist);
      lookAt.set(0, 0.05, 0);
      rig.position.set(0, -0.05, 0);
      rig.scale.setScalar(0.8);
      rig.rotation.set(0.14, 0, 0);
    } else {
      camPos.set(0, 0.52, 10.4);
      lookAt.set(0, 0.1, 0);
      rig.position.set(1.98, 0.06, 0);
      rig.scale.setScalar(0.91);
      rig.rotation.set(0.14, -0.2, 0);
    }
  },
});

if (!stage) {
  ui.hideLoader();
  throw new Error('WebGL unavailable');
}

const { scene, world, burstLight } = stage;
world.add(rig);
const M = createPBRMaterials();

/* ============ 舞台光环底座 ============ */
{
  const floorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshBasicMaterial({
      map: makeRadialTex([
        [0, '#b25cff44'],
        [0.45, '#ffbe3a22'],
        [1, '#0000'],
      ]),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.set(0, -2.65, 0);
  rig.add(floorGlow);

  // 立体黄金支架底座
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 0.36, 40), M.obsidian);
  ped.position.set(0, -2.42, -0.35);
  rig.add(ped);
  const pedRim = new THREE.Mesh(new THREE.TorusGeometry(1.36, 0.06, 12, 48), M.gold);
  pedRim.rotation.x = Math.PI / 2;
  pedRim.position.set(0, -2.26, -0.35);
  rig.add(pedRim);

  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.5, 0.42), M.goldAntique);
  stand.position.set(0, -1.15, -0.45);
  rig.add(stand);
}

/* ============ 12 格宝石黄金转盘数据（严格对齐指针） ============ */
const SEGMENTS = [
  { label: 'BONO 200%', sub: 'MX$ 3,888', bg: '#f6b81d', text: '#240f00', isGrand: true }, // 0: 最终大奖
  { label: '10 GIROS', sub: 'GRATIS', bg: '#3e1a70', text: '#fff5c8' },
  { label: 'MX$ 500', sub: 'BONO', bg: '#9e1946', text: '#fff5c8' },
  { label: '25 GIROS', sub: 'PG SLOTS', bg: '#2c1254', text: '#ffe680' },
  { label: 'x2 DOBLE', sub: '50 GIROS', bg: '#107c55', text: '#ffffff', isFirst: true },     // 4: 第 1 转停这里
  { label: 'MX$ 200', sub: 'EFECTIVO', bg: '#4e1f88', text: '#fff5c8' },
  { label: 'BONO 150%', sub: 'VIP', bg: '#b01e4a', text: '#ffe680' },
  { label: '30 GIROS', sub: 'GRATIS', bg: '#341560', text: '#fff5c8' },
  { label: 'MX$ 1,000', sub: 'EXTRA', bg: '#185b8f', text: '#fff5c8' },
  { label: '15 GIROS', sub: 'GRATIS', bg: '#491b7c', text: '#ffe680' },
  { label: 'MX$ 350', sub: 'BONO', bg: '#941c45', text: '#fff5c8' },
  { label: '50 GIROS', sub: 'FORTUNA', bg: '#2e1358', text: '#ffe680' },
];
const SEG_COUNT = SEGMENTS.length;
const SEG_ANGLE = (Math.PI * 2) / SEG_COUNT;
const WHEEL_R = 2.25;

// 绘制高清扇区贴图（索引 i=0 精准放在 12 点钟 -PI/2 处）
const faceTex = makeCanvasTex(1024, 1024, (g, w, h) => {
  const cx = w / 2;
  const cy = h / 2;
  const r = w * 0.485;

  g.fillStyle = '#190a30';
  g.fillRect(0, 0, w, h);

  SEGMENTS.forEach((seg, i) => {
    const mid = -Math.PI / 2 + i * SEG_ANGLE;
    const a0 = mid - SEG_ANGLE / 2;
    const a1 = mid + SEG_ANGLE / 2;

    g.save();
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, r, a0, a1);
    g.closePath();

    if (seg.isGrand) {
      const gg = g.createRadialGradient(cx, cy, 40, cx, cy, r);
      gg.addColorStop(0, '#fff7a8');
      gg.addColorStop(0.55, '#ffc929');
      gg.addColorStop(1, '#d97a08');
      g.fillStyle = gg;
    } else if (seg.isFirst) {
      const gg = g.createRadialGradient(cx, cy, 40, cx, cy, r);
      gg.addColorStop(0, '#36f5a3');
      gg.addColorStop(0.65, '#0eb56e');
      gg.addColorStop(1, '#075c39');
      g.fillStyle = gg;
    } else {
      g.fillStyle = seg.bg;
    }
    g.fill();

    // 扇区金色分隔线
    g.strokeStyle = '#ffdc6b';
    g.lineWidth = 6;
    g.stroke();

    // 扇区径向文字（按当前半径扇区弧宽自动限制 maxWidth，杜绝压线裁切）
    g.translate(cx, cy);
    g.rotate(mid + Math.PI / 2);
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    const maxWTop = Math.floor(2 * (r * 0.74) * Math.sin(SEG_ANGLE / 2) * 0.82);
    const maxWSub = Math.floor(2 * (r * 0.58) * Math.sin(SEG_ANGLE / 2) * 0.82);

    g.font = seg.isGrand ? '900 32px Impact, Arial Black, sans-serif' : '900 28px Arial, sans-serif';
    g.fillStyle = seg.text;
    if (!seg.isGrand) {
      g.shadowColor = 'rgba(0,0,0,0.65)';
      g.shadowBlur = 6;
    }
    g.fillText(seg.label, 0, -r * 0.74, maxWTop);

    g.font = seg.isGrand ? '900 26px Arial, sans-serif' : '800 22px Arial, sans-serif';
    g.fillStyle = seg.isGrand ? '#7a0c18' : '#ffd866';
    g.fillText(seg.sub, 0, -r * 0.58, maxWSub);
    g.restore();
  });

  // 中心装饰圈
  g.beginPath();
  g.arc(cx, cy, r * 0.24, 0, Math.PI * 2);
  g.fillStyle = '#1b0b34';
  g.fill();
  g.lineWidth = 10;
  g.strokeStyle = '#ffcf45';
  g.stroke();
});

const wheelGroup = new THREE.Group();
rig.add(wheelGroup);

// 转盘主圆盘（厚金属体）
const wheelBody = new THREE.Mesh(
  new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.24, 64),
  M.goldAntique
);
wheelBody.rotation.x = Math.PI / 2;
wheelGroup.add(wheelBody);

// 前面扇区贴图圆盘
const faceMesh = new THREE.Mesh(
  new THREE.CircleGeometry(WHEEL_R - 0.06, 64),
  new THREE.MeshBasicMaterial({ map: faceTex })
);
faceMesh.position.z = 0.132;
wheelGroup.add(faceMesh);

// 外圈立体黄金边框与 24 颗跑马灯泡（固定在外框）
const rimTorus = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R + 0.06, 0.14, 16, 72), M.gold);
rimTorus.position.z = 0.04;
rig.add(rimTorus);

const bulbs = [];
const bulbGeom = new THREE.SphereGeometry(0.068, 12, 12);
for (let i = 0; i < 24; i++) {
  const a = (i / 24) * Math.PI * 2;
  const b = new THREE.Mesh(bulbGeom, glowMat(i % 2 === 0 ? 0xffe46b : 0xd87bff, 1.8));
  b.position.set(Math.cos(a) * (WHEEL_R + 0.08), Math.sin(a) * (WHEEL_R + 0.08), 0.18);
  rig.add(b);
  bulbs.push(b);
}

// 每个扇区边界上的立体金铆钉（随转盘旋转）
const pegGeom = new THREE.CylinderGeometry(0.048, 0.048, 0.2, 12);
pegGeom.rotateX(Math.PI / 2);
for (let i = 0; i < SEG_COUNT; i++) {
  const a = i * SEG_ANGLE + SEG_ANGLE / 2;
  const peg = new THREE.Mesh(pegGeom, M.goldBright);
  peg.position.set(Math.sin(a) * (WHEEL_R - 0.09), Math.cos(a) * (WHEEL_R - 0.09), 0.19);
  wheelGroup.add(peg);
}

// 中心立体 WIN3888 皇冠徽章
const hubTex = makeCanvasTex(320, 320, (g, w, h) => {
  const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
  r.addColorStop(0, '#3a146b');
  r.addColorStop(1, '#120624');
  g.fillStyle = r;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffd24a';
  g.lineWidth = 14;
  g.beginPath();
  g.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
  g.stroke();
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'italic 900 58px Impact, Arial Black, sans-serif';
  g.fillStyle = '#ffe06b';
  g.fillText('WIN', w / 2, h / 2 - 22);
  g.font = '900 54px Impact, Arial Black, sans-serif';
  g.fillStyle = '#ffffff';
  g.fillText('3888', w / 2, h / 2 + 30);
});
const hubCap = new THREE.Mesh(
  new THREE.CylinderGeometry(0.54, 0.62, 0.24, 36),
  M.gold
);
hubCap.rotation.x = Math.PI / 2;
hubCap.position.z = 0.2;
rig.add(hubCap);

const hubFace = new THREE.Mesh(
  new THREE.CircleGeometry(0.5, 36),
  new THREE.MeshBasicMaterial({ map: hubTex })
);
hubFace.position.z = 0.33;
rig.add(hubFace);

// 顶部独立弹性金属指针（挂在 12 点钟位置）
const pointerPivot = new THREE.Group();
pointerPivot.position.set(0, WHEEL_R + 0.22, 0.29);
rig.add(pointerPivot);

const pointerShape = new THREE.Shape();
pointerShape.moveTo(0, -0.58);
pointerShape.lineTo(0.24, 0.08);
pointerShape.lineTo(0, 0.2);
pointerShape.lineTo(-0.24, 0.08);
pointerShape.closePath();
const pointerMesh = new THREE.Mesh(
  new THREE.ExtrudeGeometry(pointerShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  }),
  M.ruby
);
pointerMesh.position.z = -0.05;
pointerPivot.add(pointerMesh);

const pointerPin = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 20), M.goldBright);
pointerPin.rotation.x = Math.PI / 2;
pointerPin.position.set(0, 0.04, 0);
pointerPivot.add(pointerPin);

shadowAll(rig, true, true);

/* ============ 粒子系统 ============ */
const coins = createCoinFountain(rig, { max: 220, floorY: -2.4, kind: 'coin' });
const dust = createAmbientDust(scene, 0xd8a8ff, 120, 9.5);

/* ============ 2 次免费转盘转化漏斗 ============ */
let spinsLeft = 2;
let state = 'idle'; // idle | spinning | between | winning | won
let spinTime = 0;
let spinDur = 3.2;
let startRot = 0;
let targetRot = 0;
let lastPegIndex = 0;
let pointerSwing = 0;
let pointerVel = 0;
let burstFlash = 0;
let modalTimer = 0;

function triggerSpin() {
  if (state !== 'idle' && state !== 'between') return;
  if (spinsLeft <= 0) return;
  audio.unlock();
  audio.playClick();
  ui.showHint(false);

  const isFirstSpin = spinsLeft === 2;
  const targetIndex = isFirstSpin ? 4 : 0; // 第1转：x2 DOBLE + 50 GIROS；第2转：BONO 200% + MX$ 3,888
  spinsLeft--;
  state = 'spinning';
  spinTime = 0;
  spinDur = isFirstSpin ? 2.9 : 3.7; // 第2转悬念更足
  startRot = wheelGroup.rotation.z;

  // 严格数学对齐：rotation.z = targetIndex * SEG_ANGLE + 2π * extraTurns
  const extraTurns = isFirstSpin ? 4 : 6;
  const desiredMod = targetIndex * SEG_ANGLE;
  const currentMod = ((startRot % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  let delta = desiredMod - currentMod;
  if (delta <= 0) delta += Math.PI * 2;
  // 加一个微小随机偏移（仍在扇区中心安全范围内），更真实
  targetRot = startRot + extraTurns * Math.PI * 2 + delta;

  lastPegIndex = Math.floor((startRot + SEG_ANGLE / 2) / SEG_ANGLE);
  ui.setCta(isFirstSpin ? 'Girando…' : '¡Buscando Premio Mayor!', true);
  ui.setStatus(`Giros gratis: <b>${spinsLeft} / 2</b>`);
}

function resetWheel() {
  clearTimeout(modalTimer);
  spinsLeft = 2;
  state = 'idle';
  burstFlash = 0;
  burstLight.intensity = 0;
  wheelGroup.rotation.z = 0;
  pointerSwing = 0;
  pointerVel = 0;
  coins.clear();
  ui.setCta('¡Girar Ruleta Gratis!', false);
  ui.setStatus('Giros gratis: <b>2 / 2</b>');
  ui.showHint(true, '👆 ¡Toca la ruleta para girar!');
}

ui.ctaBtn.addEventListener('click', triggerSpin);

const pickTargets = [faceMesh, rimTorus, hubFace];
canvas.addEventListener('pointermove', (e) => {
  const hit = stage.pick(e.clientX, e.clientY, pickTargets).length > 0;
  canvas.classList.toggle('hover', hit && (state === 'idle' || state === 'between'));
  if (hit && (state === 'idle' || state === 'between')) audio.playHover();
});
canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'idle' && state !== 'between') return;
  audio.unlock();
  if (stage.pick(e.clientX, e.clientY, pickTargets).length > 0) {
    triggerSpin();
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

  // 外圈灯泡跑马效果
  const chaseSpeed = state === 'winning' || state === 'won' ? 16 : state === 'spinning' ? 11 : 4;
  const active = Math.floor(elapsed * chaseSpeed);
  bulbs.forEach((b, i) => {
    const lit =
      state === 'winning' || state === 'won'
        ? (i + active) % 2 === 0
        : (i + active) % 3 === 0;
    const hex = i % 2 === 0 ? 0xffe46b : 0xd87bff;
    b.material.color.setHex(hex).multiplyScalar(lit ? 1.65 : 0.36);
  });

  // 闲置呼吸微摆
  if (state === 'idle' || state === 'between') {
    wheelGroup.rotation.z += Math.sin(elapsed * 1.1) * 0.0005;
  }

  // 旋转动画与物理拨片咔哒声
  if (state === 'spinning') {
    spinTime += dt;
    const p = clamp(spinTime / spinDur, 0, 1);
    const eased = 1 - Math.pow(1 - p, 3.6);
    const newRot = startRot + (targetRot - startRot) * eased;
    wheelGroup.rotation.z = newRot;

    const pegIdx = Math.floor((newRot + SEG_ANGLE / 2) / SEG_ANGLE);
    if (pegIdx !== lastPegIndex) {
      lastPegIndex = pegIdx;
      pointerSwing = -0.46;
      pointerVel = 0;
      audio.playWheelTick(1 - p);
    }

    if (p >= 1) {
      wheelGroup.rotation.z = targetRot;
      if (spinsLeft === 1) {
        // 第 1 转完成：解锁 x2 翻倍 + 50 免费转，诱导第 2 转爆大奖
        state = 'between';
        audio.playSmallWin();
        burstFlash = 0.7;
        stage.shake(0.45);
        coins.burst(new THREE.Vector3(0, 0.2, 0.6), 45, {
          vx: 3.4,
          vyMin: 3.5,
          vyMax: 7.2,
          vzMin: 0.6,
          vzMax: 3.2,
        });
        ui.setStatus('✨ ¡Desbloqueaste <b>x2 + 50 GIROS</b>! Falta 1 giro');
        ui.setCta('¡Usar Giro Doble x2!', false);
        ui.showHint(true, '🔥 ¡Gira otra vez por el Bono 200%!');
      } else {
        // 第 2 转完成：爆大奖
        state = 'winning';
        burstFlash = 1.0;
        audio.playMegaWin();
        stage.shake(1.1);
        stage.punchZoom(0.9);
        ui.setStatus('👑 <b>¡PREMIO MAYOR: BONO 200% + MX$ 3,888!</b>');
        coins.burst(new THREE.Vector3(0, 0.1, 0.6), 135, {
          vx: 4.9,
          vyMin: 4.8,
          vyMax: 10.2,
          vzMin: 1.0,
          vzMax: 5.0,
        });
        setTimeout(() => {
          if (state === 'winning' || state === 'won') {
            coins.burst(new THREE.Vector3(0, 0.2, 0.8), 75, {
              vx: 4.6,
              vyMin: 4.2,
              vyMax: 8.6,
              vzMin: 0.8,
              vzMax: 4.2,
            });
          }
        }, 420);
        modalTimer = setTimeout(() => {
          if (state === 'winning') {
            state = 'won';
            ui.openWinModal();
          }
        }, 620);
      }
    }
  }

  // 指针弹簧阻尼回弹
  pointerVel += -pointerSwing * 140 * dt;
  pointerVel *= Math.pow(0.08, dt);
  pointerSwing += pointerVel * dt;
  pointerPivot.rotation.z = pointerSwing;

  if (burstFlash > 0) {
    burstFlash = Math.max(0, burstFlash - dt * 0.85);
    burstLight.intensity = burstFlash * 36;
  }

  coins.update(dt);
  dust.update(dt, elapsed);
  stage.render(dt);
}

requestAnimationFrame(tick);
