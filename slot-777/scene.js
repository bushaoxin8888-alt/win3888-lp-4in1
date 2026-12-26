/* ============ 方案 A：黄金巨奖 3D 拉杆老虎机（Mega Slot 777） ============ */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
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
  easeOutBack,
} from '../shared/three-kit.js';
import { initLandingUI } from '../shared/ui.js';
import { createCasinoAudio } from '../shared/audio.js';

const canvas = document.getElementById('gl');
const soundBtn = document.getElementById('sound');
const audio = createCasinoAudio(soundBtn, 'slot');

const ui = initLandingUI({
  pageKey: 'slot-777',
  audio,
  onReset: () => resetMachine(),
});

const machine = new THREE.Group();
const stage = createStage(canvas, {
  fov: 36,
  fogColor: 0x060b10,
  fogDensity: 0.024,
  exposure: 0.8,
  envIntensity: 0.32,
  hemiInt: 0.42,
  keyColor: 0xffe4b5,
  keyInt: 1.75,
  rimColor: 0x22e58b,
  rimInt: 1.3,
  fillColor: 0xffc857,
  fillInt: 5.5,
  burstColor: 0xffd24c,
  bloomStrength: 0.24,
  bloomRadius: 0.32,
  bloomThreshold: 1.2,
  onLayout(isPortrait, aspect, camPos, lookAt) {
    if (isPortrait) {
      const dist = aspect < 0.5 ? 12.6 : 11.6;
      camPos.set(0, 0.35, dist);
      lookAt.set(0, 0.05, 0);
      machine.position.set(-0.08, -0.25, 0);
      machine.scale.setScalar(0.8);
      machine.rotation.y = -0.08;
    } else {
      camPos.set(0, 0.42, 10.6);
      lookAt.set(0, 0.14, 0);
      machine.position.set(1.98, -0.28, 0);
      machine.scale.setScalar(0.92);
      machine.rotation.y = -0.22;
    }
  },
});

if (!stage) {
  ui.hideLoader();
  throw new Error('WebGL unavailable');
}

const { scene, world, burstLight } = stage;
world.add(machine);
const M = createPBRMaterials();

