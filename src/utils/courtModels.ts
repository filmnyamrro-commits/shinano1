import * as THREE from 'three';

export const COURT_LEN = 28;
export const COURT_WID = 15;
export const RIM_X = 12.6;
export const RIM_Y = 3.05;
export const BALL_R = 0.24;

export interface PlayerRig {
  root: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  hairGroup: THREE.Group;
  headband: THREE.Mesh;
  jerseyMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  auraMat: THREE.MeshBasicMaterial;
  auraRing: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  clipboardMesh?: THREE.Mesh;
  bellyMesh: THREE.Mesh;
  samuraiHat: THREE.Group;
  samuraiSheath: THREE.Group;
  katanaHandGroup: THREE.Group;
  alienHeadGroup: THREE.Group;
  chainsawHelmetGroup: THREE.Group;
  chainsawBladeGroup: THREE.Group;
  goatHeadGroup: THREE.Group;
  nameSprite: THREE.Sprite;
  nameCanvas: HTMLCanvasElement;
  nameTexture: THREE.CanvasTexture;
  lastTag: string;
  tPos: THREE.Vector3;
  tYaw: number;
  tPitch: number;
  tTorsoZ: number;
  tTorsoX: number;
  tLArmZ: number;
  tRArmZ: number;
  tLElbowZ: number;
  tRElbowZ: number;
  tLLegZ: number;
  tRLegZ: number;
  tLKneeZ: number;
  tRKneeZ: number;
  tBodyBulk: number;
  tBellyScale: number;
  tHeightScale: number;
  tWidthScale: number;
}

export interface HoopRig {
  root: THREE.Group;
  rimMesh: THREE.Mesh;
  netGroup: THREE.Group;
  backboardGroup: THREE.Group;
  rimWorldPos: THREE.Vector3;
  shotClockCanvas: HTMLCanvasElement;
  shotClockTex: THREE.CanvasTexture;
  lastClockVal: string;
}

