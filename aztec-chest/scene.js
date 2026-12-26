/* ============ 方案 C：3D 阿兹特克黄金宝箱（Cofre de Oro Azteca） ============ */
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
  easeOutCubic,
} from '../shared/three-kit.js';
import { initLandingUI } from '../shared/ui.js';
import { createCasinoAudio } from '../shared/audio.js';

const canvas = document.getElementById('gl');
const soundBtn = document.getElementById('sound');
const audio = createCasinoAudio(soundBtn, 'chest');

const ui = initLandingUI({
  pageKey: 'aztec-chest',
  audio,
  onReset: () => resetChests(),
});

const altarGroup = new THREE.Group();
const stage = createStage(canvas, {
  fov: 36,
  fogColor: 0x110b06,
  fogDensity: 0.024,
  exposure: 0.84,
  envIntensity: 0.36,
  hemiInt: 0.42,
  keyColor: 0xffd79b,
  keyInt: 1.7,
  rimColor: 0x1ff0b8,
  rimInt: 1.4,
  fillColor: 0xffa838,
  fillInt: 6.0,
  burstColor: 0xffe066,
  bloomStrength: 0.25,
  bloomRadius: 0.32,
  bloomThreshold: 1.15,
  onLayout(isPortrait, aspect, camPos, lookAt) {
    if (isPortrait) {
      const dist = aspect < 0.5 ? 11.4 : 10.6;
      camPos.set(0, 1.55, dist);
      lookAt.set(0, -0.1, 0);
      altarGroup.position.set(0, -0.35, 0);
      altarGroup.scale.setScalar(0.8);
    } else {
      camPos.set(0, 1.5, 9.5);
      lookAt.set(0, 0.05, 0);
      altarGroup.position.set(1.75, -0.38, 0);
      altarGroup.scale.setScalar(0.95);
    }
  },
});

if (!stage) {
  ui.hideLoader();
  throw new Error('WebGL unavailable');
}

const { scene, world, burstLight } = stage;
world.add(altarGroup);
const M = createPBRMaterials();