/* ============ 地面反光台与光晕 ============ */
{
  const floorTex = makeCanvasTex(512, 512, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    r.addColorStop(0, '#182522');
    r.addColorStop(0.65, '#0b1016');
    r.addColorStop(1, '#04060a');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,206,65,0.12)';
    g.lineWidth = 2;
    for (let rad = 52; rad < 250; rad += 44) {
      g.beginPath();
      g.arc(w / 2, h / 2, rad, 0, Math.PI * 2);
      g.stroke();
    }
  });
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(18, 64),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.34, metalness: 0.45 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -2.42;
  floor.receiveShadow = true;
  world.add(floor);

  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 8),
    new THREE.MeshBasicMaterial({
      map: makeRadialTex([
        [0, '#1be58a44'],
        [0.45, '#ffbe3a22'],
        [1, '#0000'],
      ]),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.set(0, -2.4, 0.2);
  machine.add(glow);
}

/* ============ 豪华黑金底座与机身 ============ */
const bodyGroup = new THREE.Group();
machine.add(bodyGroup);

// 阶梯底座
const base1 = new THREE.Mesh(new RoundedBoxGeometry(3.85, 0.42, 2.35, 3, 0.08), M.obsidianDark);
base1.position.set(0, -2.18, 0.05);
bodyGroup.add(base1);

const baseTrim = new THREE.Mesh(new RoundedBoxGeometry(3.96, 0.1, 2.46, 2, 0.03), M.gold);
baseTrim.position.set(0, -1.94, 0.05);
bodyGroup.add(baseTrim);

// 主箱体
const cabinet = new THREE.Mesh(new RoundedBoxGeometry(3.52, 3.65, 1.98, 4, 0.16), M.obsidian);
cabinet.position.set(0, -0.05, 0);
bodyGroup.add(cabinet);

// 两侧金边立柱
const pillarGeom = new RoundedBoxGeometry(0.24, 3.66, 0.34, 3, 0.08);
const leftPillar = new THREE.Mesh(pillarGeom, M.gold);
leftPillar.position.set(-1.74, -0.05, 0.88);
const rightPillar = leftPillar.clone();
rightPillar.position.x = 1.74;
bodyGroup.add(leftPillar, rightPillar);

// 两侧霓虹翡翠灯条 + 16 颗跑马灯珠
const bulbs = [];
const bulbMatOn = glowMat(0xffe06b, 2.2);
const bulbMatEmerald = glowMat(0x28f294, 2.0);
const bulbMatRed = glowMat(0xff3355, 2.1);
const bulbGeom = new THREE.SphereGeometry(0.068, 12, 12);

for (let i = 0; i < 8; i++) {
  const y = -1.42 + i * 0.41;
  const bL = new THREE.Mesh(bulbGeom, i % 2 === 0 ? bulbMatOn.clone() : bulbMatEmerald.clone());
  bL.position.set(-1.74, y, 1.07);
  const bR = new THREE.Mesh(bulbGeom, i % 2 === 0 ? bulbMatOn.clone() : bulbMatEmerald.clone());
  bR.position.set(1.74, y, 1.07);
  bodyGroup.add(bL, bR);
  bulbs.push(bL, bR);
}

// 顶部拱形皇冠灯箱
const crownFrame = new THREE.Mesh(new RoundedBoxGeometry(3.66, 1.12, 1.48, 4, 0.2), M.gold);
crownFrame.position.set(0, 2.12, 0.14);
bodyGroup.add(crownFrame);

const marqueeTex = makeCanvasTex(1024, 320, (g, w, h) => {
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#10241f');
  grad.addColorStop(0.5, '#090e16');
  grad.addColorStop(1, '#261306');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);

  // 金色内边框
  g.strokeStyle = '#ffcf48';
  g.lineWidth = 10;
  g.beginPath();
  g.roundRect(16, 16, w - 32, h - 32, 26);
  g.stroke();

  // 顶行 WIN3888
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'italic 900 84px Impact, "Arial Black", sans-serif';
  const tg = g.createLinearGradient(0, 42, 0, 148);
  tg.addColorStop(0, '#fff9bd');
  tg.addColorStop(0.55, '#ffcb36');
  tg.addColorStop(1, '#d97e0a');
  g.fillStyle = tg;
  g.shadowColor = '#ffb42a';
  g.shadowBlur = 18;
  g.fillText('WIN3888 · JACKPOT', w / 2, 112);

  // 底行奖金
  g.shadowColor = '#22e58b';
  g.shadowBlur = 16;
  g.font = '900 72px Arial, sans-serif';
  g.fillStyle = '#48ffad';
  g.fillText('MX$ 88,888', w / 2, 218);
});
const marquee = new THREE.Mesh(
  new THREE.PlaneGeometry(3.26, 0.88),
  new THREE.MeshBasicMaterial({ map: marqueeTex })
);
marquee.position.set(0, 2.12, 0.9);
bodyGroup.add(marquee);

// 顶部皇冠发光尖顶宝石
const topGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), M.ruby);
topGem.position.set(0, 2.9, 0.25);
topGem.scale.set(1.2, 0.95, 0.7);
bodyGroup.add(topGem);

// 底部立体出币托盘
const trayWall = new THREE.Mesh(new RoundedBoxGeometry(2.96, 0.56, 0.92, 3, 0.08), M.chrome);
trayWall.position.set(0, -1.6, 1.05);
bodyGroup.add(trayWall);
const trayInner = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.26, 0.68), M.obsidianDark);
trayInner.position.set(0, -1.42, 1.1);
bodyGroup.add(trayInner);

// 托盘前板 LOGO 铭牌
const plateTex = makeCanvasTex(512, 128, (g, w, h) => {
  g.fillStyle = '#0e1118';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = '#ffcf48';
  g.lineWidth = 6;
  g.strokeRect(8, 8, w - 16, h - 16);
  g.font = '900 54px Impact, Arial Black, sans-serif';
  g.fillStyle = '#ffdf6b';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('777 · MEGA WIN', w / 2, h / 2 + 2);
});
const frontPlate = new THREE.Mesh(
  new THREE.PlaneGeometry(2.55, 0.36),
  new THREE.MeshBasicMaterial({ map: plateTex })
);
frontPlate.position.set(0, -1.6, 1.52);
bodyGroup.add(frontPlate);