export function createCourtTextures(maxAnisotropy: number): {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  // 1. High-resolution Maple Hardwood Color Map
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#c48347';
  ctx.fillRect(0, 0, W, H);

  const plankRows = 44;
  const plankH = H / plankRows;
  for (let r = 0; r < plankRows; r++) {
    const y = r * plankH;
    let x = -((r * 79) % 160);
    while (x < W) {
      const pw = 115 + ((r * 41 + Math.floor(x)) % 95);
      const tone = ((r * 17 + Math.floor(x / 27)) % 9) - 4;
      const red = Math.min(242, Math.max(162, 204 + tone * 4));
      const grn = Math.min(202, Math.max(115, 142 + tone * 3));
      const blu = Math.min(130, Math.max(58, 80 + tone * 2));
      ctx.fillStyle = `rgb(${red},${grn},${blu})`;
      ctx.fillRect(x, y, pw, plankH - 1);

      // Subtle wood grain fibers inside plank
      ctx.strokeStyle = 'rgba(110, 56, 20, 0.08)';
      ctx.lineWidth = 1;
      for (let g = 1; g <= 2; g++) {
        ctx.beginPath();
        ctx.moveTo(x + 4, y + (plankH * g) / 3);
        ctx.lineTo(x + pw - 4, y + (plankH * g) / 3 + ((tone % 3) - 1));
        ctx.stroke();
      }

      ctx.strokeStyle = 'rgba(58, 28, 8, 0.22)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x, y, pw, plankH);
      x += pw;
    }
  }

  // Two-tone darker stained border apron around outer edge
  ctx.strokeStyle = 'rgba(20, 30, 52, 0.92)';
  ctx.lineWidth = 36;
  ctx.strokeRect(18, 18, W - 36, H - 36);

  // Subtle arena overhead spotlight gradient on varnish
  const sheen = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, W * 0.56);
  sheen.addColorStop(0, 'rgba(255, 245, 224, 0.16)');
  sheen.addColorStop(0.65, 'rgba(255, 220, 180, 0.04)');
  sheen.addColorStop(1, 'rgba(15, 10, 6, 0.24)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, W, H);

  const pxPerMeterX = W / COURT_LEN;
  const pxPerMeterY = H / COURT_WID;

  // Painted keys (Home Navy & Rival Crimson) with crisp bevel border
  const keyLenPx = 5.8 * pxPerMeterX;
  const keyWidPx = 4.9 * pxPerMeterY;
  const keyTopY = (H - keyWidPx) / 2;

  ctx.fillStyle = 'rgba(22, 54, 114, 0.88)';
  ctx.fillRect(36, keyTopY, keyLenPx - 36, keyWidPx);
  ctx.fillStyle = 'rgba(142, 24, 34, 0.88)';
  ctx.fillRect(W - keyLenPx, keyTopY, keyLenPx - 36, keyWidPx);

  // Court Markings
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Half-court line
  ctx.beginPath();
  ctx.moveTo(W / 2, 36);
  ctx.lineTo(W / 2, H - 36);
  ctx.stroke();

  // Center circle & crest
  ctx.fillStyle = '#0c1324';
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#f97316';
  ctx.stroke();

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(W / 2, H / 2, 110, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 44px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SHINANO', W / 2, H / 2 - 12);
  ctx.fillStyle = '#fb923c';
  ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('BASKETBALL ARENA', W / 2, H / 2 + 24);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 5;

  const ftRadius = keyWidPx / 2;
  // Left key + free-throw semicircle + dashed bottom + lane ticks + restricted arc
  ctx.strokeRect(36, keyTopY, keyLenPx - 36, keyWidPx);
  ctx.beginPath();
  ctx.arc(keyLenPx, H / 2, ftRadius, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.save();
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.arc(keyLenPx, H / 2, ftRadius, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();
  ctx.restore();

  // Right key + free-throw semicircle + dashed
  ctx.strokeRect(W - keyLenPx, keyTopY, keyLenPx - 36, keyWidPx);
  ctx.beginPath();
  ctx.arc(W - keyLenPx, H / 2, ftRadius, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();
  ctx.save();
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.arc(W - keyLenPx, H / 2, ftRadius, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.restore();

  // Lane hash marks
  [125, 200, 275, 350].forEach((offset) => {
    ctx.beginPath();
    ctx.moveTo(36 + offset, keyTopY - 12);
    ctx.lineTo(36 + offset, keyTopY);
    ctx.moveTo(36 + offset, keyTopY + keyWidPx);
    ctx.lineTo(36 + offset, keyTopY + keyWidPx + 12);
    ctx.moveTo(W - 36 - offset, keyTopY - 12);
    ctx.lineTo(W - 36 - offset, keyTopY);
    ctx.moveTo(W - 36 - offset, keyTopY + keyWidPx);
    ctx.lineTo(W - 36 - offset, keyTopY + keyWidPx + 12);
    ctx.stroke();
  });

  // 3-Point Arcs + Restricted Area Arcs
  const leftHoopPxX = 1.4 * pxPerMeterX;
  const rightHoopPxX = W - 1.4 * pxPerMeterX;
  const arcR = 6.75 * pxPerMeterY;

  ctx.beginPath();
  ctx.arc(leftHoopPxX, H / 2, 1.25 * pxPerMeterY, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(rightHoopPxX, H / 2, 1.25 * pxPerMeterY, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(leftHoopPxX, H / 2, arcR, -Math.PI * 0.42, Math.PI * 0.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(36, H / 2 - Math.sin(Math.PI * 0.42) * arcR);
  ctx.lineTo(
    leftHoopPxX + Math.cos(Math.PI * 0.42) * arcR,
    H / 2 - Math.sin(Math.PI * 0.42) * arcR
  );
  ctx.moveTo(36, H / 2 + Math.sin(Math.PI * 0.42) * arcR);
  ctx.lineTo(
    leftHoopPxX + Math.cos(Math.PI * 0.42) * arcR,
    H / 2 + Math.sin(Math.PI * 0.42) * arcR
  );
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(rightHoopPxX, H / 2, arcR, Math.PI - Math.PI * 0.42, Math.PI + Math.PI * 0.42);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(W - 36, H / 2 - Math.sin(Math.PI * 0.42) * arcR);
  ctx.lineTo(
    rightHoopPxX - Math.cos(Math.PI * 0.42) * arcR,
    H / 2 - Math.sin(Math.PI * 0.42) * arcR
  );
  ctx.moveTo(W - 36, H / 2 + Math.sin(Math.PI * 0.42) * arcR);
  ctx.lineTo(
    rightHoopPxX - Math.cos(Math.PI * 0.42) * arcR,
    H / 2 + Math.sin(Math.PI * 0.42) * arcR
  );
  ctx.stroke();

  const colorMap = new THREE.CanvasTexture(canvas);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = maxAnisotropy;
  colorMap.needsUpdate = true;

  // 2. Bump Map (plank seam micro-grooves)
  const bCanvas = document.createElement('canvas');
  bCanvas.width = 512;
  bCanvas.height = 512;
  const bCtx = bCanvas.getContext('2d')!;
  bCtx.fillStyle = '#d8d8d8';
  bCtx.fillRect(0, 0, 512, 512);
  bCtx.strokeStyle = '#404040';
  bCtx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const y = (i / 22) * 512;
    bCtx.beginPath();
    bCtx.moveTo(0, y);
    bCtx.lineTo(512, y);
    bCtx.stroke();
    for (let s = 0; s < 4; s++) {
      const x = ((s * 128 + i * 53) % 512);
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x, y + 512 / 22);
      bCtx.stroke();
    }
  }
  const bumpMap = new THREE.CanvasTexture(bCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(4, 2);
  bumpMap.anisotropy = maxAnisotropy;

  // 3. Roughness Map (varnished glossy center, slightly satin painted keys)
  const rCanvas = document.createElement('canvas');
  rCanvas.width = 512;
  rCanvas.height = 256;
  const rCtx = rCanvas.getContext('2d')!;
  rCtx.fillStyle = '#4a4a4a'; // low-ish roughness = glossy hardwood
  rCtx.fillRect(0, 0, 512, 256);
  rCtx.fillStyle = '#7c7c7c'; // painted keys slightly less glossy
  rCtx.fillRect(0, 82, 108, 92);
  rCtx.fillRect(404, 82, 108, 92);
  const roughnessMap = new THREE.CanvasTexture(rCanvas);
  roughnessMap.anisotropy = maxAnisotropy;

  return { colorMap, bumpMap, roughnessMap };
}

export function createBasketballTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ea580c';
  ctx.fillRect(0, 0, 512, 256);

  ctx.fillStyle = 'rgba(110, 38, 12, 0.28)';
  for (let i = 0; i < 1100; i++) {
    const px = (i * 97) % 512;
    const py = (i * 53) % 256;
    ctx.fillRect(px, py, 2, 2);
  }

  ctx.strokeStyle = '#181512';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.moveTo(128, 0);
  ctx.lineTo(128, 256);
  ctx.moveTo(384, 0);
  ctx.lineTo(384, 256);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(256, 128, 128, 110, 0, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createRibbonBannerTexture(
  label: string,
  accentHex: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 1024, 128);

  const grad = ctx.createLinearGradient(0, 0, 1024, 0);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, accentHex);
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 12);
  ctx.fillRect(0, 116, 1024, 12);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 54px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 512, 66);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function buildHoop(
  side: 'LEFT' | 'RIGHT',
  castShadow: boolean,
  maxAnisotropy: number
): HoopRig {
  const dir = side === 'LEFT' ? 1 : -1;
  const baseX = side === 'LEFT' ? -RIM_X - 1.7 : RIM_X + 1.7;
  const root = new THREE.Group();
  root.position.set(baseX, 0, 0);

  const poleMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.35,
    metalness: 0.85,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: side === 'LEFT' ? '#1e3a8a' : '#991b1b',
    roughness: 0.65,
    metalness: 0.08,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.36,
    roughness: 0.06,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.3,
    metalness: 0.25,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#ea580c',
    roughness: 0.28,
    metalness: 0.82,
  });

  // Heavy Padded Stanchion Base grounded at y = 0
  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.05, 1.1), padMat);
  baseBox.position.set(0, 0.525, 0);
  baseBox.castShadow = castShadow;
  baseBox.receiveShadow = true;
  root.add(baseBox);

  // Angled hydraulic mast + diagonal stabilizer strut
  const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 3.65, 16), poleMat);
  upright.position.set(0, 1.825, 0);
  upright.castShadow = castShadow;
  root.add(upright);

  const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.45, 10), poleMat);
  strut.position.set(dir * 0.45, 2.8, 0);
  strut.rotation.z = -dir * 0.72;
  root.add(strut);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.17, 0.22), poleMat);
  arm.position.set(dir * 0.76, 3.46, 0);
  arm.castShadow = castShadow;
  root.add(arm);

  // Tempered-glass Backboard Assembly
  const backboardGroup = new THREE.Group();
  backboardGroup.position.set(dir * 1.38, 3.35, 0);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.18, 1.88), glassMat);
  backboardGroup.add(glass);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 1.94), trimMat);
  topBar.position.y = 0.59;
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 1.94), padMat);
  botBar.position.y = -0.59;
  const lBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.2, 0.05), trimMat);
  lBar.position.z = -0.94;
  const rBar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.2, 0.05), trimMat);
  rBar.position.z = 0.94;
  backboardGroup.add(topBar, botBar, lBar, rBar);

  // Shooter's Orange Square
  const sqTop = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.035, 0.58), rimMat);
  sqTop.position.set(dir * 0.01, 0.12, 0);
  const sqBot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.035, 0.58), rimMat);
  sqBot.position.set(dir * 0.01, -0.28, 0);
  const sqL = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.42, 0.035), rimMat);
  sqL.position.set(dir * 0.01, -0.08, -0.28);
  const sqR = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.42, 0.035), rimMat);
  sqR.position.set(dir * 0.01, -0.08, 0.28);
  backboardGroup.add(sqTop, sqBot, sqL, sqR);

  // Digital 24s Shot Clock mounted atop Backboard
  const shotClockCanvas = document.createElement('canvas');
  shotClockCanvas.width = 256;
  shotClockCanvas.height = 128;
  const shotClockTex = new THREE.CanvasTexture(shotClockCanvas);
  shotClockTex.colorSpace = THREE.SRGBColorSpace;
  shotClockTex.anisotropy = maxAnisotropy;

  const scBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.72), poleMat);
  scBox.position.set(-dir * 0.1, 0.88, 0);
  const scFaceMat = new THREE.MeshBasicMaterial({ map: shotClockTex });
  const scFace = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.4), scFaceMat);
  scFace.position.set(-dir * 0.1 + dir * 0.125, 0.88, 0);
  scFace.rotation.y = dir * (Math.PI / 2);
  backboardGroup.add(scBox, scFace);

  root.add(backboardGroup);

  // Rim Torus
  const rimLocalX = dir * 1.7;
  const rimMesh = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.032, 14, 30), rimMat);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.set(rimLocalX, RIM_Y, 0);
  rimMesh.castShadow = castShadow;
  root.add(rimMesh);

  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.14), rimMat);
  bracket.position.set(rimLocalX - dir * 0.26, RIM_Y, 0);
  root.add(bracket);

  // Net Group
  const netGroup = new THREE.Group();
  netGroup.position.set(rimLocalX, RIM_Y, 0);
  const netMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.72,
    metalness: 0.05,
  });
  const cords = 12;
  for (let i = 0; i < cords; i++) {
    const angle = (i / cords) * Math.PI * 2;
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.006, 0.48, 6), netMat);
    cord.position.set(Math.cos(angle) * 0.19, -0.24, Math.sin(angle) * 0.19);
    cord.rotation.z = Math.cos(angle) * 0.22;
    cord.rotation.x = -Math.sin(angle) * 0.22;
    netGroup.add(cord);
  }
  const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.009, 6, 18), netMat);
  midRing.rotation.x = Math.PI / 2;
  midRing.position.y = -0.24;
  const lowRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.009, 6, 18), netMat);
  lowRing.rotation.x = Math.PI / 2;
  lowRing.position.y = -0.46;
  netGroup.add(midRing, lowRing);
  root.add(netGroup);

  const rimWorldPos = new THREE.Vector3(baseX + rimLocalX, RIM_Y, 0);
  return {
    root,
    rimMesh,
    netGroup,
    backboardGroup,
    rimWorldPos,
    shotClockCanvas,
    shotClockTex,
    lastClockVal: '',
  };
}

export function updateHoopShotClock(hoop: HoopRig, value: string, urgent: boolean): void {
  const key = `${value}|${urgent}`;
  if (hoop.lastClockVal === key) return;
  hoop.lastClockVal = key;

  const ctx = hoop.shotClockCanvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = urgent ? '#ef4444' : '#fb923c';
  ctx.font = '800 76px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(value, 128, 68);
  hoop.shotClockTex.needsUpdate = true;
}

export type CharacterStyle = 'PLAYER' | 'COACH_SACHIO' | 'BALDY_REF';