/* ============ 阶梯状阿兹特克黑曜石祭坛底座 ============ */
{
  const stepMat = new THREE.MeshStandardMaterial({
    color: 0x1c1714,
    metalness: 0.35,
    roughness: 0.55,
  });
  const s1 = new THREE.Mesh(new RoundedBoxGeometry(6.8, 0.38, 4.4, 2, 0.06), stepMat);
  s1.position.y = -1.65;
  const s2 = new THREE.Mesh(new RoundedBoxGeometry(5.6, 0.34, 3.6, 2, 0.05), stepMat);
  s2.position.y = -1.32;
  altarGroup.add(s1, s2);

  // 发光玛雅几何圆阵纹
  const glyphTex = makeCanvasTex(512, 512, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#1ff0b8';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(cx, cy, 225, 0, Math.PI * 2);
    g.stroke();
    g.strokeStyle = '#ffbf33';
    g.lineWidth = 4;
    g.beginPath();
    g.arc(cx, cy, 178, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 145, cy + Math.sin(a) * 145);
      g.lineTo(cx + Math.cos(a) * 225, cy + Math.sin(a) * 225);
      g.stroke();
    }
    g.save();
    g.translate(cx, cy);
    g.rotate(Math.PI / 4);
    g.strokeStyle = '#1ff0b8';
    g.strokeRect(-90, -90, 180, 180);
    g.restore();
  });
  const glyph = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 5.8),
    new THREE.MeshBasicMaterial({
      map: glyphTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glyph.rotation.x = -Math.PI / 2;
  glyph.position.y = -1.13;
  altarGroup.add(glyph);

  // 祭坛暖金光晕
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 6.5),
    new THREE.MeshBasicMaterial({
      map: makeRadialTex([
        [0, '#ffae2a55'],
        [0.45, '#1ff0b822'],
        [1, '#0000'],
      ]),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -1.12;
  altarGroup.add(glow);
}

/* ============ 构建 3 只黑曜石镶金阿兹特克宝箱 ============ */
function buildChest(index) {
  const root = new THREE.Group();
  const basePos = [
    new THREE.Vector3(-2.05, -0.42, -0.18),
    new THREE.Vector3(0, -0.25, 0.42),
    new THREE.Vector3(2.05, -0.42, -0.18),
  ][index];
  root.position.copy(basePos);
  const baseScale = index === 1 ? 1.06 : 0.88;
  root.scale.setScalar(baseScale);

  // 盒体
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x24170e,
    metalness: 0.55,
    roughness: 0.34,
  });
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.86, 1.12, 3, 0.08), bodyMat);
  body.position.y = 0;
  root.add(body);

  // 箱体内部发光宝藏底面
  const innerGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.32, 0.92),
    glowMat(0xffd24a, 0.8)
  );
  innerGlow.rotation.x = -Math.PI / 2;
  innerGlow.position.y = 0.44;
  root.add(innerGlow);

  // 四角与两侧黄金束带
  [-0.56, 0.56].forEach((x) => {
    const band = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.9, 1.18, 2, 0.03), M.gold);
    band.position.set(x, 0, 0);
    root.add(band);
  });
  const bottomTrim = new THREE.Mesh(new RoundedBoxGeometry(1.58, 0.1, 1.18, 2, 0.03), M.goldAntique);
  bottomTrim.position.y = -0.39;
  root.add(bottomTrim);
  const topTrim = new THREE.Mesh(new RoundedBoxGeometry(1.58, 0.09, 1.18, 2, 0.03), M.gold);
  topTrim.position.y = 0.42;
  root.add(topTrim);

  // 独立枢轴盒盖（合页在后缘 z = -0.56, y = 0.44）
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.44, -0.56);
  root.add(lidPivot);

  // 实心 D 形拱盖（ExtrudeGeometry 沿 X 轴挤出宽度 1.54，精确合页对齐）
  const archShape = new THREE.Shape();
  archShape.absarc(0, 0, 0.56, 0, Math.PI, false);
  archShape.lineTo(-0.56, 0);
  archShape.closePath();
  const archGeom = new THREE.ExtrudeGeometry(archShape, {
    depth: 1.52,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
    curveSegments: 24,
  });
  archGeom.rotateY(Math.PI / 2);
  archGeom.translate(-0.76, 0, 0.56);
  const lidMesh = new THREE.Mesh(archGeom, bodyMat);
  lidPivot.add(lidMesh);

  // 拱盖边缘金色压条（合缝前缘）
  const lidFrontRim = new THREE.Mesh(new RoundedBoxGeometry(1.58, 0.08, 0.08, 2, 0.02), M.gold);
  lidFrontRim.position.set(0, 0.02, 1.12);
  lidPivot.add(lidFrontRim);

  // 拱盖黄金束带
  [-0.56, 0.56].forEach((x) => {
    const archBand = new THREE.Mesh(
      new THREE.TorusGeometry(0.585, 0.06, 10, 28, Math.PI),
      M.gold
    );
    archBand.rotation.y = Math.PI / 2;
    archBand.position.set(x, 0, 0.56);
    lidPivot.add(archBand);
  });

  // 正面发光翡翠锁扣（随盒盖或崩飞）
  const lockGroup = new THREE.Group();
  lockGroup.position.set(0, 0.36, 0.62);
  const lockFrame = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.42, 0.14, 2, 0.05), M.goldBright);
  const lockGemMat = glowMat(0x1ff0b8, 1.7);
  const lockGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), lockGemMat);
  lockGem.position.z = 0.07;
  lockGroup.add(lockFrame, lockGem);
  root.add(lockGroup);

  // 悬浮的神秘翡翠大钻石（开箱后升起）
  const prizeGroup = new THREE.Group();
  prizeGroup.position.set(0, 0.38, 0);
  prizeGroup.scale.setScalar(0.001);
  const diamond = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.46, 0),
    new THREE.MeshStandardMaterial({
      color: 0x24ffbf,
      metalness: 0.25,
      roughness: 0.08,
      emissive: 0x0bd18b,
      emissiveIntensity: 0.9,
    })
  );
  diamond.scale.set(1, 1.28, 1);
  prizeGroup.add(diamond);

  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.54, 0.72, 32),
    glowMat(0xffe066, 1.7)
  );
  halo.material.side = THREE.DoubleSide;
  prizeGroup.add(halo);
  root.add(prizeGroup);

  // 底座选择光环
  const selectRing = new THREE.Mesh(
    new THREE.RingGeometry(0.95, 1.12, 40),
    glowMat(0x1ff0b8, 1.3)
  );
  selectRing.material.transparent = true;
  selectRing.material.opacity = 0.35;
  selectRing.rotation.x = -Math.PI / 2;
  selectRing.position.y = -0.58;
  root.add(selectRing);

  // 标记拾取对象
  root.traverse((o) => {
    if (o.isMesh) o.userData.chestIndex = index;
  });

  altarGroup.add(root);
  return {
    index,
    root,
    basePos,
    baseScale,
    lidPivot,
    lockGroup,
    lockGemMat,
    innerGlow,
    prizeGroup,
    diamond,
    halo,
    selectRing,
    hovered: false,
  };
}