/* ============ 滚筒视窗边框与中奖红线 ============ */
const winBezelTop = new THREE.Mesh(new RoundedBoxGeometry(3.26, 0.2, 0.42, 2, 0.05), M.gold);
winBezelTop.position.set(0, 1.15, 0.96);
const winBezelBot = winBezelTop.clone();
winBezelBot.position.y = -0.82;
bodyGroup.add(winBezelTop, winBezelBot);

// 视窗内暗背板（避免透空）
const winBack = new THREE.Mesh(
  new THREE.PlaneGeometry(3.1, 1.88),
  new THREE.MeshBasicMaterial({ color: 0x05080f })
);
winBack.position.set(0, 0.16, 0.2);
bodyGroup.add(winBack);

// 滚筒之间分隔镀铬条
[-0.51, 0.51].forEach((x) => {
  const div = new THREE.Mesh(new RoundedBoxGeometry(0.08, 1.82, 0.28, 2, 0.02), M.chrome);
  div.position.set(x, 0.16, 1.0);
  bodyGroup.add(div);
});

// 中奖激光细线（半透明不遮挡原版 PG 符号细节，停奖爆闪时高亮）
const paylineMat = glowMat(0xff3355, 1.4);
paylineMat.transparent = true;
paylineMat.opacity = 0.42;
const payline = new THREE.Mesh(
  new THREE.BoxGeometry(3.16, 0.022, 0.03),
  paylineMat
);
payline.position.set(0, 0.16, 1.06);
bodyGroup.add(payline);

const arrowGeom = new THREE.ConeGeometry(0.11, 0.2, 3);
const arrowL = new THREE.Mesh(arrowGeom, glowMat(0xff3355, 1.9));
arrowL.rotation.z = -Math.PI / 2;
arrowL.position.set(-1.58, 0.16, 1.1);
const arrowR = new THREE.Mesh(arrowGeom, glowMat(0xff3355, 1.9));
arrowR.rotation.z = Math.PI / 2;
arrowR.position.set(1.58, 0.16, 1.1);
bodyGroup.add(arrowL, arrowR);

/* ============ 三轴 3D 滚筒（精确 6 格正向贴图） ============ */
// 使用从 WIN3888 真实 PG 游戏工程抽取的高清商业级符号贴图（sym-0..5.png）
const SYMBOL_BG = [
  { bg: '#2e0810', ring: '#ffce41', img: '../assets/pg/symbols/sym-0.png' }, // 0: 金福鼠符（中奖头奖）
  { bg: '#0c2419', ring: '#22e58b', img: '../assets/pg/symbols/sym-1.png' }, // 1: 黄金宝箱 WILD
  { bg: '#2d1208', ring: '#ffb933', img: '../assets/pg/symbols/sym-2.png' }, // 2: 招财福袋
  { bg: '#2b0912', ring: '#ff5268', img: '../assets/pg/symbols/sym-3.png' }, // 3: 金红包
  { bg: '#1e1036', ring: '#d87bff', img: '../assets/pg/symbols/sym-4.png' }, // 4: 鞭炮
  { bg: '#0b1e34', ring: '#5cd2ff', img: '../assets/pg/symbols/sym-5.png' }, // 5: 黄金罗盘
];

function makeSymbolMat(spec) {
  const c = document.createElement('canvas');
  c.width = 360;
  c.height = 290;
  const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const paint = (imgEl) => {
    const grad = g.createLinearGradient(0, 0, 0, c.height);
    grad.addColorStop(0, '#3a1a0a');
    grad.addColorStop(0.5, spec.bg);
    grad.addColorStop(1, '#09070b');
    g.fillStyle = grad;
    g.fillRect(0, 0, c.width, c.height);

    // 金属内金框
    g.strokeStyle = spec.ring;
    g.lineWidth = 8;
    g.beginPath();
    g.roundRect(14, 14, c.width - 28, c.height - 28, 26);
    g.stroke();

    // 内部柔和聚光
    const rg = g.createRadialGradient(c.width / 2, c.height / 2, 12, c.width / 2, c.height / 2, 145);
    rg.addColorStop(0, 'rgba(255, 224, 120, 0.28)');
    rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = rg;
    g.fillRect(18, 18, c.width - 36, c.height - 36);

    if (imgEl) {
      const pad = 26;
      const maxW = c.width - pad * 2;
      const maxH = c.height - pad * 2;
      const scale = Math.min(maxW / imgEl.naturalWidth, maxH / imgEl.naturalHeight);
      const dw = imgEl.naturalWidth * scale;
      const dh = imgEl.naturalHeight * scale;
      g.drawImage(imgEl, (c.width - dw) / 2, (c.height - dh) / 2, dw, dh);
    }
    tex.needsUpdate = true;
  };
  paint(null);
  const im = new Image();
  im.onload = () => paint(im);
  im.src = spec.img;

  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.34, metalness: 0.14 });
}
const symbolMats = SYMBOL_BG.map(makeSymbolMat);
const SEG_COUNT = SYMBOL_BG.length;
const SEG_ARC = (Math.PI * 2) / SEG_COUNT;