export function buildRealisticPlayerRig(
  jerseyHex: string,
  accentHex: string,
  auraHex: string,
  skinHex: string,
  castShadow: boolean,
  style: CharacterStyle = 'PLAYER'
): PlayerRig {
  const root = new THREE.Group();

  // Contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.45, 22), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.015;
  root.add(shadowDisc);

  // Aura ring
  const auraMat = new THREE.MeshBasicMaterial({
    color: auraHex,
    transparent: true,
    opacity: style === 'PLAYER' ? 0.72 : 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 28), auraMat);
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.025;
  root.add(auraRing);

  const jerseyMat = new THREE.MeshStandardMaterial({
    color: jerseyHex,
    roughness: 0.58,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    roughness: 0.35,
    metalness: 0.28,
    emissive: accentHex,
    emissiveIntensity: 0.16,
  });
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: skinHex,
    roughness: style === 'BALDY_REF' ? 0.25 : 0.62,
    metalness: 0.03,
    clearcoat: style === 'BALDY_REF' ? 0.85 : 0.08,
    clearcoatRoughness: 0.15,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: style === 'PLAYER' ? jerseyHex : '#0f172a',
    roughness: 0.65,
    metalness: 0.05,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.42,
    metalness: 0.18,
  });
  const sockMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.75,
  });

  // Articulated Legs: Hip Pivot (y = 0.88) -> Thigh -> Knee Pivot -> Calf + Sock + Detailed Sneaker
  const makeLeg = (zOffset: number) => {
    const legPivot = new THREE.Group();
    legPivot.position.set(0, 0.88, zOffset);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.115, 0.38, 14),
      pantsMat
    );
    thigh.position.y = -0.19;
    thigh.castShadow = castShadow;
    legPivot.add(thigh);

    // Shorts hem trim for players
    if (style === 'PLAYER') {
      const hem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.122, 0.122, 0.04, 14),
        accentMat
      );
      hem.position.y = -0.35;
      legPivot.add(hem);
    }

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.38, 0);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), style === 'PLAYER' ? skinMat : pantsMat);
    kneePivot.add(kneeCap);

    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.065, 0.34, 12),
      style === 'PLAYER' ? skinMat : pantsMat
    );
    calf.position.y = -0.17;
    calf.castShadow = castShadow;
    kneePivot.add(calf);

    if (style === 'PLAYER') {
      const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.13, 12), sockMat);
      sock.position.y = -0.34;
      kneePivot.add(sock);
    }

    // Multi-part Basketball Sneaker (upper, toe box, midsole, outsole accent)
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.135), shoeMat);
    shoeUpper.position.set(0.045, -0.43, 0);
    shoeUpper.castShadow = castShadow;

    const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), shoeMat);
    toeCap.scale.set(1.25, 0.72, 0.98);
    toeCap.position.set(0.15, -0.445, 0);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.036, 0.145), accentMat);
    sole.position.set(0.06, -0.482, 0);

    kneePivot.add(shoeUpper, toeCap, sole);
    legPivot.add(kneePivot);
    return { legPivot, kneePivot };
  };

  const lLeg = makeLeg(-0.14);
  const rLeg = makeLeg(0.14);
  root.add(lLeg.legPivot, rLeg.legPivot);

  // Sculpted Athletic Torso (pivots at waist y = 0.88)
  const torsoGroup = new THREE.Group();
  torsoGroup.position.set(0, 0.88, 0);

  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.18, 14), pantsMat);
  pelvis.scale.set(0.9, 1, 1.28);
  pelvis.position.y = 0.09;
  torsoGroup.add(pelvis);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.175, 0.56, 16), jerseyMat);
  chest.scale.set(0.84, 1, 1.24);
  chest.position.y = 0.44;
  chest.castShadow = castShadow;
  torsoGroup.add(chest);

  // Referee vertical stripes for Baldy
  if (style === 'BALDY_REF') {
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65 });
    [-0.18, -0.06, 0.06, 0.18].forEach((zOff) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.39, 0.54, 0.038), stripeMat);
      bar.position.set(0, 0.44, zOff);
      torsoGroup.add(bar);
    });
    // Whistle lanyard + metal whistle
    const whistle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.07, 8),
      new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.9, roughness: 0.2 })
    );
    whistle.position.set(0.22, 0.6, 0);
    whistle.rotation.z = Math.PI / 2;
    torsoGroup.add(whistle);
  } else {
    // Athletic Chest Sash / V-trim
    const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.246, 0.228, 0.12, 16), accentMat);
    stripe.scale.set(0.84, 1, 1.24);
    stripe.position.y = 0.52;
    torsoGroup.add(stripe);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 18), accentMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.72;
    torsoGroup.add(collar);
  }

  // Heavy Foodie Protruding Belly (hidden unless Foodie class)
  const bellyMesh = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 14), jerseyMat);
  bellyMesh.position.set(0.14, 0.34, 0);
  bellyMesh.scale.set(0.85, 0.92, 1.05);
  bellyMesh.castShadow = castShadow;
  bellyMesh.visible = false;
  torsoGroup.add(bellyMesh);

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.082, 0.12, 12), skinMat);
  neck.position.y = 0.76;
  torsoGroup.add(neck);

  // Sculpted Head Group (cranium + jaw + nose + ears + eyes + brows + hair/bald dome)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.95, 0);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.195, 20, 18), skinMat);
  cranium.scale.set(1.02, 1.08, 0.95);
  cranium.castShadow = castShadow;
  headGroup.add(cranium);

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.18), skinMat);
  jaw.position.set(0.04, -0.1, 0);
  headGroup.add(jaw);

  // Nose & Ears
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.08, 8), skinMat);
  nose.rotation.z = -Math.PI / 2;
  nose.position.set(0.2, -0.02, 0);
  headGroup.add(nose);

  [-0.185, 0.185].forEach((ez) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.038, 8, 8), skinMat);
    ear.scale.set(0.6, 1.1, 0.5);
    ear.position.set(0, -0.01, ez);
    headGroup.add(ear);
  });

  // Eyes & Determined Eyebrows
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
  const browMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
  [-0.068, 0.068].forEach((ez, idx) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), eyeMat);
    eye.position.set(0.182, 0.03, ez);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.018, 0.065), browMat);
    brow.position.set(0.188, 0.068, ez);
    brow.rotation.x = idx === 0 ? 0.18 : -0.18;
    headGroup.add(eye, brow);
  });

  // Headband (players only)
  const headband = new THREE.Mesh(new THREE.CylinderGeometry(0.204, 0.204, 0.055, 20), accentMat);
  headband.position.y = 0.08;
  headband.visible = style === 'PLAYER';
  headGroup.add(headband);

  // Hair Group (hidden for BALDY_REF so his glossy dome shines!)
  const hairGroup = new THREE.Group();
  if (style === 'BALDY_REF') {
    // Shiny bald dome highlight ring + angry ref mustache/brows
    const shineRing = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 10),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4 })
    );
    shineRing.scale.set(1.2, 0.4, 1.2);
    shineRing.position.set(0.06, 0.18, -0.05);
    hairGroup.add(shineRing);
  } else {
    const hairMat = new THREE.MeshStandardMaterial({
      color: style === 'COACH_SACHIO' ? '#1e293b' : '#0f172a',
      roughness: 0.72,
    });
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.203, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      hairMat
    );
    cap.position.y = 0.03;
    hairGroup.add(cap);

    // Stylish athletic hair spikes
    for (let s = 0; s < 5; s++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 7), hairMat);
      spike.position.set(-0.04 + s * 0.038, 0.21, ((s % 2) - 0.5) * 0.09);
      spike.rotation.z = -0.25;
      hairGroup.add(spike);
    }

    if (style === 'COACH_SACHIO') {
      // Coach glasses frame!
      const glassesMat = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        metalness: 0.85,
        roughness: 0.2,
      });
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.045, 0.21), glassesMat);
      frame.position.set(0.195, 0.03, 0);
      hairGroup.add(frame);
    }
  }
  headGroup.add(hairGroup);

  // Retired Samurai Woven Kasa Hat (hidden unless RETIRED_SAMURAI class)
  const samuraiHat = new THREE.Group();
  const strawMat = new THREE.MeshStandardMaterial({
    color: '#d97706',
    roughness: 0.82,
    metalness: 0.04,
  });
  const hatGoldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    roughness: 0.28,
    metalness: 0.8,
  });
  const kasaCone = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.22, 22, 1, true), strawMat);
  kasaCone.material.side = THREE.DoubleSide;
  kasaCone.position.y = 0.21;
  kasaCone.castShadow = castShadow;
  const kasaRim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.018, 8, 24), hatGoldMat);
  kasaRim.rotation.x = Math.PI / 2;
  kasaRim.position.y = 0.1;
  const kasaCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), hatGoldMat);
  kasaCap.scale.set(1, 0.55, 1);
  kasaCap.position.y = 0.31;
  samuraiHat.add(kasaCone, kasaRim, kasaCap);
  samuraiHat.visible = false;
  headGroup.add(samuraiHat);

  // Tall Alien Head Features (glowing lime alien visor eyes, alien dome crest & twin antennae)
  const alienHeadGroup = new THREE.Group();
  const alienGlowMat = new THREE.MeshStandardMaterial({
    color: '#a3e635',
    emissive: '#84cc16',
    emissiveIntensity: 0.85,
    roughness: 0.25,
    metalness: 0.2,
  });
  const alienSkinShellMat = new THREE.MeshPhysicalMaterial({
    color: '#65a30d',
    roughness: 0.35,
    metalness: 0.12,
    clearcoat: 0.7,
  });
  const alienCrest = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    alienSkinShellMat
  );
  alienCrest.position.set(-0.01, 0.05, 0);
  alienCrest.scale.set(1.12, 1.32, 0.96);
  alienHeadGroup.add(alienCrest);

  [-0.072, 0.072].forEach((ez, idx) => {
    const aEye = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 10), alienGlowMat);
    aEye.scale.set(0.58, 0.72, 1.25);
    aEye.position.set(0.184, 0.032, ez);
    aEye.rotation.y = idx === 0 ? 0.34 : -0.34;
    aEye.rotation.z = 0.18;
    alienHeadGroup.add(aEye);

    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.28, 8), alienSkinShellMat);
    stalk.position.set(-0.02, 0.34, ez * 1.45);
    stalk.rotation.x = idx === 0 ? -0.26 : 0.26;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), alienGlowMat);
    bulb.position.set(-0.02, 0.48, ez * 1.95);
    alienHeadGroup.add(stalk, bulb);
  });
  alienHeadGroup.visible = false;
  headGroup.add(alienHeadGroup);

  // Chainsaw Dasher Helmet Crest & Hazard Visor (hidden unless CHAINSAW_DASHER class)
  const chainsawHelmetGroup = new THREE.Group();
  const csBodyMat = new THREE.MeshStandardMaterial({
    color: '#ea580c',
    roughness: 0.32,
    metalness: 0.48,
  });
  const csYellowMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    roughness: 0.28,
    metalness: 0.38,
    emissive: '#f59e0b',
    emissiveIntensity: 0.25,
  });
  const csSteelMat = new THREE.MeshPhysicalMaterial({
    color: '#e2e8f0',
    metalness: 0.92,
    roughness: 0.16,
    clearcoat: 0.9,
  });
  const csHelmCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.214, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    csBodyMat
  );
  csHelmCap.position.y = 0.03;
  const csVisor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.068, 0.26), csYellowMat);
  csVisor.position.set(0.185, 0.035, 0);
  const csHeadBar = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.036), csSteelMat);
  csHeadBar.position.set(0.22, 0.24, 0);
  csHeadBar.rotation.z = -0.12;
  const csHeadFin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.14), csBodyMat);
  csHeadFin.position.set(0.02, 0.24, 0);
  const csHeadTip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.038, 12), csYellowMat);
  csHeadTip.rotation.x = Math.PI / 2;
  csHeadTip.position.set(0.40, 0.22, 0);
  chainsawHelmetGroup.add(csHelmCap, csVisor, csHeadBar, csHeadFin, csHeadTip);
  chainsawHelmetGroup.visible = false;
  headGroup.add(chainsawHelmetGroup);

  // The GOAT Championship Crown, Curved Golden Horns & Goatee (hidden unless THE_GOAT class)
  const goatHeadGroup = new THREE.Group();
  const goatGoldMat = new THREE.MeshPhysicalMaterial({
    color: '#fbbf24',
    emissive: '#d97706',
    emissiveIntensity: 0.35,
    metalness: 0.92,
    roughness: 0.18,
    clearcoat: 0.9,
  });
  const goatHornMat = new THREE.MeshStandardMaterial({
    color: '#fde68a',
    emissive: '#f59e0b',
    emissiveIntensity: 0.22,
    metalness: 0.55,
    roughness: 0.28,
  });
  const crownBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.15, 0.1, 16, 1, true),
    goatGoldMat
  );
  crownBase.material.side = THREE.DoubleSide;
  crownBase.position.y = 0.21;
  goatHeadGroup.add(crownBase);

  for (let p = 0; p < 5; p++) {
    const angle = (p / 5) * Math.PI * 2;
    const prong = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 6), goatGoldMat);
    prong.position.set(Math.cos(angle) * 0.145, 0.295, Math.sin(angle) * 0.145);
    goatHeadGroup.add(prong);
  }
  const crownGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.038, 0),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' })
  );
  crownGem.position.set(0.16, 0.22, 0);
  goatHeadGroup.add(crownGem);

  // Sweeping Golden Goat Horns (left & right)
  [-1, 1].forEach((side) => {
    const hornLower = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.24, 10), goatHornMat);
    hornLower.position.set(-0.04, 0.23, side * 0.17);
    hornLower.rotation.x = side * 0.55;
    hornLower.rotation.z = 0.52;
    const hornTip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.18, 10), goatGoldMat);
    hornTip.position.set(-0.14, 0.34, side * 0.26);
    hornTip.rotation.x = side * 0.85;
    hornTip.rotation.z = 1.05;
    goatHeadGroup.add(hornLower, hornTip);
  });

  // Championship Goatee on Chin
  const goatee = new THREE.Mesh(
    new THREE.ConeGeometry(0.052, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.72 })
  );
  goatee.rotation.x = Math.PI;
  goatee.rotation.z = 0.18;
  goatee.position.set(0.16, -0.21, 0);
  goatHeadGroup.add(goatee);

  goatHeadGroup.visible = false;
  headGroup.add(goatHeadGroup);

  torsoGroup.add(headGroup);

  // Retired Samurai Hip Scabbard (hidden unless RETIRED_SAMURAI)
  const samuraiSheath = new THREE.Group();
  const sheathMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.3,
    metalness: 0.45,
  });
  const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.024, 0.92, 10), sheathMat);
  scabbard.rotation.z = Math.PI * 0.62;
  const hiltStick = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.26, 8), hatGoldMat);
  hiltStick.rotation.z = Math.PI * 0.62;
  hiltStick.position.set(0.46, 0.18, 0);
  const tsubaGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.018, 12), hatGoldMat);
  tsubaGuard.rotation.z = Math.PI * 0.62;
  tsubaGuard.position.set(0.36, 0.14, 0);
  samuraiSheath.add(scabbard, hiltStick, tsubaGuard);
  samuraiSheath.position.set(-0.08, 0.14, -0.28);
  samuraiSheath.visible = false;
  torsoGroup.add(samuraiSheath);

  // Articulated Arms: Shoulder Pivot (deltoid + upper arm) -> Elbow Pivot -> Forearm + Wristband + Hand
  const makeArm = (zOffset: number, withClipboard = false) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(0, 0.65, zOffset);

    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.088, 12, 10),
      style === 'PLAYER' ? skinMat : jerseyMat
    );
    armPivot.add(shoulder);

    const upper = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.062, 0.29, 12),
      style === 'PLAYER' ? skinMat : jerseyMat
    );
    upper.position.y = -0.145;
    upper.castShadow = castShadow;
    armPivot.add(upper);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.29, 0);

    const elbowJoint = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 10, 8),
      style === 'PLAYER' ? skinMat : jerseyMat
    );
    elbowPivot.add(elbowJoint);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.058, 0.048, 0.26, 10),
      style === 'PLAYER' ? skinMat : jerseyMat
    );
    forearm.position.y = -0.13;
    forearm.castShadow = castShadow;
    elbowPivot.add(forearm);

    if (style === 'PLAYER') {
      const wristband = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.054, 0.07, 10), accentMat);
      wristband.position.y = -0.22;
      elbowPivot.add(wristband);
    }

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), skinMat);
    hand.scale.set(0.85, 1.15, 0.75);
    hand.position.y = -0.285;
    elbowPivot.add(hand);

    let clipboardMesh: THREE.Mesh | undefined;
    if (withClipboard) {
      clipboardMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.34, 0.26),
        new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.6 })
      );
      clipboardMesh.position.set(0.08, -0.32, 0);
      clipboardMesh.rotation.z = 0.45;
      elbowPivot.add(clipboardMesh);
    }

    let katanaHandGroup: THREE.Group | undefined;
    let chainsawBladeGroup: THREE.Group | undefined;
    if (style === 'PLAYER' && zOffset > 0) {
      katanaHandGroup = new THREE.Group();
      const kHandle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.024, 0.024, 0.24, 8),
        new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 })
      );
      kHandle.position.y = 0.02;
      const kTsuba = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 0.018, 14),
        new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.88, roughness: 0.2 })
      );
      kTsuba.position.y = 0.14;
      const kBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.022, 0.96, 0.052),
        new THREE.MeshPhysicalMaterial({
          color: '#e2e8f0',
          metalness: 0.96,
          roughness: 0.12,
          clearcoat: 1.0,
          emissive: '#2dd4bf',
          emissiveIntensity: 0.42,
        })
      );
      kBlade.position.y = 0.62;
      katanaHandGroup.add(kHandle, kTsuba, kBlade);
      katanaHandGroup.position.set(0.04, -0.29, 0);
      katanaHandGroup.rotation.z = -Math.PI * 0.48;
      katanaHandGroup.visible = false;
      elbowPivot.add(katanaHandGroup);

      // Mounted Forearm Chainsaw for CHAINSAW_DASHER
      chainsawBladeGroup = new THREE.Group();
      const sawMotorMat = new THREE.MeshStandardMaterial({
        color: '#ea580c',
        roughness: 0.34,
        metalness: 0.42,
      });
      const sawDarkMat = new THREE.MeshStandardMaterial({
        color: '#0f172a',
        roughness: 0.6,
        metalness: 0.35,
      });
      const sawMetalMat = new THREE.MeshPhysicalMaterial({
        color: '#e2e8f0',
        metalness: 0.92,
        roughness: 0.18,
        clearcoat: 0.8,
      });
      const sawChainMat = new THREE.MeshStandardMaterial({
        color: '#facc15',
        emissive: '#f59e0b',
        emissiveIntensity: 0.45,
        metalness: 0.7,
        roughness: 0.25,
      });

      const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.18), sawMotorMat);
      motorBox.position.y = 0.06;
      const handleLoop = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 16), sawDarkMat);
      handleLoop.position.set(-0.04, 0.12, 0);
      const exhaustPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.12, 8), sawDarkMat);
      exhaustPipe.position.set(-0.08, 0.04, 0.09);
      exhaustPipe.rotation.x = Math.PI * 0.35;

      const guideBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.78, 0.026), sawMetalMat);
      guideBar.position.y = 0.52;
      const chainEdge = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.80, 0.018), sawChainMat);
      chainEdge.position.y = 0.52;
      const tipSprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.032, 14), sawChainMat);
      tipSprocket.rotation.x = Math.PI / 2;
      tipSprocket.position.y = 0.91;

      chainsawBladeGroup.add(motorBox, handleLoop, exhaustPipe, guideBar, chainEdge, tipSprocket);
      for (let t = 0; t < 5; t++) {
        const toothL = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 5), sawMetalMat);
        toothL.rotation.z = Math.PI / 2;
        toothL.position.set(-0.095, 0.24 + t * 0.15, 0);
        const toothR = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.05, 5), sawMetalMat);
        toothR.rotation.z = -Math.PI / 2;
        toothR.position.set(0.095, 0.24 + t * 0.15, 0);
        chainsawBladeGroup.add(toothL, toothR);
      }

      chainsawBladeGroup.position.set(0.04, -0.26, 0.02);
      chainsawBladeGroup.rotation.z = -Math.PI * 0.5;
      chainsawBladeGroup.visible = false;
      elbowPivot.add(chainsawBladeGroup);
    }

    armPivot.add(elbowPivot);
    return { armPivot, elbowPivot, clipboardMesh, katanaHandGroup, chainsawBladeGroup };
  };

  const lArm = makeArm(-0.295, style === 'COACH_SACHIO');
  const rArm = makeArm(0.295, false);
  torsoGroup.add(lArm.armPivot, rArm.armPivot);
  root.add(torsoGroup);

  // Floating Name Sprite
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = 340;
  nameCanvas.height = 78;
  const nameTexture = new THREE.CanvasTexture(nameCanvas);
  nameTexture.colorSpace = THREE.SRGBColorSpace;
  const spriteMat = new THREE.SpriteMaterial({
    map: nameTexture,
    transparent: true,
    depthTest: false,
  });
  const nameSprite = new THREE.Sprite(spriteMat);
  nameSprite.position.set(0, 2.42, 0);
  nameSprite.scale.set(1.9, 0.44, 1);
  root.add(nameSprite);

  return {
    root,
    torsoGroup,
    headGroup,
    hairGroup,
    headband,
    jerseyMat,
    accentMat,
    auraMat,
    auraRing,
    leftArm: lArm.armPivot,
    rightArm: rArm.armPivot,
    leftElbow: lArm.elbowPivot,
    rightElbow: rArm.elbowPivot,
    leftLeg: lLeg.legPivot,
    rightLeg: rLeg.legPivot,
    leftKnee: lLeg.kneePivot,
    rightKnee: rLeg.kneePivot,
    clipboardMesh: lArm.clipboardMesh,
    bellyMesh,
    samuraiHat,
    samuraiSheath,
    katanaHandGroup: rArm.katanaHandGroup ?? new THREE.Group(),
    alienHeadGroup,
    chainsawHelmetGroup,
    chainsawBladeGroup: rArm.chainsawBladeGroup ?? new THREE.Group(),
    goatHeadGroup,
    nameSprite,
    nameCanvas,
    nameTexture,
    lastTag: '',
    tPos: new THREE.Vector3(),
    tYaw: 0,
    tPitch: 0,
    tTorsoZ: 0,
    tTorsoX: 0,
    tLArmZ: 0,
    tRArmZ: 0,
    tLElbowZ: 0.25,
    tRElbowZ: 0.25,
    tLLegZ: 0,
    tRLegZ: 0,
    tLKneeZ: 0,
    tRKneeZ: 0,
    tBodyBulk: 1,
    tBellyScale: 0.01,
    tHeightScale: 1,
    tWidthScale: 1,
  };
}