const chests = [buildChest(0), buildChest(1), buildChest(2)];
shadowAll(altarGroup, true, true);

/* ============ 粒子系统 ============ */
const coins = createCoinFountain(altarGroup, { max: 230, floorY: -1.12, kind: 'coin' });
const dust = createAmbientDust(scene, 0xffd26a, 130, 9.5);

/* ============ 三选一开箱演出状态机 ============ */
let state = 'idle'; // idle | charging | bursting | won
let selectedIdx = 1;
let phaseTime = 0;
let lastChargeStep = 0;
let burstFlash = 0;
let modalTimer = 0;

function selectAndOpen(idx = 1) {
  if (state !== 'idle') return;
  audio.unlock();
  audio.playClick();
  selectedIdx = idx;
  state = 'charging';
  phaseTime = 0;
  lastChargeStep = 0;
  ui.showHint(false);
  ui.setCta('Abriendo tesoro…', true);
  ui.setStatus('Energía: <b>¡Cargando cofre!</b>');
}

function resetChests() {
  clearTimeout(modalTimer);
  state = 'idle';
  phaseTime = 0;
  lastChargeStep = 0;
  burstFlash = 0;
  burstLight.intensity = 0;
  coins.clear();
  chests.forEach((c) => {
    c.root.position.copy(c.basePos);
    c.root.scale.setScalar(c.baseScale);
    c.root.rotation.set(0, 0, 0);
    c.root.visible = true;
    c.lidPivot.rotation.x = 0;
    c.lockGroup.visible = true;
    c.lockGroup.position.set(0, 0.36, 0.62);
    c.lockGroup.rotation.set(0, 0, 0);
    c.lockGemMat.color.setHex(0x1ff0b8).multiplyScalar(1.7);
    c.innerGlow.material.color.setHex(0xffd24a).multiplyScalar(0.8);
    c.prizeGroup.position.set(0, 0.38, 0);
    c.prizeGroup.scale.setScalar(0.001);
  });
  ui.setCta('¡Abrir Cofre Dorado!', false);
  ui.setStatus('Cofres listos: <b>3 / 3</b>');
  ui.showHint(true, '👆 ¡Elige 1 de los 3 cofres!');
}

ui.ctaBtn.addEventListener('click', () => selectAndOpen(1));

const pickTargets = chests.map((c) => c.root);
canvas.addEventListener('pointermove', (e) => {
  if (state !== 'idle') {
    canvas.classList.remove('hover');
    return;
  }
  const hits = stage.pick(e.clientX, e.clientY, pickTargets);
  const hitIdx = hits.length > 0 ? hits[0].object.userData.chestIndex : -1;
  chests.forEach((c) => (c.hovered = c.index === hitIdx));
  canvas.classList.toggle('hover', hitIdx >= 0);
  if (hitIdx >= 0) audio.playHover();
});