// 制作滚筒柱面：6 张正向圆弧贴片围绕 X 轴拼成无缝滚筒
const REEL_RADIUS = 0.86;
const REEL_WIDTH = 0.92;

function buildReel() {
  const g = new THREE.Group();
  // 内芯金属柱防透光
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(REEL_RADIUS - 0.04, REEL_RADIUS - 0.04, REEL_WIDTH - 0.02, 24),
    M.obsidianDark
  );
  core.rotation.z = Math.PI / 2;
  g.add(core);

  // 两侧金色封边环
  const sideGeom = new THREE.TorusGeometry(REEL_RADIUS, 0.03, 10, 32);
  const sL = new THREE.Mesh(sideGeom, M.gold);
  sL.rotation.y = Math.PI / 2;
  sL.position.x = -REEL_WIDTH / 2;
  const sR = sL.clone();
  sR.position.x = REEL_WIDTH / 2;
  g.add(sL, sR);

  // 6 张正向弧面卡片（绕 X 轴排列，确保正对 +Z 时 100% 正向可读）
  for (let i = 0; i < SEG_COUNT; i++) {
    const segGeom = new THREE.PlaneGeometry(REEL_WIDTH - 0.04, 2 * REEL_RADIUS * Math.sin(SEG_ARC / 2) * 0.985);
    const card = new THREE.Mesh(segGeom, symbolMats[i]);
    const angle = i * SEG_ARC;
    card.position.set(0, Math.sin(angle) * REEL_RADIUS, Math.cos(angle) * REEL_RADIUS);
    card.rotation.x = -angle;
    g.add(card);
  }
  return g;
}

const reels = [];
[-1.02, 0, 1.02].forEach((x, idx) => {
  const r = buildReel();
  r.position.set(x, 0.16, 0.18);
  // 初始展示不同图案（吸引人旋转）：左 GEM、中 7、右 BELL
  const initIdx = [1, 0, 5][idx];
  r.rotation.x = initIdx * SEG_ARC;
  bodyGroup.add(r);
  reels.push({
    obj: r,
    angle: r.rotation.x,
    startAngle: r.rotation.x,
    targetAngle: r.rotation.x,
    spinning: false,
    stopTime: 0,
    stopped: true,
    bounceT: 0,
  });
});

/* ============ 右侧可交互 3D 机械拉杆 ============ */
const leverSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.24, 20), M.gold);
leverSocket.rotation.z = Math.PI / 2;
leverSocket.position.set(1.9, -0.35, 0.2);
bodyGroup.add(leverSocket);

const leverPivot = new THREE.Group();
leverPivot.position.set(1.98, -0.35, 0.2);
bodyGroup.add(leverPivot);

const leverArm = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.088, 1.92, 16), M.chrome);
leverArm.position.set(0.18, 0.92, 0);
leverArm.rotation.z = -0.14;
leverPivot.add(leverArm);

const leverKnob = new THREE.Mesh(
  new THREE.SphereGeometry(0.29, 24, 24),
  new THREE.MeshStandardMaterial({
    color: 0xe61c3d,
    metalness: 0.28,
    roughness: 0.12,
    emissive: 0x700616,
    emissiveIntensity: 0.65,
  })
);
leverKnob.position.set(0.32, 1.9, 0);
leverPivot.add(leverKnob);

const leverGlowRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.35, 0.025, 10, 28),
  glowMat(0xffd24c, 1.7)
);
leverGlowRing.position.copy(leverKnob.position);
leverPivot.add(leverGlowRing);