export function updatePlayerNameTag(
  rig: PlayerRig,
  name: string,
  roleLabel: string,
  accentHex: string,
  injuredLabel?: string | null
): void {
  const key = `${name}|${roleLabel}|${accentHex}|${injuredLabel ?? ''}`;
  if (rig.lastTag === key) return;
  rig.lastTag = key;

  const ctx = rig.nameCanvas.getContext('2d');
  if (!ctx) return;
  const W = rig.nameCanvas.width;
  const H = rig.nameCanvas.height;
  ctx.clearRect(0, 0, W, H);

  ctx.fillStyle = injuredLabel ? 'rgba(69, 10, 10, 0.94)' : 'rgba(9, 14, 26, 0.88)';
  ctx.beginPath();
  ctx.roundRect(8, 8, W - 16, H - 16, 12);
  ctx.fill();
  ctx.strokeStyle = injuredLabel ? '#ef4444' : accentHex;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 25px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 15), W / 2, H / 2 - 11);

  ctx.fillStyle = injuredLabel ? '#fca5a5' : accentHex;
  ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    injuredLabel ? `INJURED · ${injuredLabel.toUpperCase()}` : roleLabel.toUpperCase(),
    W / 2,
    H / 2 + 16
  );

  rig.nameTexture.needsUpdate = true;
}