canvas.addEventListener('pointerdown', (e) => {
  if (state !== 'idle') return;
  audio.unlock();
  const hits = stage.pick(e.clientX, e.clientY, pickTargets);
  if (hits.length > 0 && hits[0].object.userData.chestIndex != null) {
    selectAndOpen(hits[0].object.userData.chestIndex);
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

  if (state === 'idle') {
    chests.forEach((c, i) => {
      const floatY = Math.sin(elapsed * 2.1 + i * 1.4) * 0.08;
      const hoverBoost = c.hovered ? 0.16 : 0;
      c.root.position.y = c.basePos.y + floatY + hoverBoost;
      c.root.scale.lerp(new THREE.Vector3().setScalar(c.baseScale * (c.hovered ? 1.1 : 1)), dt * 8);
      c.root.rotation.y = Math.sin(elapsed * 0.8 + i) * 0.08;
      c.selectRing.material.opacity = c.hovered ? 0.85 : 0.25 + Math.sin(elapsed * 3 + i) * 0.12;
      c.lockGemMat.color.setHex(0x1ff0b8).multiplyScalar(c.hovered ? 2.5 : 1.55);
    });
  } else if (state === 'charging') {
    phaseTime += dt;
    const p = clamp(phaseTime / 1.45, 0, 1);
    const step = Math.min(3, Math.floor(p * 3) + 1);
    if (step !== lastChargeStep) {
      lastChargeStep = step;
      audio.playChargeStep(step);
      stage.shake(0.22 + step * 0.14);
      ui.setStatus(`⚡ Rompiendo sello <b>${step} / 3</b>…`);
    }

    chests.forEach((c) => {
      if (c.index === selectedIdx) {
        c.root.position.lerp(new THREE.Vector3(0, -0.05, 0.72), dt * 5.2);
        const s = THREE.MathUtils.lerp(c.root.scale.x, 1.38, dt * 4.5);
        c.root.scale.setScalar(s);
        // 渐强震颤
        const amp = 0.04 + p * 0.14;
        c.root.rotation.z = Math.sin(elapsed * (35 + p * 35)) * amp;
        c.root.rotation.y = Math.sin(elapsed * 18) * 0.06;
        c.lockGemMat.color.setHex(0xfff4c2).multiplyScalar(2.0 + p * 2.2);
        c.innerGlow.material.color.setHex(0xffe066).multiplyScalar(1.2 + p * 2.0);
      } else {
        // 未选中宝箱退后缩小
        const backX = c.basePos.x * 1.18;
        c.root.position.lerp(new THREE.Vector3(backX, c.basePos.y - 0.15, -1.55), dt * 4.5);
        c.root.scale.lerp(new THREE.Vector3().setScalar(0.62), dt * 4.5);
        c.selectRing.material.opacity = 0.05;
      }
    });

    if (p >= 1) {
      state = 'bursting';
      phaseTime = 0;
      burstFlash = 1.0;
      audio.playChestBurst();
      audio.playMegaWin();
      stage.shake(1.2);
      stage.punchZoom(0.92);
      ui.setStatus('💎 <b>¡TESORO LEGENDARIO ABIERTO!</b>');
      coins.burst(new THREE.Vector3(0, 0.45, 0.85), 145, {
        vx: 4.8,
        vyMin: 5.0,
        vyMax: 10.6,
        vzMin: 0.8,
        vzMax: 4.8,
      });
      setTimeout(() => {
        if (state === 'bursting' || state === 'won') {
          coins.burst(new THREE.Vector3(0, 0.5, 0.9), 80, {
            vx: 4.4,
            vyMin: 4.4,
            vyMax: 9.0,
            vzMin: 0.6,
            vzMax: 4.2,
          });
        }
      }, 380);
      modalTimer = setTimeout(() => {
        if (state === 'bursting') {
          state = 'won';
          ui.openWinModal();
        }
      }, 720);
    }
  } else if (state === 'bursting' || state === 'won') {
    phaseTime += dt;
    const c = chests[selectedIdx];
    c.root.rotation.z *= 0.85;
    c.root.rotation.y *= 0.9;
    // 盒盖向后猛然弹开 115°
    const lidP = clamp(phaseTime / 0.42, 0, 1);
    c.lidPivot.rotation.x = -easeOutBack(lidP, 2.0) * 2.02;
    // 锁扣崩飞
    c.lockGroup.position.y += dt * 4.5;
    c.lockGroup.position.z += dt * 5.2;
    c.lockGroup.rotation.x += dt * 11;
    if (phaseTime > 0.55) c.lockGroup.visible = false;

    // 翡翠大钻石升起旋转
    const dp = clamp(phaseTime / 0.72, 0, 1);
    c.prizeGroup.scale.setScalar(Math.max(0.001, easeOutBack(dp, 1.8) * 1.15));
    c.prizeGroup.position.y = 0.45 + easeOutCubic(dp) * 1.38 + Math.sin(elapsed * 2.8) * 0.06;
    c.diamond.rotation.y += dt * 2.4;
    c.halo.rotation.z -= dt * 1.4;
  }

  if (burstFlash > 0) {
    burstFlash = Math.max(0, burstFlash - dt * 0.85);
    burstLight.intensity = burstFlash * 40;
  }

  coins.update(dt);
  dust.update(dt, elapsed);
  stage.render(dt);
}

requestAnimationFrame(tick);