shadowAll(machine, true, true);

/* ============ 粒子特效：3D 物理金币喷泉 + 氛围星尘 ============ */
const coins = createCoinFountain(machine, { max: 220, floorY: -2.35, kind: 'coin' });
const dust = createAmbientDust(scene, 0xffe082, 110, 9);

/* ============ 状态机：拉杆拖拽 / 点击 / 三轴急停 / 爆奖 ============ */
let state = 'idle'; // idle | pulling | spinning | winning | won
let timer = 0;
let leverAngle = 0;
let dragActive = false;
let dragStartY = 0;
let burstFlash = 0;
let winTimeout = 0;

function triggerSpin() {
  if (state !== 'idle') return;
  audio.unlock();
  audio.playLeverPull();
  state = 'pulling';
  timer = 0;
  ui.showHint(false);
  ui.setCta('¡GIRANDO…!', true);
  ui.setStatus('Estado: <b>¡Buscando 777!</b>');

  // 预设最终停在三连 7（index = 0，正对 +Z，rotation.x 为 2π 的整数倍）
  const baseTurns = [4, 6, 8];
  reels.forEach((r, i) => {
    r.startAngle = r.angle;
    const nextMultiple = Math.ceil((r.angle + 0.01) / (Math.PI * 2)) * (Math.PI * 2);
    r.targetAngle = nextMultiple + baseTurns[i] * Math.PI * 2;
    r.spinning = true;
    r.stopped = false;
    r.stopTime = 1.05 + i * 0.62 + (i === 2 ? 0.32 : 0); // 第3轴悬念加长
    r.bounceT = 0;
  });
  setTimeout(() => audio.playReelSpin(), 180);
}

function resetMachine() {
  clearTimeout(winTimeout);
  state = 'idle';
  timer = 0;
  leverAngle = 0;
  burstFlash = 0;
  burstLight.intensity = 0;
  coins.clear();
  reels.forEach((r, i) => {
    r.spinning = false;
    r.stopped = true;
    r.angle = [1, 0, 5][i] * SEG_ARC;
    r.obj.rotation.x = r.angle;
  });
  ui.setCta('¡Girar Gratis!', false);
  ui.setStatus('Jackpot: <b>MX$ 88,888</b>');
  ui.showHint(true, '👇 ¡Jala la palanca o toca la máquina!');
}

ui.ctaBtn.addEventListener('click', () => triggerSpin());

// 支持直接拖拽红色拉杆或点击机台
const pickTargets = [leverKnob, leverArm, cabinet, marquee, crownFrame];
canvas.addEventListener('pointermove', (e) => {
  if (dragActive) {
    const dy = e.clientY - dragStartY;
    leverAngle = clamp(dy / 160, 0, 1.15);
    if (leverAngle > 0.72) {
      dragActive = false;
      triggerSpin();
    }
    return;
  }
  const hit = stage.pick(e.clientX, e.clientY, pickTargets).length > 0;
  canvas.classList.toggle('hover', hit && state === 'idle');
  if (hit && state === 'idle') audio.playHover();
});

canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'idle') return;
  audio.unlock();
  const knobHits = stage.pick(e.clientX, e.clientY, [leverKnob, leverArm]);
  if (knobHits.length > 0) {
    dragActive = true;
    dragStartY = e.clientY;
    return;
  }
  const bodyHits = stage.pick(e.clientX, e.clientY, pickTargets);
  if (bodyHits.length > 0) {
    triggerSpin();
  }
});