export function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

export function setRigHeavyFoodie(rig: PlayerRig, isFoodie: boolean, bellyBoost = 1): void {
  rig.tBodyBulk = isFoodie ? 1.62 : 1.0;
  rig.tBellyScale = isFoodie ? Math.max(0.85, bellyBoost) : 0.01;
}

export function setRigSamurai(rig: PlayerRig, isSamurai: boolean, swordDrawn = false): void {
  rig.samuraiHat.visible = isSamurai;
  if (isSamurai) {
    rig.hairGroup.visible = false;
    rig.headband.visible = false;
  } else if (
    !rig.alienHeadGroup.visible &&
    !rig.chainsawHelmetGroup.visible &&
    !rig.goatHeadGroup.visible
  ) {
    rig.hairGroup.visible = true;
    rig.headband.visible = true;
  }
  rig.samuraiSheath.visible = isSamurai && !swordDrawn;
  rig.katanaHandGroup.visible = isSamurai && swordDrawn;
}

export function setRigTallAlien(rig: PlayerRig, isAlien: boolean): void {
  rig.alienHeadGroup.visible = isAlien;
  if (isAlien) {
    rig.hairGroup.visible = false;
    rig.headband.visible = false;
  } else if (
    !rig.samuraiHat.visible &&
    !rig.chainsawHelmetGroup.visible &&
    !rig.goatHeadGroup.visible
  ) {
    rig.hairGroup.visible = true;
    rig.headband.visible = true;
  }
  rig.tHeightScale = isAlien ? 1.38 : 1.0;
  rig.tWidthScale = isAlien ? 0.88 : 1.0;
}

export function setRigChainsawDasher(rig: PlayerRig, isChainsaw: boolean): void {
  rig.chainsawHelmetGroup.visible = isChainsaw;
  rig.chainsawBladeGroup.visible = isChainsaw;
  if (isChainsaw) {
    rig.hairGroup.visible = false;
    rig.headband.visible = false;
  } else if (
    !rig.samuraiHat.visible &&
    !rig.alienHeadGroup.visible &&
    !rig.goatHeadGroup.visible
  ) {
    rig.hairGroup.visible = true;
    rig.headband.visible = true;
  }
}

export function setRigGoat(rig: PlayerRig, isGoat: boolean): void {
  rig.goatHeadGroup.visible = isGoat;
  if (isGoat) {
    rig.hairGroup.visible = true;
    rig.headband.visible = false;
  } else if (
    !rig.samuraiHat.visible &&
    !rig.alienHeadGroup.visible &&
    !rig.chainsawHelmetGroup.visible
  ) {
    rig.hairGroup.visible = true;
    rig.headband.visible = true;
  }
}

export function applyRigKinematics(rig: PlayerRig, lambda: number, dt: number): void {
  rig.root.position.x = THREE.MathUtils.damp(rig.root.position.x, rig.tPos.x, lambda, dt);
  rig.root.position.y = THREE.MathUtils.damp(rig.root.position.y, rig.tPos.y, lambda, dt);
  rig.root.position.z = THREE.MathUtils.damp(rig.root.position.z, rig.tPos.z, lambda, dt);
  rig.root.rotation.y = dampAngle(rig.root.rotation.y, rig.tYaw, lambda, dt);
  rig.root.rotation.z = THREE.MathUtils.damp(rig.root.rotation.z, rig.tPitch, lambda, dt);
  rig.torsoGroup.rotation.z = THREE.MathUtils.damp(rig.torsoGroup.rotation.z, rig.tTorsoZ, lambda, dt);
  rig.torsoGroup.rotation.x = THREE.MathUtils.damp(rig.torsoGroup.rotation.x, rig.tTorsoX, lambda, dt);
  rig.leftArm.rotation.z = THREE.MathUtils.damp(rig.leftArm.rotation.z, rig.tLArmZ, lambda, dt);
  rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, rig.tRArmZ, lambda, dt);
  rig.leftElbow.rotation.z = THREE.MathUtils.damp(rig.leftElbow.rotation.z, rig.tLElbowZ, lambda, dt);
  rig.rightElbow.rotation.z = THREE.MathUtils.damp(rig.rightElbow.rotation.z, rig.tRElbowZ, lambda, dt);
  rig.leftLeg.rotation.z = THREE.MathUtils.damp(rig.leftLeg.rotation.z, rig.tLLegZ, lambda, dt);
  rig.rightLeg.rotation.z = THREE.MathUtils.damp(rig.rightLeg.rotation.z, rig.tRLegZ, lambda, dt);
  rig.leftKnee.rotation.z = THREE.MathUtils.damp(rig.leftKnee.rotation.z, rig.tLKneeZ, lambda, dt);
  rig.rightKnee.rotation.z = THREE.MathUtils.damp(rig.rightKnee.rotation.z, rig.tRKneeZ, lambda, dt);

  const curH = THREE.MathUtils.damp(rig.root.scale.y, rig.tHeightScale, 8, dt);
  const curW = THREE.MathUtils.damp(rig.root.scale.x, rig.tWidthScale, 8, dt);
  rig.root.scale.set(curW, curH, curW);

  const curBulk = THREE.MathUtils.damp(rig.torsoGroup.scale.x, rig.tBodyBulk, 8, dt);
  rig.torsoGroup.scale.set(curBulk, 1 + (curBulk - 1) * 0.14, curBulk);
  const legBulk = 1 + (curBulk - 1) * 0.65;
  rig.leftLeg.scale.set(legBulk, 1, legBulk);
  rig.rightLeg.scale.set(legBulk, 1, legBulk);
  const headCounter = 1 / Math.max(1, curBulk * 0.85);
  const heightHeadCounterY = curH > 1.05 ? 1 / Math.sqrt(curH) : 1;
  rig.headGroup.scale.set(
    headCounter * 1.05,
    headCounter * 1.05 * heightHeadCounterY,
    headCounter * 1.05
  );

  const curBelly = THREE.MathUtils.damp(rig.bellyMesh.scale.x / 0.88, rig.tBellyScale, 10, dt);
  rig.bellyMesh.visible = curBelly > 0.08;
  rig.bellyMesh.scale.set(curBelly * 0.88, curBelly * 0.94, curBelly * 1.08);
  rig.auraRing.scale.setScalar(1 + (curBulk - 1) * 0.55);

  if (rig.chainsawBladeGroup.visible) {
    const revBuzz = Math.sin(performance.now() * 0.09) * 0.03;
    rig.chainsawBladeGroup.rotation.z = -Math.PI * 0.5 + revBuzz;
  }
}

export interface StadiumBuildResult {
  crowdMesh: THREE.InstancedMesh;
  crowdBasePos: { x: number; y: number; z: number; phase: number }[];
  perimeterMat: THREE.MeshBasicMaterial;
  disposableTextures: THREE.Texture[];
}

export function buildArenaStadium(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  maxAnisotropy: number
): StadiumBuildResult {
  const disposableTextures: THREE.Texture[] = [];
  const { colorMap, bumpMap, roughnessMap } = createCourtTextures(maxAnisotropy);
  disposableTextures.push(colorMap, bumpMap, roughnessMap);

  // Dark polished stadium surround apron
  const apronMat = new THREE.MeshStandardMaterial({
    color: '#0b1220',
    roughness: 0.62,
    metalness: 0.2,
  });
  const apronMesh = new THREE.Mesh(new THREE.PlaneGeometry(58, 38), apronMat);
  apronMesh.rotation.x = -Math.PI / 2;
  apronMesh.position.y = -0.025;
  apronMesh.receiveShadow = true;
  scene.add(apronMesh);

  // Realistic Varnished Maple Hardwood Floor
  const courtMat = new THREE.MeshPhysicalMaterial({
    map: colorMap,
    bumpMap,
    bumpScale: 0.015,
    roughnessMap,
    roughness: 0.48,
    metalness: 0.04,
    clearcoat: 0.52,
    clearcoatRoughness: 0.22,
  });
  const courtMesh = new THREE.Mesh(new THREE.PlaneGeometry(COURT_LEN, COURT_WID), courtMat);
  courtMesh.rotation.x = -Math.PI / 2;
  courtMesh.receiveShadow = true;
  scene.add(courtMesh);

  // Courtside LED Ribbon Wall + Scorer's Table + Team Benches (Along Back Sideline z = -8.4)
  const ribbonTex = createRibbonBannerTexture(
    'SHINANO ARENA · COACH SACHIO WATCHING · BALDY ON PATROL',
    '#ea580c',
    maxAnisotropy
  );
  disposableTextures.push(ribbonTex);

  const trimBorderMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.45,
    metalness: 0.5,
  });

  // LED Courtside Scorer's Table (center back sideline)
  const tableBody = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.85, 0.9), trimBorderMat);
  tableBody.position.set(0, 0.425, -8.35);
  tableBody.castShadow = !isSoftwareGl;
  tableBody.receiveShadow = true;
  scene.add(tableBody);

  const tableLed = new THREE.Mesh(
    new THREE.PlaneGeometry(5.4, 0.65),
    new THREE.MeshBasicMaterial({ map: ribbonTex })
  );
  tableLed.position.set(0, 0.44, -7.89);
  scene.add(tableLed);

  // Home & Away Team Benches (seats + seated benchwarmers)
  const benchMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.55,
    metalness: 0.3,
  });
  [-7.2, 7.2].forEach((bx, sideIdx) => {
    const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.44, 0.65), benchMat);
    benchSeat.position.set(bx, 0.22, -8.45);
    benchSeat.castShadow = !isSoftwareGl;
    scene.add(benchSeat);

    const benchBack = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.46, 0.1), benchMat);
    benchBack.position.set(bx, 0.64, -8.74);
    scene.add(benchBack);

    // Seated bench players
    const jColor = sideIdx === 0 ? '#1d4ed8' : '#b91c1c';
    const subMat = new THREE.MeshStandardMaterial({ color: jColor, roughness: 0.6 });
    const subSkin = new THREE.MeshStandardMaterial({ color: '#d4966e', roughness: 0.65 });
    for (let p = -1; p <= 1; p++) {
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.26), subMat);
      torso.position.set(bx + p * 1.35, 0.67, -8.45);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), subSkin);
      head.position.set(bx + p * 1.35, 1.02, -8.45);
      scene.add(torso, head);
    }
  });

  // Back Arena Wall & Upper LED Ribbon Board
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(36, 1.1, 0.35), trimBorderMat);
  backWall.position.set(0, 0.55, -9.15);
  scene.add(backWall);

  const upperRibbon = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 0.85),
    new THREE.MeshBasicMaterial({ map: ribbonTex })
  );
  upperRibbon.position.set(0, 4.45, -14.2);
  scene.add(upperRibbon);

  // Stepped Arena Bleachers (Main Bowl + Side Wings)
  const standMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.82,
    metalness: 0.12,
  });
  for (let tier = 0; tier < 5; tier++) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(36, 0.72, 1.25), standMat);
    bench.position.set(0, 0.65 + tier * 0.75, -9.8 - tier * 1.2);
    bench.receiveShadow = true;
    scene.add(bench);
  }
  // Left & Right Baseline Tiers
  [-19.2, 19.2].forEach((wx) => {
    for (let tier = 0; tier < 3; tier++) {
      const sideTier = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.75, 22), standMat);
      sideTier.position.set(wx + (wx > 0 ? tier * 1.25 : -tier * 1.25), 0.7 + tier * 0.75, -1.5);
      scene.add(sideTier);
    }
  });

  // Overhead Arena Steel Lighting Truss & Spotlights
  const trussMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    metalness: 0.85,
    roughness: 0.28,
  });
  const trussBeam = new THREE.Mesh(new THREE.BoxGeometry(28, 0.36, 0.45), trussMat);
  trussBeam.position.set(0, 10.6, -2.5);
  scene.add(trussBeam);

  const lampMat = new THREE.MeshBasicMaterial({ color: '#fef3c7' });
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fef3c7',
    transparent: true,
    opacity: 0.045,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  [-10.5, -6, -1.8, 1.8, 6, 10.5].forEach((lx) => {
    const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.35, 12), trussMat);
    housing.position.set(lx, 10.3, -2.5);
    const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), lampMat);
    bulb.rotation.x = Math.PI / 2;
    bulb.position.set(lx, 10.12, -2.5);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 8.5, 14, 1, true), coneMat);
    cone.position.set(lx, 5.8, -2.1);
    scene.add(housing, bulb, cone);
  });

  // Instanced Animated Crowd Spectators
  const crowdCount = 195;
  const crowdGeo = new THREE.BoxGeometry(0.4, 0.76, 0.3);
  const crowdMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.72,
    metalness: 0.05,
  });
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, crowdCount);
  crowdMesh.frustumCulled = false;

  const crowdBasePos: { x: number; y: number; z: number; phase: number }[] = [];
  const crowdColors = ['#2563eb', '#dc2626', '#f97316', '#38bdf8', '#eab308', '#94a3b8'];
  const cColor = new THREE.Color();
  const dummy = new THREE.Object3D();
  for (let i = 0; i < crowdCount; i++) {
    const tier = i % 5;
    const col = Math.floor(i / 5);
    const x = -16.2 + col * 0.85 + (tier % 2) * 0.24;
    const y = 1.42 + tier * 0.75;
    const z = -9.8 - tier * 1.2;
    crowdBasePos.push({ x, y, z, phase: i * 0.61 });
    cColor.set(crowdColors[(i * 7) % crowdColors.length]);
    crowdMesh.setColorAt(i, cColor);
    dummy.position.set(x, y, z);
    dummy.updateMatrix();
    crowdMesh.setMatrixAt(i, dummy.matrix);
  }
  if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
  crowdMesh.computeBoundingSphere();
  scene.add(crowdMesh);

  // Glowing Neon Court Perimeter Strips
  const perimeterMat = new THREE.MeshBasicMaterial({
    color: '#fb923c',
    transparent: true,
    opacity: 0.45,
  });
  const pTop = new THREE.Mesh(new THREE.BoxGeometry(COURT_LEN + 0.35, 0.04, 0.14), perimeterMat);
  pTop.position.set(0, 0.015, -COURT_WID / 2 - 0.12);
  const pBot = new THREE.Mesh(new THREE.BoxGeometry(COURT_LEN + 0.35, 0.04, 0.14), perimeterMat);
  pBot.position.set(0, 0.015, COURT_WID / 2 + 0.12);
  const pLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, COURT_WID + 0.35), perimeterMat);
  pLeft.position.set(-COURT_LEN / 2 - 0.12, 0.015, 0);
  const pRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, COURT_WID + 0.35), perimeterMat);
  pRight.position.set(COURT_LEN / 2 + 0.12, 0.015, 0);
  scene.add(pTop, pBot, pLeft, pRight);

  return { crowdMesh, crowdBasePos, perimeterMat, disposableTextures };
}