window.addEventListener('pointerup', () => {
  if (dragActive) {
    dragActive = false;
    if (state === 'idle' && leverAngle > 0.25) triggerSpin();
    else leverAngle = 0;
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

  // 闲置呼吸浮动
  if (state === 'idle') {
    bodyGroup.position.y = Math.sin(elapsed * 1.4) * 0.055;
    leverGlowRing.scale.setScalar(1 + Math.sin(elapsed * 4.5) * 0.14);
    leverGlowRing.visible = true;
  } else {
    bodyGroup.position.y *= 0.85;
    leverGlowRing.visible = false;
  }

  // 皇冠红宝石缓慢自转
  topGem.rotation.y += dt * 1.8;

  // 跑马灯珠交替闪烁
  const chaseSpeed = state === 'winning' || state === 'won' ? 14 : state === 'spinning' ? 9 : 3.2;
  const activeIdx = Math.floor(elapsed * chaseSpeed);
  bulbs.forEach((b, i) => {
    const lit =
      state === 'winning' || state === 'won'
        ? (i + activeIdx) % 2 === 0
        : (i + activeIdx) % 4 === 0;
    const baseHex =
      state === 'winning' || state === 'won'
        ? i % 2 === 0 ? 0xffe46b : 0xff3b5c
        : i % 2 === 0 ? 0xffd24a : 0x22e58b;
    b.material.color.setHex(baseHex).multiplyScalar(lit ? 1.65 : 0.36);
  });

  // 状态推进
  if (state === 'pulling') {
    timer += dt;
    if (timer < 0.24) {
      leverAngle = clamp(timer / 0.24, 0, 1) * 1.18;
    } else if (timer < 0.46) {
      leverAngle = (1 - clamp((timer - 0.24) / 0.22, 0, 1)) * 1.18;
    } else {
      leverAngle = 0;
      state = 'spinning';
      timer = 0;
      stage.punchZoom(0.45);
    }
  } else if (state === 'spinning') {
    timer += dt;
    let allStopped = true;
    reels.forEach((r, i) => {
      if (!r.stopped) {
        allStopped = false;
        const p = clamp(timer / r.stopTime, 0, 1);
        // 快速加速后带急停阻尼
        const eased = 1 - Math.pow(1 - p, 2.75);
        r.angle = r.startAngle + (r.targetAngle - r.startAngle) * eased;
        r.obj.rotation.x = r.angle;
        if (p >= 1) {
          r.stopped = true;
          r.bounceT = 0.001;
          audio.playReelStop(i);
          stage.shake(0.32 + i * 0.14);
          if (i === 0) ui.setStatus('¡Primera línea: <b>7 · ? · ?</b>');
          if (i === 1) ui.setStatus('¡Falta solo uno: <b>7 · 7 · ?</b>');
        }
      } else if (r.bounceT > 0 && r.bounceT < 0.26) {
        r.bounceT += dt;
        const bp = clamp(r.bounceT / 0.26, 0, 1);
        r.obj.rotation.x = r.targetAngle + Math.sin(bp * Math.PI) * -0.14 * (1 - bp);
      } else {
        r.obj.rotation.x = r.targetAngle;
      }
    });

    if (allStopped) {
      state = 'winning';
      timer = 0;
      burstFlash = 1.0;
      ui.setStatus('🔥 <b>¡TRIPLE 777! MEGA WIN</b>');
      audio.playMegaWin();
      stage.shake(1.15);
      stage.punchZoom(0.95);
      coins.burst(new THREE.Vector3(0, -1.25, 1.1), 130, {
        vx: 4.5,
        vyMin: 5.2,
        vyMax: 10.2,
        vzMin: 1.0,
        vzMax: 5.2,
      });
      setTimeout(() => {
        if (state === 'winning' || state === 'won') {
          coins.burst(new THREE.Vector3(0, -1.1, 1.2), 85, {
            vx: 5.2,
            vyMin: 4.5,
            vyMax: 9.0,
            vzMin: 0.8,
            vzMax: 4.6,
          });
        }
      }, 420);
      winTimeout = setTimeout(() => {
        if (state === 'winning') {
          state = 'won';
          ui.openWinModal();
        }
      }, 600);
    }
  } else if (state === 'idle' && !dragActive) {
    leverAngle *= 0.84;
  }

  // 拉杆旋转
  leverPivot.rotation.x = leverAngle;

  // 爆奖光强衰减
  if (burstFlash > 0) {
    burstFlash = Math.max(0, burstFlash - dt * 0.9);
    burstLight.intensity = burstFlash * 38;
  }
  payline.material.opacity = state === 'winning' || state === 'won' ? 0.95 : 0.35;
  payline.material.color
    .setHex(state === 'winning' || state === 'won' ? 0xffe45c : 0xff3355)
    .multiplyScalar(state === 'winning' || state === 'won' ? 2.1 + Math.sin(elapsed * 20) * 0.4 : 1.3);

  coins.update(dt);
  dust.update(dt, elapsed);
  stage.render(dt);
}

requestAnimationFrame(tick);