export function buildTrophyProp(castShadow: boolean): THREE.Group {
  const trophy = new THREE.Group();

  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#fbbf24',
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });
  const baseMat = new THREE.MeshStandardMaterial({
    color: '#111827',
    roughness: 0.35,
    metalness: 0.45,
  });
  const plaqueMat = new THREE.MeshStandardMaterial({
    color: '#f59e0b',
    metalness: 0.88,
    roughness: 0.22,
  });

  // 1. Tiered Pedestal Base (bottom-center pivot at y = 0)
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.1, 18), baseMat);
  plinth.position.y = 0.05;
  plinth.castShadow = castShadow;

  const goldCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.04, 18), plaqueMat);
  goldCollar.position.y = 0.12;

  // 2. Sculpted Stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.07, 0.16, 14), goldMat);
  stem.position.y = 0.22;
  stem.castShadow = castShadow;

  // 3. Flared Championship Cup Bowl (LatheGeometry)
  const cupProfile = [
    new THREE.Vector2(0.05, 0),
    new THREE.Vector2(0.075, 0.04),
    new THREE.Vector2(0.145, 0.13),
    new THREE.Vector2(0.19, 0.25),
    new THREE.Vector2(0.205, 0.31),
    new THREE.Vector2(0.18, 0.31),
    new THREE.Vector2(0.12, 0.16),
    new THREE.Vector2(0.0, 0.05),
  ];
  const cupGeo = new THREE.LatheGeometry(cupProfile, 24);
  cupGeo.computeVertexNormals();
  const cupMesh = new THREE.Mesh(cupGeo, goldMat);
  cupMesh.position.y = 0.28;
  cupMesh.castShadow = castShadow;

  // 4. Twin Swept Trophy Handles
  [-1, 1].forEach((side) => {
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.016, 10, 20, Math.PI * 1.15),
      goldMat
    );
    handle.position.set(0, 0.48, side * 0.185);
    handle.rotation.y = Math.PI / 2;
    handle.rotation.z = side === 1 ? -Math.PI * 0.52 : Math.PI * 0.48;
    trophy.add(handle);
  });

  // 5. Golden Basketball Crown atop the Cup
  const crownBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 18, 16), goldMat);
  crownBall.position.y = 0.64;
  crownBall.castShadow = castShadow;

  trophy.add(plinth, goldCollar, stem, cupMesh, crownBall);
  return trophy;
}

export function buildDollarBillProp(maxAnisotropy: number): {
  group: THREE.Group;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Crisp classic greenback paper gradient
  ctx.fillStyle = '#dcfce7';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#15803d';
  ctx.lineWidth = 14;
  ctx.strokeRect(14, 14, 484, 228);

  ctx.strokeStyle = '#166534';
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, 456, 200);

  // Corner "1" medallions
  ctx.fillStyle = '#14532d';
  ctx.font = '900 44px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  [
    [60, 60],
    [452, 60],
    [60, 196],
    [452, 196],
  ].forEach(([cx, cy]) => {
    ctx.fillText('1', cx, cy);
  });

  // Center portrait seal
  ctx.fillStyle = '#bbf7d0';
  ctx.beginPath();
  ctx.ellipse(256, 128, 66, 78, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#166534';
  ctx.stroke();

  ctx.fillStyle = '#14532d';
  ctx.font = '900 62px "Barlow Condensed", sans-serif';
  ctx.fillText('$1', 256, 124);

  ctx.font = '800 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('SHINANO PAYOUT', 256, 52);
  ctx.fillText('ONE SACHIO DOLLAR', 256, 206);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;

  const group = new THREE.Group();
  const billMat = new THREE.MeshStandardMaterial({
    map: texture,
    roughness: 0.78,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  // Slightly curved bill geometry for realistic paper look
  const billGeo = new THREE.PlaneGeometry(0.56, 0.28, 8, 2);
  const posAttr = billGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    posAttr.setZ(i, Math.sin(x * 7) * 0.025);
  }
  billGeo.computeVertexNormals();

  const billMesh = new THREE.Mesh(billGeo, billMat);
  group.add(billMesh);

  return { group, texture };
}

export function buildMeteorProp(castShadow: boolean): THREE.Group {
  const meteor = new THREE.Group();

  // Craggy volcanic rock shell with slight vertex displacement
  const rockGeo = new THREE.DodecahedronGeometry(0.68, 1);
  const posAttr = rockGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const y = posAttr.getY(i);
    const z = posAttr.getZ(i);
    const n = 1 + Math.sin(x * 7 + y * 5 + z * 9) * 0.16;
    posAttr.setXYZ(i, x * n, y * n, z * n);
  }
  rockGeo.computeVertexNormals();

  const rockMat = new THREE.MeshStandardMaterial({
    color: '#291512',
    roughness: 0.85,
    metalness: 0.18,
    emissive: '#ea580c',
    emissiveIntensity: 0.72,
  });
  const rockMesh = new THREE.Mesh(rockGeo, rockMat);
  rockMesh.castShadow = castShadow;

  // Inner molten magma core peeking through
  const magmaMat = new THREE.MeshBasicMaterial({
    color: '#fbbf24',
    transparent: true,
    opacity: 0.85,
  });
  const magmaCore = new THREE.Mesh(new THREE.SphereGeometry(0.56, 14, 12), magmaMat);

  // Fiery plasma trail cone pointing upward behind the falling meteor
  const flameMat = new THREE.MeshBasicMaterial({
    color: '#f97316',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const flameCone = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.2, 14, 1, true), flameMat);
  flameCone.position.y = 1.65;

  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 2.2, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  innerFlame.position.y = 1.25;

  meteor.add(rockMesh, magmaCore, flameCone, innerFlame);
  return meteor;
}

export interface FoodTowerProp {
  root: THREE.Group;
  layers: THREE.Group[];
}

export function buildFoodTowerProp(castShadow: boolean): FoodTowerProp {
  const root = new THREE.Group();
  const layers: THREE.Group[] = [];

  // Layer 0: Golden Banquet Platter (bottom-center grounded at y = 0)
  const platterLayer = new THREE.Group();
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#fbbf24',
    metalness: 0.78,
    roughness: 0.24,
  });
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.68, 0.09, 24), goldMat);
  tray.position.y = 0.045;
  tray.castShadow = castShadow;
  const trayRim = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.032, 10, 24), goldMat);
  trayRim.rotation.x = Math.PI / 2;
  trayRim.position.y = 0.09;
  platterLayer.add(tray, trayRim);
  root.add(platterLayer);
  layers.push(platterLayer);

  // Layer 1: Giant Triple-Decker Burger
  const burgerLayer = new THREE.Group();
  burgerLayer.position.y = 0.09;
  const bunMat = new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.78, metalness: 0.02 });
  const pattyMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9, metalness: 0.04 });
  const cheeseMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.32, metalness: 0.05 });
  const lettuceMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.65 });

  const botBun = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.54, 0.14, 20), bunMat);
  botBun.position.y = 0.07;
  botBun.castShadow = castShadow;
  const patty1 = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.13, 20), pattyMat);
  patty1.position.y = 0.2;
  const cheese1 = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.04, 0.92), cheeseMat);
  cheese1.position.y = 0.28;
  cheese1.rotation.y = 0.35;
  const lettuce = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.085, 8, 18), lettuceMat);
  lettuce.rotation.x = Math.PI / 2;
  lettuce.position.y = 0.34;
  const patty2 = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.12, 20), pattyMat);
  patty2.position.y = 0.44;
  const topBun = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    bunMat
  );
  topBun.scale.y = 0.65;
  topBun.position.y = 0.5;
  topBun.castShadow = castShadow;
  burgerLayer.add(botBun, patty1, cheese1, lettuce, patty2, topBun);
  root.add(burgerLayer);
  layers.push(burgerLayer);

  // Layer 2: Mega Pepperoni Pizza Pie
  const pizzaLayer = new THREE.Group();
  pizzaLayer.position.y = 0.96;
  const crustMat = new THREE.MeshStandardMaterial({ color: '#c27829', roughness: 0.8 });
  const pepMat = new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.45 });
  const pizzaCrust = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.068, 10, 22), crustMat);
  pizzaCrust.rotation.x = Math.PI / 2;
  const pizzaCheese = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.06, 22), cheeseMat);
  pizzaCheese.castShadow = castShadow;
  pizzaLayer.add(pizzaCrust, pizzaCheese);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pep = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.025, 10), pepMat);
    pep.position.set(Math.cos(a) * 0.28, 0.04, Math.sin(a) * 0.28);
    pizzaLayer.add(pep);
  }
  root.add(pizzaLayer);
  layers.push(pizzaLayer);

  // Layer 3: Frosted Donut Stack
  const donutLayer = new THREE.Group();
  donutLayer.position.y = 1.15;
  const donutColors = ['#ec4899', '#78350f', '#fde68a'];
  donutColors.forEach((hex, idx) => {
    const dMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.32 - idx * 0.035, 0.105, 12, 20),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.32, metalness: 0.06 })
    );
    dMesh.rotation.x = Math.PI / 2;
    dMesh.position.y = idx * 0.18;
    dMesh.castShadow = castShadow;
    donutLayer.add(dMesh);
  });
  root.add(donutLayer);
  layers.push(donutLayer);

  // Layer 4: Giant Ice Cream Sundae + Glossy Cherry Crown
  const sundaeLayer = new THREE.Group();
  sundaeLayer.position.y = 1.66;
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.16, 0.26, 16),
    new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.72 })
  );
  cup.position.y = 0.13;
  const scoop1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.45 })
  );
  scoop1.position.set(-0.1, 0.34, 0.06);
  const scoop2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#86efac', roughness: 0.45 })
  );
  scoop2.position.set(0.11, 0.34, -0.05);
  const scoop3 = new THREE.Mesh(
    new THREE.SphereGeometry(0.23, 14, 12),
    new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.4 })
  );
  scoop3.position.set(0, 0.54, 0);
  const cherry = new THREE.Mesh(
    new THREE.SphereGeometry(0.095, 12, 12),
    new THREE.MeshPhysicalMaterial({ color: '#ef4444', roughness: 0.12, clearcoat: 1.0 })
  );
  cherry.position.set(0, 0.78, 0);
  sundaeLayer.add(cup, scoop1, scoop2, scoop3, cherry);
  root.add(sundaeLayer);
  layers.push(sundaeLayer);

  return { root, layers };
}

export function buildSlicedBallHalves(ballTex: THREE.CanvasTexture): {
  halfTop: THREE.Group;
  halfBottom: THREE.Group;
} {
  const outerMat = new THREE.MeshStandardMaterial({
    map: ballTex,
    roughness: 0.52,
    metalness: 0.08,
    emissive: '#2dd4bf',
    emissiveIntensity: 0.75,
  });
  const cutFaceMat = new THREE.MeshBasicMaterial({
    color: '#5eead4',
    side: THREE.DoubleSide,
  });

  const makeHalf = (isTop: boolean) => {
    const g = new THREE.Group();
    const domeGeo = new THREE.SphereGeometry(
      BALL_R,
      22,
      12,
      0,
      Math.PI * 2,
      isTop ? 0 : Math.PI * 0.5,
      Math.PI * 0.5
    );
    const dome = new THREE.Mesh(domeGeo, outerMat);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(BALL_R * 0.99, 22), cutFaceMat);
    cap.rotation.x = Math.PI / 2;
    g.add(dome, cap);
    g.visible = false;
    return g;
  };

  return { halfTop: makeHalf(true), halfBottom: makeHalf(false) };
}

export interface AlienUfoProp {
  root: THREE.Group;
  ringGroup: THREE.Group;
  tractorBeam: THREE.Mesh;
  tractorMat: THREE.MeshBasicMaterial;
  podMats: THREE.MeshStandardMaterial[];
}

export function buildAlienSpaceshipProp(castShadow: boolean): AlienUfoProp {
  const root = new THREE.Group();

  // 1. Sleek Metallic Beveled Flying Saucer Hull (LatheGeometry)
  const hullProfile = [
    new THREE.Vector2(0.0, -0.32),
    new THREE.Vector2(0.52, -0.30),
    new THREE.Vector2(1.18, -0.16),
    new THREE.Vector2(1.58, -0.02),
    new THREE.Vector2(1.58, 0.05),
    new THREE.Vector2(1.12, 0.22),
    new THREE.Vector2(0.68, 0.34),
    new THREE.Vector2(0.0, 0.34),
  ];
  const hullGeo = new THREE.LatheGeometry(hullProfile, 32);
  hullGeo.computeVertexNormals();
  const hullMat = new THREE.MeshPhysicalMaterial({
    color: '#312e81',
    metalness: 0.78,
    roughness: 0.22,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const hullMesh = new THREE.Mesh(hullGeo, hullMat);
  hullMesh.castShadow = castShadow;
  root.add(hullMesh);

  // 2. Glowing Violet-Cyan Upper Rim Trim
  const upperTrimMat = new THREE.MeshStandardMaterial({
    color: '#c084fc',
    emissive: '#9333ea',
    emissiveIntensity: 0.85,
    metalness: 0.65,
    roughness: 0.2,
  });
  const upperTrim = new THREE.Mesh(new THREE.TorusGeometry(1.14, 0.045, 10, 32), upperTrimMat);
  upperTrim.rotation.x = Math.PI / 2;
  upperTrim.position.y = 0.21;
  root.add(upperTrim);

  // 3. Clearcoat Glass Cockpit Canopy + Mini Alien Pilot Inside
  const canopyMat = new THREE.MeshPhysicalMaterial({
    color: '#a3e635',
    emissive: '#3f6212',
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.68,
  });
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.66, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    canopyMat
  );
  canopy.position.y = 0.28;
  root.add(canopy);

  const pilotHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    new THREE.MeshStandardMaterial({
      color: '#84cc16',
      emissive: '#4d7c0f',
      emissiveIntensity: 0.4,
      roughness: 0.35,
    })
  );
  pilotHead.position.y = 0.48;
  pilotHead.scale.set(0.95, 1.25, 0.95);
  root.add(pilotHead);

  // 4. Rotating Outer Ring + 8 Glowing Navigation/Engine Pods
  const ringGroup = new THREE.Group();
  const outerRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.052, 10, 36),
    new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.9, roughness: 0.18 })
  );
  outerRim.rotation.x = Math.PI / 2;
  ringGroup.add(outerRim);

  const podMats: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const isEven = i % 2 === 0;
    const podMat = new THREE.MeshStandardMaterial({
      color: isEven ? '#a3e635' : '#38bdf8',
      emissive: isEven ? '#84cc16' : '#0ea5e9',
      emissiveIntensity: 1.15,
      roughness: 0.2,
    });
    podMats.push(podMat);
    const pod = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), podMat);
    pod.position.set(Math.cos(a) * 1.56, 0.02, Math.sin(a) * 1.56);
    ringGroup.add(pod);
  }
  root.add(ringGroup);

  // 5. Underside Plasma Core Disc
  const emitterCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.32, 0.08, 20),
    new THREE.MeshBasicMaterial({ color: '#a3e635' })
  );
  emitterCore.position.y = -0.32;
  root.add(emitterCore);

  // 6. Conical Glowing Tractor Beam Extending Downward to the Court
  const tractorMat = new THREE.MeshBasicMaterial({
    color: '#a3e635',
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tractorBeam = new THREE.Mesh(
    new THREE.ConeGeometry(1.48, 4.4, 24, 1, true),
    tractorMat
  );
  tractorBeam.position.y = -2.5;
  root.add(tractorBeam);

  root.visible = false;
  return { root, ringGroup, tractorBeam, tractorMat, podMats };
}




