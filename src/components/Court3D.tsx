import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  CourtAnimationEvent,
  Difficulty,
  DIFFICULTY_CONFIG,
  GameMode,
  InjuryState,
  MAESTRO_CLASSES,
  MaestroClass,
  PlayerTeam,
} from '../types/game';
import {
  applyRigKinematics,
  BALL_R,
  buildArenaStadium,
  buildAlienSpaceshipProp,
  buildFoodTowerProp,
  buildHoop,
  buildMeteorProp,
  buildRealisticPlayerRig,
  buildSlicedBallHalves,
  COURT_LEN,
  COURT_WID,
  createBasketballTexture,
  PlayerRig,
  RIM_X,
  RIM_Y,
  setRigChainsawDasher,
  setRigHeavyFoodie,
  setRigSamurai,
  setRigTallAlien,
  updateHoopShotClock,
  updatePlayerNameTag,
} from '../utils/courtModels';
import { sound } from '../utils/sound';

export interface UfoInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  ascend: boolean;
  descend: boolean;
  actionSeq: number;
}

export interface UfoFlightStatus {
  hasBall: boolean;
  inStealRange: boolean;
  inShootRange: boolean;
  shotFlying: boolean;
}

export interface BaldyBattleVisualState {
  active: boolean;
  actor: PlayerTeam;
  powerMeter: number;
  strikePulseSeq: number;
  cloneCount?: number;
}

interface Court3DProps {
  possession: PlayerTeam;
  gameMode: GameMode;
  difficulty: Difficulty;
  player1Name: string;
  player2Name: string;
  player1Maestro: MaestroClass;
  opponentMaestro: MaestroClass;
  player1Score: number;
  opponentScore: number;
  timeLeftSeconds: number;
  questionTimeLeft?: number | null;
  courtAdvantage: number;
  player1Injury: InjuryState | null;
  opponentInjury: InjuryState | null;
  coachActive?: boolean;
  ufoPilotActor?: PlayerTeam | null;
  ufoInputRef?: React.MutableRefObject<UfoInputState>;
  onUfoStatusChange?: (status: UfoFlightStatus) => void;
  onUfoComplete?: (actor: PlayerTeam) => void;
  rageRedActive?: boolean;
  baldyBattleState?: BaldyBattleVisualState | null;
  animationEvent: CourtAnimationEvent | null;
  paused: boolean;
}

type CameraPreset = 'BROADCAST' | 'COURTSIDE' | 'RIM_CAM';

interface ActiveAnim {
  event: CourtAnimationEvent;
  startTime: number;
  durationMs: number;
}

interface Particle {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  gravity: number;
}

interface Shockwave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  maxScale: number;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

// Pre-allocated scratch math objects (zero GC inside animation loop)
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _vUp = new THREE.Vector3(0, 1, 0);
const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3(0, 1.4, 0);
const _dummyObj = new THREE.Object3D();
const _bgNormalColor = new THREE.Color('#060a13');
const _bgRageColor = new THREE.Color('#2d0509');

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return false;
  const probe = document.createElement('canvas');
  const gl =
    probe.getContext('webgl2') ||
    probe.getContext('webgl') ||
    probe.getContext('experimental-webgl');
  if (!gl) return true;
  const webgl = gl as WebGLRenderingContext;
  const dbg = webgl.getExtension('WEBGL_debug_renderer_info');
  const raw = dbg
    ? webgl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)
    : webgl.getParameter(webgl.RENDERER);
  const str = String(raw || '');
  webgl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str);
}

function drawJumbotronCanvas(
  canvas: HTMLCanvasElement,
  props: Court3DProps
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, W - 20, H - 20);

  // Top header strip
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(18, 18, W - 36, 54);
  ctx.fillStyle = '#fb923c';
  ctx.font = '800 30px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const ticker = props.animationEvent?.isReplay
    ? 'INSTANT REPLAY · 0.5x SLOW-MO'
    : `SHINANO 3D ARENA · ${DIFFICULTY_CONFIG[props.difficulty].label.toUpperCase()}`;
  ctx.fillText(ticker, W / 2, 46);

  // Team 1 (Left)
  const p1Def = MAESTRO_CLASSES[props.player1Maestro];
  ctx.fillStyle = props.possession === 'PLAYER_1' ? '#60a5fa' : '#94a3b8';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(props.player1Name.slice(0, 12).toUpperCase(), W * 0.21, 124);
  ctx.fillStyle = p1Def.accentColor;
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(p1Def.name, W * 0.21, 154);

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 112px "JetBrains Mono", monospace';
  ctx.fillText(String(props.player1Score), W * 0.21, 250);

  // Center Clock
  const mins = Math.floor(props.timeLeftSeconds / 60);
  const secs = props.timeLeftSeconds % 60;
  const clockStr = `${mins}:${secs.toString().padStart(2, '0')}`;
  ctx.fillStyle = '#111827';
  ctx.fillRect(W * 0.37, 102, W * 0.26, 178);
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 4;
  ctx.strokeRect(W * 0.37, 102, W * 0.26, 178);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('GAME CLOCK', W / 2, 134);
  ctx.fillStyle = props.timeLeftSeconds <= 15 ? '#f87171' : '#fbbf24';
  ctx.font = '800 72px "JetBrains Mono", monospace';
  ctx.fillText(clockStr, W / 2, 212);

  // Team 2 / AI (Right)
  const oppLabel =
    props.gameMode === 'PRACTICE'
      ? 'SOLO DRILL'
      : props.gameMode === 'TWO_PLAYER'
        ? props.player2Name.slice(0, 12).toUpperCase()
        : 'AI RIVAL';
  const oppMaestroDef = MAESTRO_CLASSES[props.opponentMaestro];

  ctx.fillStyle = props.possession !== 'PLAYER_1' ? '#f87171' : '#94a3b8';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(oppLabel, W * 0.79, 124);
  ctx.fillStyle = oppMaestroDef.accentColor;
  ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    props.gameMode === 'CHALLENGE' ? oppMaestroDef.name : 'CHALLENGER',
    W * 0.79,
    154
  );

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 112px "JetBrains Mono", monospace';
  ctx.fillText(
    props.gameMode === 'PRACTICE' ? '--' : String(props.opponentScore),
    W * 0.79,
    250
  );

  // Bottom Possession Bar
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(18, H - 56, W - 36, 38);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  const possText =
    props.possession === 'PLAYER_1'
      ? `BALL POSSESSION: ${props.player1Name.toUpperCase()}`
      : `BALL POSSESSION: ${oppLabel}`;
  ctx.fillText(possText, W / 2, H - 36);
}

export const Court3D: React.FC<Court3DProps> = (props) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef<Court3DProps>(props);
  propsRef.current = props;

  const cameraPresetRef = useRef<CameraPreset>('BROADCAST');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('BROADCAST');
  const [contextLost, setContextLost] = useState(false);

  const activeAnimRef = useRef<ActiveAnim | null>(null);
  const lastEventIdRef = useRef<number>(-1);
  const jumbotronSyncKeyRef = useRef<string>('');
  const jumbotronDrawRef = useRef<(() => void) | null>(null);

  const handleSelectCamera = (preset: CameraPreset) => {
    cameraPresetRef.current = preset;
    setCameraPreset(preset);
  };

  useEffect(() => {
    const ev = props.animationEvent;
    if (ev && ev.id !== lastEventIdRef.current) {
      lastEventIdRef.current = ev.id;
      const isReplay = Boolean(ev.isReplay);
      let baseDur = 1320;
      if (
        ev.move === 'SUPER_SHOOT' ||
        ev.move === 'SHADOW_PHANTOM' ||
        ev.move === 'SNIPE_LASER_THREE' ||
        ev.move === 'HUSS_HUSS_HUSS' ||
        ev.move === 'FOODIE_EAT_BALL'
      ) {
        baseDur = 1750;
      } else if (ev.move === 'FOODIE_FOOD_TOWER') {
        baseDur = 2150;
      } else if (ev.move === 'SAMURAI_SLICE_BALL' || ev.move === 'CHAINSAW_DASH_SAW') {
        baseDur = 1950;
      } else if (
        ev.move === 'ALIEN_BACKUP_UFO' ||
        ev.move === 'ALIEN_BALDY_DUNK' ||
        ev.move === 'ALIEN_CARO_KANN_DESTROYER'
      ) {
        baseDur = 2150;
      } else if (ev.move === 'CHAINSAW_TIME_OUT') {
        baseDur = ev.timeOutVariant === 'THROW_AT_BALDY' ? 2350 : 2150;
      } else if (ev.move === 'BULL_METEOR_DUNK') {
        baseDur = 1950;
      } else if (ev.move === 'BLOCK') {
        baseDur = 1280;
      }
      if (ev.baldyKickedActor || ev.baldyBouncedActor) {
        baseDur = Math.max(baseDur, 3550);
      }
      activeAnimRef.current = {
        event: ev,
        startTime: performance.now(),
        durationMs: isReplay ? baseDur * 1.8 : baseDur,
      };
    }

    const jKey = `${props.player1Name}|${props.player2Name}|${props.player1Score}|${props.opponentScore}|${props.timeLeftSeconds}|${props.possession}|${props.player1Maestro}|${props.opponentMaestro}|${props.gameMode}|${props.difficulty}|${Boolean(props.animationEvent?.isReplay)}`;
    if (jKey !== jumbotronSyncKeyRef.current) {
      jumbotronSyncKeyRef.current = jKey;
      jumbotronDrawRef.current?.();
    }
  }, [props]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 960;
    const height = container.clientHeight || 420;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060a13');
    scene.fog = new THREE.FogExp2('#060a13', 0.013);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 140);
    camera.position.set(0, 9.8, 19.2);
    camera.lookAt(_camLookCurrent);

    // Studio Environment Lighting
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    const hemiLight = new THREE.HemisphereLight('#c7d9ff', '#3b2514', 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff5e6', 1.8);
    keyLight.position.set(6, 20, 12);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.left = -18;
      keyLight.shadow.camera.right = 18;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 45;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#7dd3fc', 0.6);
    rimLight.position.set(-10, 11, -14);
    scene.add(rimLight);

    const fxLight = new THREE.PointLight('#fb923c', 0, 13);
    fxLight.position.set(0, 2.5, 0);
    scene.add(fxLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Realistic Arena Stadium + Varnished Hardwood Court
    const stadium = buildArenaStadium(scene, isSoftwareGl, maxAnisotropy);
    const defaultPerimeterColor = stadium.perimeterMat.color.clone();

    // Overhead 3D Hanging Jumbotron
    const jumbotronGroup = new THREE.Group();
    jumbotronGroup.position.set(0, 7.3, -6.5);
    jumbotronGroup.rotation.x = 0.22;

    const jFrameMat = new THREE.MeshStandardMaterial({
      color: '#0f172a',
      roughness: 0.38,
      metalness: 0.72,
    });
    const jBody = new THREE.Mesh(new THREE.BoxGeometry(7.8, 3.0, 0.5), jFrameMat);
    jumbotronGroup.add(jBody);

    const cableGeo = new THREE.CylinderGeometry(0.04, 0.04, 4.5, 8);
    const cableL = new THREE.Mesh(cableGeo, jFrameMat);
    cableL.position.set(-2.8, 3.5, 0);
    const cableR = new THREE.Mesh(cableGeo, jFrameMat);
    cableR.position.set(2.8, 3.5, 0);
    jumbotronGroup.add(cableL, cableR);

    const jCanvas = document.createElement('canvas');
    jCanvas.width = 1024;
    jCanvas.height = 384;
    const jTexture = new THREE.CanvasTexture(jCanvas);
    jTexture.colorSpace = THREE.SRGBColorSpace;
    jTexture.anisotropy = maxAnisotropy;

    const jScreenMat = new THREE.MeshBasicMaterial({ map: jTexture });
    const jScreen = new THREE.Mesh(new THREE.PlaneGeometry(7.35, 2.75), jScreenMat);
    jScreen.position.z = 0.26;
    jumbotronGroup.add(jScreen);
    scene.add(jumbotronGroup);

    jumbotronDrawRef.current = () => {
      drawJumbotronCanvas(jCanvas, propsRef.current);
      jTexture.needsUpdate = true;
    };
    jumbotronDrawRef.current();

    // Dual Hoops with 24s Shot Clocks
    const leftHoop = buildHoop('LEFT', !isSoftwareGl, maxAnisotropy);
    const rightHoop = buildHoop('RIGHT', !isSoftwareGl, maxAnisotropy);
    scene.add(leftHoop.root, rightHoop.root);

    // Realistic Articulated Players + Coach Sachio + 4 Baldys (main + 3 conjured clones)!
    const homeRig = buildRealisticPlayerRig('#1d4ed8', '#38bdf8', '#60a5fa', '#e5a982', !isSoftwareGl, 'PLAYER');
    const awayRig = buildRealisticPlayerRig('#b91c1c', '#f59e0b', '#f87171', '#c6865c', !isSoftwareGl, 'PLAYER');
    const mateRig = buildRealisticPlayerRig('#2563eb', '#93c5fd', '#60a5fa', '#d4966e', !isSoftwareGl, 'PLAYER');
    const sachioRig = buildRealisticPlayerRig('#0f172a', '#f97316', '#fb923c', '#e6b18a', !isSoftwareGl, 'COACH_SACHIO');
    const baldyRig = buildRealisticPlayerRig('#f8fafc', '#ef4444', '#f87171', '#eac09d', !isSoftwareGl, 'BALDY_REF');
    const baldyClones = [1, 2, 3].map((cloneIdx) => {
      const clone = buildRealisticPlayerRig('#f8fafc', '#ef4444', '#f87171', '#eac09d', !isSoftwareGl, 'BALDY_REF');
      clone.root.visible = false;
      updatePlayerNameTag(clone, `Baldy #${cloneIdx + 1}`, 'Conjured Clone', '#ef4444');
      scene.add(clone.root);
      return clone;
    });
    const baldySquad: PlayerRig[] = [baldyRig, ...baldyClones];
    scene.add(homeRig.root, awayRig.root, mateRig.root, sachioRig.root, baldyRig.root);

    updatePlayerNameTag(sachioRig, 'Coach Sachio', 'Head Coach', '#fb923c');
    updatePlayerNameTag(baldyRig, 'Baldy #1', 'Enforcer Ref', '#ef4444');

    // Charging Bull Molten Meteor & Impact Crater
    const meteorProp = buildMeteorProp(!isSoftwareGl);
    meteorProp.visible = false;
    scene.add(meteorProp);

    const craterMat = new THREE.MeshBasicMaterial({
      color: '#ef4444',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const craterDisc = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), craterMat);
    craterDisc.rotation.x = -Math.PI / 2;
    craterDisc.position.y = 0.03;
    craterDisc.visible = false;
    scene.add(craterDisc);

    // Foodie Giant 5-Tier Food Tower & Aerial Fart Jet Cone
    const foodTower = buildFoodTowerProp(!isSoftwareGl);
    foodTower.root.visible = false;
    scene.add(foodTower.root);

    const fartJetGroup = new THREE.Group();
    const fartOuterMat = new THREE.MeshBasicMaterial({
      color: '#84cc16',
      transparent: true,
      opacity: 0.68,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fartOuterCone = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.3, 16, 1, true), fartOuterMat);
    fartOuterCone.position.y = -1.15;
    const fartInnerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.36, 1.6, 12, 1, true),
      new THREE.MeshBasicMaterial({
        color: '#fde047',
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    fartInnerCone.position.y = -0.82;
    fartJetGroup.add(fartOuterCone, fartInnerCone);
    fartJetGroup.visible = false;
    scene.add(fartJetGroup);

    // Shadow Phantom Clones (4 clones for BEHIND_SHADOW & HUSS speed ghosts)
    const makeShadowClone = () => {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: '#818cf8',
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.65, 12), mat);
      body.position.y = 1.25;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), mat);
      head.position.y = 1.82;
      const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.85, 10), mat);
      legs.position.y = 0.45;
      g.add(legs, body, head);
      g.visible = false;
      scene.add(g);
      return { group: g, mat };
    };
    const shadowClones = [
      makeShadowClone(),
      makeShadowClone(),
      makeShadowClone(),
      makeShadowClone(),
    ];

    // Power Aura Pillar
    const auraBeamMat = new THREE.MeshBasicMaterial({
      color: '#fb923c',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const auraBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 1.05, 3.4, 24, 1, true),
      auraBeamMat
    );
    auraBeam.visible = false;
    scene.add(auraBeam);

    // Tall Alien Spaceship (UFO) & Glowing Ground Tractor Target Ring
    const ufoProp = buildAlienSpaceshipProp(!isSoftwareGl);
    scene.add(ufoProp.root);

    const ufoTargetRingMat = new THREE.MeshBasicMaterial({
      color: '#a3e635',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ufoTargetRing = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.32, 32),
      ufoTargetRingMat
    );
    ufoTargetRing.rotation.x = -Math.PI / 2;
    ufoTargetRing.position.y = 0.04;
    ufoTargetRing.visible = false;
    scene.add(ufoTargetRing);

    // White Snipe Laser Sight & 3 Holographic Target Rings
    const laserMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const laserBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1, 8), laserMat);
    laserBeam.visible = false;
    scene.add(laserBeam);

    const sniperRingMat = new THREE.MeshBasicMaterial({
      color: '#38bdf8',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sniperRingOuter = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 24), sniperRingMat);
    const sniperRingInner = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.26, 24), sniperRingMat);
    const sniperRingMid = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.34, 24), sniperRingMat);
    sniperRingOuter.visible = false;
    sniperRingInner.visible = false;
    sniperRingMid.visible = false;
    scene.add(sniperRingOuter, sniperRingInner, sniperRingMid);

    // Basketball Comet Trail Pool (20 glowing spheres) + Spinning Energy Halo + Rim Flash Ring
    const TRAIL_COUNT = 20;
    const trailGeo = new THREE.SphereGeometry(BALL_R * 0.78, 10, 10);
    const trailNodes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
    const trailHistory: THREE.Vector3[] = [];
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#fb923c',
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(trailGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      trailNodes.push({ mesh, mat });
      trailHistory.push(new THREE.Vector3(0, -10, 0));
    }

    const ballHaloMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ballHalo = new THREE.Mesh(new THREE.TorusGeometry(BALL_R * 1.65, 0.028, 8, 24), ballHaloMat);
    ballHalo.visible = false;
    scene.add(ballHalo);

    const rimFlashMat = new THREE.MeshBasicMaterial({
      color: '#fbbf24',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rimFlashRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.56, 28), rimFlashMat);
    rimFlashRing.rotation.x = -Math.PI / 2;
    rimFlashRing.visible = false;
    scene.add(rimFlashRing);

    // Basketball + Floor Shadow
    const ballTex = createBasketballTexture(maxAnisotropy);
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.55,
      metalness: 0.05,
      emissive: '#000000',
      emissiveIntensity: 0,
    });
    const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 26, 22), ballMat);
    ballMesh.castShadow = !isSoftwareGl;
    scene.add(ballMesh);

    // Retired Samurai Sliced Basketball Halves & Glowing Katana Slash Crescent
    const { halfTop: slicedHalfA, halfBottom: slicedHalfB } = buildSlicedBallHalves(ballTex);
    scene.add(slicedHalfA, slicedHalfB);

    const slashArcMat = new THREE.MeshBasicMaterial({
      color: '#5eead4',
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const slashArcMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.42, 28, 1, -0.95, 1.9),
      slashArcMat
    );
    slashArcMesh.visible = false;
    scene.add(slashArcMesh);

    // Tall Alien Destroyer of Caro-Kann: 3D Shout Bubble ("MY GAMBIT! MY LEGACY!"), Gambit Chessboard Seal & Shattered Ball Shards
    const shoutCanvas = document.createElement('canvas');
    shoutCanvas.width = 768;
    shoutCanvas.height = 220;
    const shoutCtx = shoutCanvas.getContext('2d');
    if (shoutCtx) {
      shoutCtx.clearRect(0, 0, 768, 220);
      shoutCtx.fillStyle = 'rgba(6, 78, 59, 0.94)';
      shoutCtx.strokeStyle = '#fbbf24';
      shoutCtx.lineWidth = 10;
      shoutCtx.beginPath();
      shoutCtx.roundRect(18, 14, 732, 162, 28);
      shoutCtx.fill();
      shoutCtx.stroke();
      // Speech tail
      shoutCtx.beginPath();
      shoutCtx.moveTo(356, 174);
      shoutCtx.lineTo(384, 212);
      shoutCtx.lineTo(416, 174);
      shoutCtx.closePath();
      shoutCtx.fill();
      shoutCtx.stroke();

      shoutCtx.fillStyle = '#fef08a';
      shoutCtx.font = '900 60px "Barlow Condensed", sans-serif';
      shoutCtx.textAlign = 'center';
      shoutCtx.textBaseline = 'middle';
      shoutCtx.fillText('MY GAMBIT!! MY LEGACY!!', 384, 96);
    }
    const shoutTex = new THREE.CanvasTexture(shoutCanvas);
    shoutTex.colorSpace = THREE.SRGBColorSpace;
    shoutTex.anisotropy = maxAnisotropy;
    const shoutSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: shoutTex,
        transparent: true,
        depthTest: false,
      })
    );
    shoutSprite.scale.set(4.6, 1.32, 1);
    shoutSprite.renderOrder = 20;
    shoutSprite.visible = false;
    scene.add(shoutSprite);

    const chessCanvas = document.createElement('canvas');
    chessCanvas.width = 512;
    chessCanvas.height = 512;
    const chessCtx = chessCanvas.getContext('2d');
    if (chessCtx) {
      const sq = 512 / 6;
      for (let r = 0; r < 6; r++) {
        for (let c = 0; c < 6; c++) {
          chessCtx.fillStyle = (r + c) % 2 === 0 ? '#064e3b' : '#a3e635';
          chessCtx.fillRect(c * sq, r * sq, sq, sq);
        }
      }
      chessCtx.strokeStyle = '#fbbf24';
      chessCtx.lineWidth = 18;
      chessCtx.strokeRect(9, 9, 494, 494);
    }
    const chessSealTex = new THREE.CanvasTexture(chessCanvas);
    chessSealTex.colorSpace = THREE.SRGBColorSpace;
    chessSealTex.anisotropy = maxAnisotropy;
    const chessSealMat = new THREE.MeshBasicMaterial({
      map: chessSealTex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const chessSealMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), chessSealMat);
    chessSealMesh.rotation.x = -Math.PI / 2;
    chessSealMesh.position.y = 0.036;
    chessSealMesh.visible = false;
    scene.add(chessSealMesh);

    const destroyedShardGeo = new THREE.TetrahedronGeometry(0.115, 0);
    const destroyedShardMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.45,
      metalness: 0.15,
      emissive: '#f97316',
      emissiveIntensity: 1.15,
    });
    const destroyedBallShards = Array.from({ length: 14 }, (_, idx) => {
      const mesh = new THREE.Mesh(destroyedShardGeo, destroyedShardMat);
      mesh.visible = false;
      scene.add(mesh);
      const angle = (idx / 14) * Math.PI * 2 + (idx % 3) * 0.25;
      const horiz = 2.6 + (idx % 4) * 1.15;
      const upVel = 2.4 + (idx % 5) * 0.95;
      return {
        mesh,
        vx: Math.cos(angle) * horiz,
        vy: upVel,
        vz: Math.sin(angle) * horiz,
        rx: (idx % 2 === 0 ? 1 : -1) * (8 + idx),
        ry: (idx % 3 === 0 ? 1 : -1) * (7 + idx * 0.7),
      };
    });

    const ballShadowMat = new THREE.MeshBasicMaterial({
      color: '#000000',
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    });
    const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), ballShadowMat);
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.y = 0.012;
    scene.add(ballShadow);

    // Pooled 3D Particles & Shockwaves (High-density visual fireworks!)
    const particles: Particle[] = [];
    const particleGeo = new THREE.SphereGeometry(0.092, 8, 8);
    const spawnBurst = (
      origin: THREE.Vector3,
      colorHex: string,
      count: number,
      speed = 4.5,
      gravity = 7.5
    ) => {
      for (let i = 0; i < count; i++) {
        if (particles.length > 180) break;
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(particleGeo, mat);
        mesh.position.copy(origin);
        scene.add(mesh);
        const theta = Math.random() * Math.PI * 2;
        const up = 1.6 + Math.random() * speed;
        const rad = Math.random() * speed;
        particles.push({
          mesh,
          mat,
          vel: new THREE.Vector3(Math.cos(theta) * rad, up, Math.sin(theta) * rad),
          life: 0,
          maxLife: 0.62 + Math.random() * 0.42,
          gravity,
        });
      }
    };

    const shockwaves: Shockwave[] = [];
    const shockGeo = new THREE.RingGeometry(0.35, 0.52, 32);
    const spawnShockwave = (pos: THREE.Vector3, colorHex: string, maxScale = 4.2, yLevel = 0.04) => {
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(shockGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(pos.x, yLevel, pos.z);
      scene.add(mesh);
      shockwaves.push({
        mesh,
        mat,
        life: 0,
        maxLife: 0.72,
        maxScale,
      });
    };

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 10 && h > 10) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let lastTime = performance.now();
    let burstFiredId = -1;
    let injuryBurstFiredId = -1;
    let ankleBurstFiredId = -1;
    let baldySummonBurstId = -1;
    let lastBaldyKickStep = -1;
    let baldyGentleBurstId = -1;
    let baldyBounceBurstId = -1;
    let foodieBellyBurstId = -1;
    let foodTowerEatStep = -1;
    let fartLaunchBurstId = -1;
    let samuraiSlashBurstId = -1;
    let ufoBeamBurstId = -1;
    let caroKannShatterBurstId = -1;
    let chainsawSparkBurstId = -1;
    let baldyMadBurstId = -1;
    let timeOutCrashBurstId = -1;
    let lastBattlePulseSeq = 0;
    let crowdExciteTimer = 0;
    let rimFlashTimer = 0;
    let rimDipLeft = 0;
    let rimDipRight = 0;
    let shakeAmt = 0;

    // Interactive UFO Piloting State + Keyboard Input Tracker
    const ufoPilot = {
      wasActive: false,
      pos: new THREE.Vector3(0, 4.7, 0),
      vel: new THREE.Vector3(0, 0, 0),
      hasBall: false,
      shotFlying: false,
      shotT: 0,
      shotStart: new THREE.Vector3(),
      lastActionSeq: 0,
      lastStatusKey: '',
    };
    const ufoKeys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      ascend: false,
      descend: false,
      actionTriggered: false,
    };
    const onUfoKeyDown = (e: KeyboardEvent) => {
      if (!propsRef.current.ufoPilotActor || propsRef.current.paused) return;
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') {
        e.preventDefault();
        ufoKeys.forward = true;
      } else if (k === 's' || e.key === 'ArrowDown') {
        e.preventDefault();
        ufoKeys.backward = true;
      } else if (k === 'a' || e.key === 'ArrowLeft') {
        e.preventDefault();
        ufoKeys.left = true;
      } else if (k === 'd' || e.key === 'ArrowRight') {
        e.preventDefault();
        ufoKeys.right = true;
      } else if (k === 'e') {
        e.preventDefault();
        ufoKeys.ascend = true;
      } else if (k === 'q') {
        e.preventDefault();
        ufoKeys.descend = true;
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) ufoKeys.actionTriggered = true;
      }
    };
    const onUfoKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || e.key === 'ArrowUp') ufoKeys.forward = false;
      else if (k === 's' || e.key === 'ArrowDown') ufoKeys.backward = false;
      else if (k === 'a' || e.key === 'ArrowLeft') ufoKeys.left = false;
      else if (k === 'd' || e.key === 'ArrowRight') ufoKeys.right = false;
      else if (k === 'e') ufoKeys.ascend = false;
      else if (k === 'q') ufoKeys.descend = false;
    };
    window.addEventListener('keydown', onUfoKeyDown);
    window.addEventListener('keyup', onUfoKeyUp);

    // Seed initial world positions
    homeRig.root.position.set(4.2, 0, 0.8);
    awayRig.root.position.set(6.6, 0, -0.7);
    mateRig.root.position.set(7.6, 0, -3.5);
    sachioRig.root.position.set(-4.2, 0, -7.2);
    baldyRig.root.position.set(3.2, 0, -7.2);

    const setIdleTarget = (
      rig: PlayerRig,
      x: number,
      z: number,
      yaw: number,
      tSec: number,
      injured: boolean
    ) => {
      const limpBob = injured ? Math.abs(Math.sin(tSec * 4.2)) * 0.08 : Math.sin(tSec * 3) * 0.03;
      rig.tPos.set(x, limpBob, z);
      rig.tYaw = yaw;
      rig.tPitch = 0;
      rig.tTorsoZ = injured ? -0.14 + Math.sin(tSec * 4.2) * 0.06 : 0;
      rig.tTorsoX = injured ? 0.16 : 0.04;
      rig.tLArmZ = injured ? -0.35 : -0.12 + Math.sin(tSec * 2.5) * 0.06;
      rig.tRArmZ = injured ? 0.15 : 0.12 - Math.sin(tSec * 2.5) * 0.06;
      rig.tLElbowZ = 0.25;
      rig.tRElbowZ = 0.25;
      rig.tLLegZ = injured ? 0.16 : 0;
      rig.tRLegZ = injured ? -0.12 : 0;
      rig.tLKneeZ = injured ? -0.22 : -0.06;
      rig.tRKneeZ = injured ? -0.1 : -0.06;
    };

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          if (!sync) {
            timeoutId = window.setTimeout(cb, 80);
            return;
          }
          const res = gl.clientWaitSync(sync, 0, 0);
          if (res === gl.ALREADY_SIGNALED || res === gl.CONDITION_SATISFIED) {
            gl.deleteSync(sync);
            timeoutId = window.setTimeout(cb, 80);
          } else {
            timeoutId = window.setTimeout(poll, 16);
          }
        };
        poll();
      } else {
        timeoutId = window.setTimeout(cb, 80);
      }
    };

    const tick = (nowMs: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastTime) / 1000));
      lastTime = nowMs;

      const cur = propsRef.current;
      const p1Def = MAESTRO_CLASSES[cur.player1Maestro];
      const oppDef = MAESTRO_CLASSES[cur.opponentMaestro];

      // Sync Maestro Colors, Injury Aura & Nameplates
      homeRig.jerseyMat.color.set(p1Def.jerseyColor);
      homeRig.accentMat.color.set(p1Def.accentColor);
      homeRig.accentMat.emissive.set(p1Def.accentColor);
      homeRig.auraMat.color.set(cur.player1Injury ? '#ef4444' : p1Def.auraColor);
      updatePlayerNameTag(
        homeRig,
        cur.player1Name,
        p1Def.name,
        p1Def.accentColor,
        cur.player1Injury?.label ?? null
      );

      const oppName =
        cur.gameMode === 'TWO_PLAYER'
          ? cur.player2Name
          : cur.gameMode === 'PRACTICE'
            ? 'Trainer'
            : oppDef.name;
      const oppRole =
        cur.gameMode === 'TWO_PLAYER'
          ? 'Player 2'
          : cur.gameMode === 'PRACTICE'
            ? 'Practice Guard'
            : oppDef.role;
      awayRig.jerseyMat.color.set(
        cur.gameMode === 'TWO_PLAYER' ? '#991b1b' : oppDef.jerseyColor
      );
      awayRig.accentMat.color.set(
        cur.gameMode === 'TWO_PLAYER' ? '#f87171' : oppDef.accentColor
      );
      awayRig.accentMat.emissive.set(
        cur.gameMode === 'TWO_PLAYER' ? '#f87171' : oppDef.accentColor
      );
      awayRig.auraMat.color.set(
        cur.opponentInjury
          ? '#ef4444'
          : cur.gameMode === 'TWO_PLAYER'
            ? '#f87171'
            : oppDef.auraColor
      );
      updatePlayerNameTag(
        awayRig,
        oppName,
        oppRole,
        oppDef.accentColor,
        cur.opponentInjury?.label ?? null
      );
      updatePlayerNameTag(mateRig, 'Teammate', 'Wing Cut', '#60a5fa');

      // Update 24s Shot Clocks on Backboards
      const scText =
        cur.questionTimeLeft !== undefined && cur.questionTimeLeft !== null
          ? String(Math.ceil(cur.questionTimeLeft)).padStart(2, '0')
          : String(cur.timeLeftSeconds % 60).padStart(2, '0');
      const scUrgent =
        cur.questionTimeLeft !== undefined && cur.questionTimeLeft !== null
          ? cur.questionTimeLeft <= 4
          : cur.timeLeftSeconds <= 15;
      updateHoopShotClock(leftHoop, scText, scUrgent);
      updateHoopShotClock(rightHoop, scText, scUrgent);

      // Hide transient FX & reset ball visibility/scale
      shadowClones.forEach((sc) => {
        sc.group.visible = false;
        sc.mat.color.set('#818cf8');
      });
      baldyRig.auraMat.color.set('#f87171');
      baldyClones.forEach((bc) => {
        bc.root.visible = false;
      });
      meteorProp.visible = false;
      craterDisc.visible = false;
      foodTower.root.visible = false;
      fartJetGroup.visible = false;
      slicedHalfA.visible = false;
      slicedHalfB.visible = false;
      slashArcMesh.visible = false;
      auraBeam.visible = false;
      laserBeam.visible = false;
      laserMat.color.set('#38bdf8');
      sniperRingOuter.visible = false;
      sniperRingInner.visible = false;
      sniperRingMid.visible = false;
      sniperRingMat.color.set('#38bdf8');
      ufoProp.root.visible = false;
      ufoTargetRing.visible = false;
      shoutSprite.visible = false;
      chessSealMesh.visible = false;
      destroyedBallShards.forEach((s) => {
        s.mesh.visible = false;
      });
      ballMesh.visible = true;
      let ballScale = 1.0;
      ballHalo.visible = false;
      ballMat.emissive.set('#000000');
      ballMat.emissiveIntensity = 0;
      const isRageRed =
        Boolean(cur.rageRedActive) ||
        Boolean(cur.baldyBattleState?.active) ||
        Boolean(activeAnimRef.current?.event.rageRedScreen);
      const skyLerp = Math.min(1, dt * 8);
      (scene.background as THREE.Color).lerp(
        isRageRed ? _bgRageColor : _bgNormalColor,
        skyLerp
      );
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.lerp(isRageRed ? _bgRageColor : _bgNormalColor, skyLerp);
      }

      fxLight.intensity = THREE.MathUtils.damp(fxLight.intensity, 0, 6, dt);
      if (isRageRed) {
        stadium.perimeterMat.color.set('#ef4444');
        stadium.perimeterMat.opacity = THREE.MathUtils.damp(
          stadium.perimeterMat.opacity,
          0.92,
          8,
          dt
        );
      } else {
        if (!activeAnimRef.current && !cur.ufoPilotActor) {
          stadium.perimeterMat.color.lerp(defaultPerimeterColor, skyLerp);
        }
        stadium.perimeterMat.opacity = THREE.MathUtils.damp(
          stadium.perimeterMat.opacity,
          0.35,
          5,
          dt
        );
      }

      // Sync Heavy Foodie physique, Retired Samurai gear, Tall Alien height & Chainsaw Dasher gear
      let homeBellyBoost = 1.0;
      let awayBellyBoost = 1.0;
      setRigHeavyFoodie(homeRig, cur.player1Maestro === 'FOODIE', homeBellyBoost);
      setRigHeavyFoodie(
        awayRig,
        cur.gameMode === 'CHALLENGE' && cur.opponentMaestro === 'FOODIE',
        awayBellyBoost
      );
      setRigSamurai(homeRig, cur.player1Maestro === 'RETIRED_SAMURAI', false);
      setRigSamurai(
        awayRig,
        cur.gameMode === 'CHALLENGE' && cur.opponentMaestro === 'RETIRED_SAMURAI',
        false
      );
      setRigTallAlien(homeRig, cur.player1Maestro === 'TALL_ALIEN');
      setRigTallAlien(
        awayRig,
        cur.gameMode === 'CHALLENGE' && cur.opponentMaestro === 'TALL_ALIEN'
      );
      setRigChainsawDasher(homeRig, cur.player1Maestro === 'CHAINSAW_DASHER');
      setRigChainsawDasher(
        awayRig,
        cur.gameMode === 'CHALLENGE' && cur.opponentMaestro === 'CHAINSAW_DASHER'
      );

      const tSec = nowMs * 0.001;
      const advX = cur.courtAdvantage === 0 ? 4.2 : cur.courtAdvantage === 1 ? 6.8 : 9.4;
      const homeIdleX = cur.possession === 'PLAYER_1' ? advX : -5.5;
      const awayIdleX = cur.possession === 'PLAYER_1' ? advX + 2.5 : -advX;

      setIdleTarget(
        homeRig,
        homeIdleX,
        0.8,
        cur.possession === 'PLAYER_1' ? 0 : Math.PI,
        tSec,
        Boolean(cur.player1Injury)
      );
      setIdleTarget(
        awayRig,
        awayIdleX,
        -0.7,
        cur.possession === 'PLAYER_1' ? Math.PI : 0,
        tSec,
        Boolean(cur.opponentInjury)
      );
      setIdleTarget(mateRig, 7.6, -3.5, 0.35, tSec, false);

      // Coach Sachio animated sideline gestures (waves clipboard & points onto court when calling a play!)
      setIdleTarget(sachioRig, -4.2, -7.2, Math.PI * 0.42, tSec, false);
      if (cur.coachActive) {
        sachioRig.tRArmZ = 1.65 + Math.sin(tSec * 8) * 0.45;
        sachioRig.tLArmZ = -0.85 + Math.cos(tSec * 5) * 0.2;
        sachioRig.tRElbowZ = 0.4;
      } else {
        sachioRig.tLArmZ = -0.65;
        sachioRig.tLElbowZ = 0.85;
      }

      // Baldy pacing sidelines watching Coach Sachio
      setIdleTarget(baldyRig, 3.2 + Math.sin(tSec * 1.4) * 0.9, -7.1, Math.PI * 0.5, tSec, false);

      const idleBounce = Math.abs(Math.sin(tSec * 5.2)) * 0.72;
      let ballPosX =
        cur.possession === 'PLAYER_1' ? homeRig.root.position.x + 0.42 : awayRig.root.position.x - 0.42;
      let ballPosY = BALL_R + idleBounce;
      let ballPosZ =
        cur.possession === 'PLAYER_1' ? homeRig.root.position.z + 0.32 : awayRig.root.position.z - 0.32;
      let showTrail = false;
      let trailColor = '#fb923c';

      const camP = cameraPresetRef.current;
      if (camP === 'BROADCAST') {
        _camPosTarget.set(0, 9.8, 19.2);
        _camLookTarget.set(0, 1.4, 0);
      } else if (camP === 'COURTSIDE') {
        _camPosTarget.set(0, 4.2, 13.4);
        _camLookTarget.set(cur.possession === 'PLAYER_1' ? 4.5 : -4.5, 1.8, 0);
      } else {
        const rx = cur.possession === 'PLAYER_1' ? 6.5 : -6.5;
        _camPosTarget.set(rx, 5.2, 10.5);
        _camLookTarget.set(cur.possession === 'PLAYER_1' ? RIM_X : -RIM_X, 2.7, 0);
      }

      rimDipLeft = THREE.MathUtils.damp(rimDipLeft, 0, 11, dt);
      rimDipRight = THREE.MathUtils.damp(rimDipRight, 0, 11, dt);
      shakeAmt = THREE.MathUtils.damp(shakeAmt, 0, 9, dt);

      leftHoop.rimMesh.position.y = RIM_Y - rimDipLeft;
      rightHoop.rimMesh.position.y = RIM_Y - rimDipRight;
      leftHoop.netGroup.position.y = RIM_Y - rimDipLeft;
      rightHoop.netGroup.position.y = RIM_Y - rimDipRight;

      leftHoop.netGroup.scale.set(
        THREE.MathUtils.damp(leftHoop.netGroup.scale.x, 1, 7, dt),
        THREE.MathUtils.damp(leftHoop.netGroup.scale.y, 1, 7, dt),
        THREE.MathUtils.damp(leftHoop.netGroup.scale.z, 1, 7, dt)
      );
      rightHoop.netGroup.scale.set(
        THREE.MathUtils.damp(rightHoop.netGroup.scale.x, 1, 7, dt),
        THREE.MathUtils.damp(rightHoop.netGroup.scale.y, 1, 7, dt),
        THREE.MathUtils.damp(rightHoop.netGroup.scale.z, 1, 7, dt)
      );

      let rigDampLambda = 9;

      const anim = activeAnimRef.current;
      if (anim && !cur.paused) {
        const rawT = (nowMs - anim.startTime) / anim.durationMs;
        if (rawT >= 1) {
          activeAnimRef.current = null;
        } else {
          rigDampLambda = 24;
          const p = Math.max(0, Math.min(1, rawT));
          const ev = anim.event;
          const isP1Actor = ev.actor === 'PLAYER_1';
          const dir = isP1Actor ? 1 : -1;
          const actorRig = isP1Actor ? homeRig : awayRig;
          const defRig = isP1Actor ? awayRig : homeRig;
          const targetHoop = isP1Actor ? rightHoop : leftHoop;
          const targetRim = targetHoop.rimWorldPos;

          const startX =
            ev.move === 'CHAINSAW_TIME_OUT' && ev.timeOutVariant === 'HALF_COURT_SHOT'
              ? 0
              : isP1Actor
                ? ev.move === 'THREE_POINT' ||
                  ev.move === 'SNIPE_LASER_THREE' ||
                  ev.move === 'SUPER_SHOOT' ||
                  ev.move === 'HUSS_HUSS_HUSS' ||
                  ev.move === 'FOODIE_EAT_BALL' ||
                  ev.move === 'FOODIE_FOOD_TOWER' ||
                  ev.move === 'SAMURAI_SLICE_BALL' ||
                  ev.move === 'ALIEN_BACKUP_UFO' ||
                  ev.move === 'ALIEN_BALDY_DUNK' ||
                  ev.move === 'ALIEN_CARO_KANN_DESTROYER' ||
                  ev.move === 'CHAINSAW_DASH_SAW' ||
                  ev.move === 'CHAINSAW_TIME_OUT'
                  ? 4.0
                  : ev.move === 'FREE_THROW'
                    ? 7.2
                    : ev.move === 'SHADOW_PHANTOM'
                      ? 5.2
                      : advX
                : ev.move === 'THREE_POINT' ||
                    ev.move === 'SNIPE_LASER_THREE' ||
                    ev.move === 'SUPER_SHOOT' ||
                    ev.move === 'HUSS_HUSS_HUSS' ||
                    ev.move === 'FOODIE_EAT_BALL' ||
                    ev.move === 'FOODIE_FOOD_TOWER' ||
                    ev.move === 'SAMURAI_SLICE_BALL' ||
                    ev.move === 'ALIEN_BACKUP_UFO' ||
                    ev.move === 'ALIEN_BALDY_DUNK' ||
                    ev.move === 'ALIEN_CARO_KANN_DESTROYER' ||
                    ev.move === 'CHAINSAW_DASH_SAW' ||
                    ev.move === 'CHAINSAW_TIME_OUT'
                  ? -4.0
                  : -5.4;

          actorRig.tPos.set(startX, 0, 0.35 * dir);
          defRig.tPos.set(startX + dir * 2.2, 0, -0.5 * dir);

          // Injury alert burst on court!
          if (ev.injuredActor && p > 0.72 && injuryBurstFiredId !== ev.id) {
            injuryBurstFiredId = ev.id;
            const injuredRig = ev.injuredActor === 'PLAYER_1' ? homeRig : awayRig;
            spawnBurst(
              _v1.set(injuredRig.root.position.x, 0.9, injuredRig.root.position.z),
              '#ef4444',
              22,
              4.2
            );
            spawnShockwave(injuredRig.root.position, '#ef4444', 3.4);
          }

          // Behind the Shadow Clones passive trail
          if (
            ev.maestroClass === 'BEHIND_SHADOW' &&
            ev.success &&
            (ev.move === 'DRIBBLE' || ev.move === 'SHADOW_PHANTOM')
          ) {
            const spread = Math.sin(p * Math.PI) * 2.5;
            shadowClones.forEach((sc, idx) => {
              sc.group.visible = true;
              const angle = (idx / shadowClones.length) * Math.PI * 2 + p * 3.8;
              sc.group.position.set(
                actorRig.root.position.x - dir * 0.8 + Math.cos(angle) * spread * 0.55,
                0,
                actorRig.root.position.z + Math.sin(angle) * spread
              );
              sc.group.rotation.y = actorRig.root.rotation.y + p * 2.0;
              sc.mat.opacity = 0.5 * (1 - p * 0.35);
            });
          }

          // Compress main move into [0..0.34] if Baldy summons 4 of him for 10 kicks or belly bounce!
          const hasBaldyKick = Boolean(ev.baldyKickedActor) && !ev.isReplay;
          const hasBaldyBounce = Boolean(ev.baldyBouncedActor) && !ev.isReplay;
          const moveP = hasBaldyKick || hasBaldyBounce ? Math.min(1, p / 0.34) : p;

          if (ev.move === 'ALIEN_BACKUP_UFO' && ev.success) {
            // TALL ALIEN BACK UP (AI Turn or Instant Replay): UFO warps in, tractor-steals ball, blasts into net!
            showTrail = true;
            trailColor = '#a3e635';
            stadium.perimeterMat.color.set('#a3e635');
            stadium.perimeterMat.opacity = 0.85;

            const stealX = defRig.root.position.x;
            const stealZ = defRig.root.position.z;
            const shootSpotX = targetRim.x - dir * 3.8;
            const shootSpotZ = 0;

            ufoProp.root.visible = true;
            ufoProp.ringGroup.rotation.y = tSec * 3.8;
            ufoTargetRing.visible = moveP < 0.72;

            actorRig.tPos.set(startX, 0, 0.35 * dir);
            actorRig.tRArmZ = dir * 2.75;
            actorRig.tLArmZ = dir * 1.4;

            if (moveP < 0.36) {
              // Phase 1: UFO descends over the opponent & locks tractor beam onto the ball!
              const sp = easeOutCubic(moveP / 0.36);
              const ufoX = THREE.MathUtils.lerp(startX - dir * 3.0, stealX, sp);
              const ufoY = THREE.MathUtils.lerp(11.5, 4.7, sp);
              const ufoZ = THREE.MathUtils.lerp(-2.5, stealZ, sp);
              ufoProp.root.position.set(ufoX, ufoY, ufoZ);
              ufoProp.root.rotation.set(0, 0, -dir * 0.14 * (1 - sp));
              ufoProp.tractorMat.opacity = 0.25 + sp * 0.32;
              ufoProp.tractorMat.color.set('#a3e635');
              ufoTargetRing.position.set(ufoX, 0.04, ufoZ);
              ufoTargetRingMat.color.set('#a3e635');

              ballPosX = stealX - dir * 0.4;
              ballPosZ = stealZ;
              ballPosY = BALL_R + Math.abs(Math.sin(tSec * 6)) * 0.45;
            } else if (moveP < 0.68) {
              // Phase 2: Tractor beam snatches ball into UFO & zooms toward target rim!
              const fp = easeInOutCubic((moveP - 0.36) / 0.32);
              const ufoX = THREE.MathUtils.lerp(stealX, shootSpotX, fp);
              const ufoY = 4.7 + Math.sin(fp * Math.PI) * 0.45;
              const ufoZ = THREE.MathUtils.lerp(stealZ, shootSpotZ, fp);
              ufoProp.root.position.set(ufoX, ufoY, ufoZ);
              ufoProp.root.rotation.set(0, 0, -dir * 0.22 * Math.sin(fp * Math.PI));
              ufoProp.tractorMat.opacity = 0.52;
              ufoProp.tractorMat.color.set('#c084fc');
              ufoTargetRing.position.set(ufoX, 0.04, ufoZ);

              const liftT = Math.min(1, fp * 2.4);
              ballPosX = ufoX;
              ballPosZ = ufoZ;
              ballPosY = THREE.MathUtils.lerp(1.2, ufoY - 0.55, liftT);
              ballMat.emissive.set('#a3e635');
              ballMat.emissiveIntensity = 1.6;
              fxLight.position.set(ufoX, ufoY - 0.8, ufoZ);
              fxLight.color.set('#a3e635');
              fxLight.intensity = 6.5;

              if (ufoBeamBurstId !== ev.id) {
                ufoBeamBurstId = ev.id;
                spawnBurst(_v1.set(stealX, 1.4, stealZ), '#a3e635', 26, 5.2);
                spawnShockwave(_v2.set(stealX, 0.05, stealZ), '#a3e635', 4.4);
              }
            } else if (moveP < 0.89) {
              // Phase 3: UFO aims cosmic laser & blasts ball straight into the net!
              const st = easeInOutCubic((moveP - 0.68) / 0.21);
              ufoProp.root.position.set(shootSpotX, 4.7, shootSpotZ);
              ufoProp.root.rotation.set(0, 0, 0);
              ufoProp.tractorMat.opacity = 0.16;

              ballPosX = THREE.MathUtils.lerp(shootSpotX, targetRim.x, st);
              ballPosZ = THREE.MathUtils.lerp(shootSpotZ, 0, st);
              ballPosY = THREE.MathUtils.lerp(4.1, RIM_Y + 0.2, st) + Math.sin(st * Math.PI) * 1.1;
              ballMat.emissive.set('#a3e635');
              ballMat.emissiveIntensity = 1.9;
              fxLight.position.set(ballPosX, ballPosY, ballPosZ);
              fxLight.color.set('#a3e635');
              fxLight.intensity = 6.0;
            } else {
              // Phase 4: Swish & Alien Fireworks!
              const nt = (moveP - 0.89) / 0.11;
              ufoProp.root.position.set(shootSpotX, 4.9 + nt * 1.4, shootSpotZ);
              ufoProp.tractorMat.opacity = 0.08;
              ballPosX = targetRim.x;
              ballPosZ = 0;
              ballPosY = Math.max(BALL_R, RIM_Y - nt * 2.8);
              targetHoop.netGroup.scale.set(1.34, 0.82, 1.34);

              if (burstFiredId !== ev.id) {
                burstFiredId = ev.id;
                crowdExciteTimer = 2.1;
                rimFlashTimer = 0.9;
                rimFlashMat.color.set('#a3e635');
                rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                shakeAmt = 0.36;
                if (isP1Actor) rimDipRight = 0.26;
                else rimDipLeft = 0.26;
                spawnBurst(targetRim, '#a3e635', 34, 6.6);
                spawnBurst(targetRim, '#c084fc', 24, 5.4);
                spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#a3e635', 5.8);
                spawnShockwave(_v1.set(targetRim.x, 0.08, 0), '#c084fc', 3.8);
              }
            }
          } else if (ev.move === 'FOODIE_FOOD_TOWER' && ev.success) {
            // FOODIE: BUILD GIANT FOOD TOWER -> EAT ALL 5 LAYERS -> MEGA FART ROCKET INTO THE AIR!
            showTrail = true;
            trailColor = '#84cc16';
            stadium.perimeterMat.color.set('#84cc16');
            stadium.perimeterMat.opacity = 0.88;

            const towerX = startX + dir * 1.45;
            const towerZ = 0.35 * dir;

            if (moveP < 0.26) {
              // Phase 1: Build the towering 5-tier feast right in front of Foodie!
              const bp = moveP / 0.26;
              foodTower.root.visible = true;
              foodTower.root.position.set(towerX, 0, towerZ);
              foodTower.root.rotation.y = tSec * 1.6;
              foodTower.layers.forEach((layer, idx) => {
                const startT = idx * 0.16;
                const lt = THREE.MathUtils.clamp((bp - startT) / 0.24, 0, 1);
                layer.visible = lt > 0.01;
                layer.scale.setScalar(easeOutCubic(lt));
              });
              actorRig.tPos.set(startX, Math.abs(Math.sin(bp * Math.PI * 3)) * 0.2, towerZ);
              actorRig.tLArmZ = dir * (1.2 + Math.sin(bp * Math.PI * 3) * 0.6);
              actorRig.tRArmZ = dir * (1.2 + Math.sin(bp * Math.PI * 3) * 0.6);
              ballPosX = actorRig.root.position.x + dir * 0.45;
              ballPosY = 1.2 + Math.sin(bp * Math.PI * 2) * 0.2;
              ballPosZ = towerZ + 0.35;
            } else if (moveP < 0.54) {
              // Phase 2: Gobble every single layer of the Food Tower -> belly swells MASSIVE!
              const ep = (moveP - 0.26) / 0.28;
              foodTower.root.visible = true;
              foodTower.root.position.set(towerX, 0, towerZ);
              foodTower.root.rotation.y = tSec * 2.5;

              const layersLeft = 5 - ep * 5;
              const currentTier = Math.max(0, Math.min(4, Math.floor(layersLeft)));
              foodTower.layers.forEach((layer, idx) => {
                if (idx > currentTier) {
                  layer.visible = false;
                } else if (idx === currentTier) {
                  const frac = layersLeft - currentTier;
                  layer.visible = frac > 0.05;
                  layer.scale.setScalar(Math.max(0.05, frac));
                } else {
                  layer.visible = true;
                  layer.scale.setScalar(1);
                }
              });

              if (foodTowerEatStep !== currentTier) {
                foodTowerEatStep = currentTier;
                spawnBurst(_v1.set(towerX, 0.7 + currentTier * 0.32, towerZ), '#fbbf24', 12, 3.8);
                spawnBurst(_v1.set(towerX, 0.7 + currentTier * 0.32, towerZ), '#f472b6', 8, 3.2);
              }

              const bigBelly = 1.15 + ep * 1.1;
              if (isP1Actor) homeBellyBoost = bigBelly;
              else awayBellyBoost = bigBelly;
              setRigHeavyFoodie(actorRig, true, bigBelly);

              actorRig.tPos.set(startX + dir * 0.55, Math.abs(Math.sin(ep * Math.PI * 5)) * 0.14, towerZ);
              actorRig.tTorsoZ = -dir * 0.22 + Math.sin(ep * Math.PI * 6) * 0.08;
              actorRig.tLArmZ = dir * 1.3;
              actorRig.tRArmZ = dir * 1.3;
              ballPosX = actorRig.root.position.x + dir * 0.55;
              ballPosY = 1.4;
              ballPosZ = towerZ;
              shakeAmt = Math.max(shakeAmt, 0.12);
            } else if (moveP < 0.88) {
              // Phase 3: MEGA FART ROCKET LAUNCH INTO THE AIR!
              const ft = easeInOutCubic((moveP - 0.54) / 0.34);
              const shrinkBelly = 2.25 - ft * 1.15;
              if (isP1Actor) homeBellyBoost = shrinkBelly;
              else awayBellyBoost = shrinkBelly;
              setRigHeavyFoodie(actorRig, true, shrinkBelly);

              const flyX = THREE.MathUtils.lerp(startX + dir * 0.6, targetRim.x - dir * 0.85, ft);
              const flyY = THREE.MathUtils.lerp(0.3, RIM_Y + 0.5, ft) + Math.sin(ft * Math.PI) * 4.2;
              actorRig.tPos.set(flyX, flyY, THREE.MathUtils.lerp(towerZ, 0, ft));
              actorRig.tPitch = -dir * 0.72;
              actorRig.tTorsoZ = -dir * 0.2;
              actorRig.tLArmZ = dir * 2.4;
              actorRig.tRArmZ = dir * 2.4;
              actorRig.tLLegZ = -dir * 0.45;
              actorRig.tRLegZ = -dir * 0.45;

              // Position glowing Fart Jet Cone right behind Foodie!
              fartJetGroup.visible = true;
              fartJetGroup.position.set(
                actorRig.root.position.x - dir * 0.72,
                Math.max(0.4, actorRig.root.position.y + 0.65),
                actorRig.root.position.z
              );
              fartJetGroup.rotation.z = dir * 0.85;
              const jetPulse = 0.9 + Math.sin(tSec * 42) * 0.25;
              fartJetGroup.scale.set(jetPulse, 1 + Math.cos(tSec * 36) * 0.22, jetPulse);

              if (fartLaunchBurstId !== ev.id) {
                fartLaunchBurstId = ev.id;
                shakeAmt = 0.45;
                spawnBurst(_v1.set(startX, 0.7, towerZ), '#84cc16', 32, 6.2);
                spawnBurst(_v1.set(startX, 0.7, towerZ), '#fde047', 22, 5.0);
                spawnShockwave(_v2.set(startX, 0.05, towerZ), '#84cc16', 5.2);
              } else if (Math.random() < 0.55) {
                spawnBurst(
                  _v1.set(
                    actorRig.root.position.x - dir * 0.8,
                    Math.max(0.35, actorRig.root.position.y + 0.45),
                    actorRig.root.position.z
                  ),
                  Math.random() < 0.65 ? '#84cc16' : '#fde047',
                  3,
                  3.2,
                  1.5
                );
              }

              ballPosX = actorRig.root.position.x + dir * 0.65;
              ballPosY = actorRig.root.position.y + 1.55;
              ballPosZ = actorRig.root.position.z;
              ballMat.emissive.set('#84cc16');
              ballMat.emissiveIntensity = 1.75;
              fxLight.position.set(actorRig.root.position.x, actorRig.root.position.y + 1.2, actorRig.root.position.z);
              fxLight.color.set('#84cc16');
              fxLight.intensity = 6.5;

              _camPosTarget.set(flyX * 0.55, Math.max(5.5, flyY + 2.2), 14.2);
              _camLookTarget.set(flyX, flyY + 0.8, 0);
            } else {
              // Phase 4: Rim Slam & Heavy Foodie Landing!
              const nt = (moveP - 0.88) / 0.12;
              actorRig.tPos.set(targetRim.x - dir * 0.9, THREE.MathUtils.lerp(2.4, 0, easeInOutCubic(nt)), 0);
              actorRig.tPitch = 0;
              ballPosX = targetRim.x;
              ballPosZ = 0;
              ballPosY = Math.max(BALL_R, RIM_Y - nt * 2.8);
              targetHoop.netGroup.scale.set(1.36, 0.8, 1.36);

              if (burstFiredId !== ev.id) {
                burstFiredId = ev.id;
                crowdExciteTimer = 2.2;
                rimFlashTimer = 0.9;
                rimFlashMat.color.set('#84cc16');
                rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                shakeAmt = 0.52;
                if (isP1Actor) rimDipRight = 0.34;
                else rimDipLeft = 0.34;
                spawnBurst(targetRim, '#84cc16', 34, 6.8);
                spawnBurst(targetRim, '#f472b6', 22, 5.6);
                spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#84cc16', 6.2);
                spawnShockwave(_v1.set(targetRim.x, 0.08, 0), '#fde047', 4.0);
              }
            }
          } else if (ev.move === 'SAMURAI_SLICE_BALL' && ev.success) {
            // RETIRED SAMURAI: IAIDO TOSS -> KATANA FLASH SLICE IN HALF -> BOTH HALVES SWISH IN!
            showTrail = true;
            trailColor = '#2dd4bf';
            stadium.perimeterMat.color.set('#2dd4bf');
            stadium.perimeterMat.opacity = 0.88;

            const sliceX = startX + dir * 1.15;
            const sliceZ = 0.35 * dir;

            if (moveP < 0.25) {
              // Phase 1: Low iaido crouch & toss basketball high into the air
              const tp = easeOutCubic(moveP / 0.25);
              setRigSamurai(actorRig, true, false);
              actorRig.tPos.set(startX, 0, sliceZ);
              actorRig.tTorsoX = 0.22;
              actorRig.tLKneeZ = -0.35;
              actorRig.tRKneeZ = -0.35;
              actorRig.tLArmZ = dir * (0.8 + tp * 1.4);
              actorRig.tRArmZ = -dir * 0.45;
              ballPosX = THREE.MathUtils.lerp(startX + dir * 0.4, sliceX, tp);
              ballPosY = THREE.MathUtils.lerp(1.15, 2.75, tp);
              ballPosZ = sliceZ;
              ballMat.emissive.set('#2dd4bf');
              ballMat.emissiveIntensity = 0.9;
            } else if (moveP < 0.54) {
              // Phase 2: BLITZ KATANA SLASH! Samurai dashes past & cuts ball clean in two!
              const sp = (moveP - 0.25) / 0.29;
              setRigSamurai(actorRig, true, true);
              actorRig.tPos.set(
                THREE.MathUtils.lerp(startX, startX + dir * 2.7, easeOutCubic(sp)),
                Math.sin(sp * Math.PI) * 0.55,
                sliceZ
              );
              actorRig.tTorsoZ = -dir * 0.34;
              actorRig.tRArmZ = dir * (2.6 - sp * 4.0);
              actorRig.tRElbowZ = 0.1;

              shadowClones.forEach((sc, idx) => {
                sc.group.visible = true;
                sc.group.position.set(
                  actorRig.root.position.x - dir * (0.45 + idx * 0.5),
                  0,
                  sliceZ
                );
                sc.mat.color.set('#2dd4bf');
                sc.mat.opacity = 0.48 * (1 - sp * 0.4);
              });

              if (sp < 0.42) {
                ballPosX = sliceX;
                ballPosY = 2.75;
                ballPosZ = sliceZ;
                ballMat.emissive.set('#5eead4');
                ballMat.emissiveIntensity = 2.0;
              } else {
                // Ball splits in half right as the blade connects!
                const splitT = (sp - 0.42) / 0.58;
                ballMesh.visible = false;
                slicedHalfA.visible = true;
                slicedHalfB.visible = true;
                slicedHalfA.position.set(sliceX, 2.75 + splitT * 0.35, sliceZ - splitT * 0.42);
                slicedHalfB.position.set(sliceX, 2.75 - splitT * 0.2, sliceZ + splitT * 0.42);
                slicedHalfA.rotation.set(tSec * 9, tSec * 7, 0.35);
                slicedHalfB.rotation.set(-tSec * 9, -tSec * 7, Math.PI - 0.35);

                slashArcMesh.visible = true;
                slashArcMesh.position.set(sliceX, 2.72, sliceZ);
                slashArcMesh.rotation.set(0.35, 0, -dir * (0.4 + splitT * 2.2));
                slashArcMat.opacity = Math.max(0, 1 - splitT * 0.9);
                slashArcMesh.scale.setScalar(1 + splitT * 0.65);

                if (samuraiSlashBurstId !== ev.id) {
                  samuraiSlashBurstId = ev.id;
                  shakeAmt = 0.38;
                  spawnBurst(_v1.set(sliceX, 2.72, sliceZ), '#2dd4bf', 32, 6.4);
                  spawnBurst(_v1.set(sliceX, 2.72, sliceZ), '#ffffff', 18, 5.2);
                  spawnShockwave(_v2.set(sliceX, 2.72, sliceZ), '#5eead4', 4.6, 2.72);
                  fxLight.position.set(sliceX, 2.8, sliceZ);
                  fxLight.color.set('#5eead4');
                  fxLight.intensity = 7.0;
                }
              }
            } else if (moveP < 0.88) {
              // Phase 3: Samurai strikes cool pose while BOTH sliced halves soar into the hoop!
              const ft = easeInOutCubic((moveP - 0.54) / 0.34);
              setRigSamurai(actorRig, true, true);
              actorRig.tPos.set(startX + dir * 2.7, 0, sliceZ);
              actorRig.tTorsoZ = 0;
              actorRig.tRArmZ = -dir * 0.55;
              actorRig.tRElbowZ = 0.15;

              ballMesh.visible = false;
              slicedHalfA.visible = true;
              slicedHalfB.visible = true;

              const ax = THREE.MathUtils.lerp(sliceX, targetRim.x, ft);
              const ay = THREE.MathUtils.lerp(3.0, RIM_Y + 0.2, ft) + Math.sin(ft * Math.PI) * 2.8;
              const az = THREE.MathUtils.lerp(sliceZ - 0.42, -0.1, ft) - Math.sin(ft * Math.PI) * 0.55;

              const ftB = Math.max(0, Math.min(1, ft * 0.94));
              const bx = THREE.MathUtils.lerp(sliceX, targetRim.x, ftB);
              const by = THREE.MathUtils.lerp(2.55, RIM_Y + 0.25, ftB) + Math.sin(ftB * Math.PI) * 2.3;
              const bz = THREE.MathUtils.lerp(sliceZ + 0.42, 0.1, ftB) + Math.sin(ftB * Math.PI) * 0.55;

              slicedHalfA.position.set(ax, ay, az);
              slicedHalfB.position.set(bx, by, bz);
              slicedHalfA.rotation.set(tSec * 12, tSec * 9, 0.3);
              slicedHalfB.rotation.set(-tSec * 12, -tSec * 9, Math.PI - 0.3);

              ballPosX = ax;
              ballPosY = ay;
              ballPosZ = az;
              fxLight.position.set(ax, ay, az);
              fxLight.color.set('#2dd4bf');
              fxLight.intensity = 5.2;
            } else {
              // Phase 4: DOUBLE SWISH! Both sliced halves drop cleanly through the net!
              const nt = (moveP - 0.88) / 0.12;
              setRigSamurai(actorRig, true, false);
              ballMesh.visible = false;
              slicedHalfA.visible = true;
              slicedHalfB.visible = true;
              slicedHalfA.position.set(targetRim.x, Math.max(BALL_R, RIM_Y - nt * 2.8), -0.08);
              slicedHalfB.position.set(targetRim.x, Math.max(BALL_R, RIM_Y + 0.2 - nt * 2.6), 0.08);
              targetHoop.netGroup.scale.set(1.34, 0.82, 1.34);

              if (burstFiredId !== ev.id) {
                burstFiredId = ev.id;
                crowdExciteTimer = 2.2;
                rimFlashTimer = 0.9;
                rimFlashMat.color.set('#2dd4bf');
                rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                shakeAmt = 0.42;
                if (isP1Actor) rimDipRight = 0.26;
                else rimDipLeft = 0.26;
                spawnBurst(targetRim, '#2dd4bf', 34, 6.6);
                spawnBurst(targetRim, '#fbbf24', 22, 5.4);
                spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#2dd4bf', 6.0);
                spawnShockwave(_v1.set(targetRim.x, 0.08, 0), '#fbbf24', 3.8);
              }
            }
          } else if (ev.move === 'FOODIE_EAT_BALL' && ev.success) {
            // FOODIE: EAT THE BALL -> GIANT SWOLLEN BELLY -> BURP CANNON INTO HOOP!
            showTrail = true;
            trailColor = '#f472b6';
            stadium.perimeterMat.color.set('#f472b6');
            stadium.perimeterMat.opacity = 0.85;

            if (moveP < 0.28) {
              // Stomp forward & pull/suck the ball right into Foodie's mouth!
              const ep = easeInOutCubic(moveP / 0.28);
              actorRig.tPos.set(startX + dir * ep * 1.4, Math.abs(Math.sin(ep * Math.PI * 2)) * 0.25, 0.35 * dir);
              actorRig.tTorsoZ = -dir * 0.14;
              actorRig.tLArmZ = dir * (0.9 + ep * 0.8);
              actorRig.tRArmZ = dir * (0.9 + ep * 0.8);
              ballPosX = THREE.MathUtils.lerp(actorRig.root.position.x + dir * 0.8, actorRig.root.position.x + dir * 0.2, ep);
              ballPosY = THREE.MathUtils.lerp(1.1, 1.85, ep);
              ballPosZ = actorRig.root.position.z;
              ballScale = 1 - ep * 0.88;
              shakeAmt = Math.max(shakeAmt, 0.08);
            } else if (moveP < 0.62) {
              // BALL SWALLOWED! Belly swells HUGE and radiates pink/gold shockwaves!
              const sp = (moveP - 0.28) / 0.34;
              const jiggle = Math.sin(sp * Math.PI * 4) * 0.14;
              if (isP1Actor) homeBellyBoost = 1.65 + Math.sin(sp * Math.PI) * 0.35;
              else awayBellyBoost = 1.65 + Math.sin(sp * Math.PI) * 0.35;
              setRigHeavyFoodie(actorRig, true, isP1Actor ? homeBellyBoost : awayBellyBoost);

              actorRig.tPos.set(startX + dir * 1.4, Math.abs(Math.sin(sp * Math.PI * 2)) * 0.22, 0.35 * dir);
              actorRig.tTorsoZ = jiggle;
              actorRig.tLArmZ = -dir * 0.85;
              actorRig.tRArmZ = dir * 0.85;
              ballMesh.visible = false;

              auraBeam.visible = true;
              auraBeam.position.set(actorRig.root.position.x, 1.7, actorRig.root.position.z);
              auraBeamMat.color.set('#f472b6');
              auraBeamMat.opacity = 0.36;

              if (foodieBellyBurstId !== ev.id) {
                foodieBellyBurstId = ev.id;
                shakeAmt = 0.38;
                spawnBurst(_v1.set(actorRig.root.position.x, 1.35, actorRig.root.position.z), '#f472b6', 30, 5.4);
                spawnBurst(_v1.set(actorRig.root.position.x, 1.35, actorRig.root.position.z), '#fbbf24', 18, 4.2);
                spawnShockwave(actorRig.root.position, '#f472b6', 4.8);
                fxLight.position.set(actorRig.root.position.x, 1.8, actorRig.root.position.z);
                fxLight.color.set('#f472b6');
                fxLight.intensity = 6.5;
              }
            } else if (moveP < 0.88) {
              // BURP CANNON! Spit the glowing ball at Mach speed into the hoop!
              const ft = easeInOutCubic((moveP - 0.62) / 0.26);
              if (isP1Actor) homeBellyBoost = 1.05;
              else awayBellyBoost = 1.05;
              setRigHeavyFoodie(actorRig, true, 1.05);

              actorRig.tTorsoZ = dir * 0.24;
              actorRig.tLArmZ = dir * 1.9;
              actorRig.tRArmZ = dir * 1.9;

              const sx = startX + dir * 1.65;
              ballMesh.visible = true;
              ballScale = 1.2;
              ballPosX = THREE.MathUtils.lerp(sx, targetRim.x, ft);
              ballPosZ = THREE.MathUtils.lerp(0.35 * dir, 0, ft);
              ballPosY = THREE.MathUtils.lerp(1.9, RIM_Y + 0.2, ft) + Math.sin(ft * Math.PI) * 3.2;
              ballMat.emissive.set('#f472b6');
              ballMat.emissiveIntensity = 1.85;
              fxLight.position.set(ballPosX, ballPosY, ballPosZ);
              fxLight.color.set('#f472b6');
              fxLight.intensity = 6.0;
            } else {
              const nt = (moveP - 0.88) / 0.12;
              ballPosX = targetRim.x;
              ballPosZ = 0;
              ballPosY = Math.max(BALL_R, RIM_Y - nt * 2.8);
              targetHoop.netGroup.scale.set(1.32, 0.82, 1.32);
              if (burstFiredId !== ev.id) {
                burstFiredId = ev.id;
                crowdExciteTimer = 2.0;
                rimFlashTimer = 0.85;
                rimFlashMat.color.set('#f472b6');
                rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                shakeAmt = 0.42;
                if (isP1Actor) rimDipRight = 0.26;
                else rimDipLeft = 0.26;
                spawnBurst(targetRim, '#f472b6', 32, 6.4);
                spawnBurst(targetRim, '#fbbf24', 24, 5.4);
                spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#f472b6', 5.8);
                spawnShockwave(_v1.set(targetRim.x, 0.08, 0), '#fbbf24', 3.8);
              }
            }
          } else if (ev.move === 'HUSS_HUSS_HUSS' && ev.success) {
            stadium.perimeterMat.color.set('#84cc16');
            stadium.perimeterMat.opacity = 0.85;
            // HUSS HUSS HUSS: Triple Ankle-Breaker Crossover + Defender Falls Flat + Step-Back 3PT!
            showTrail = true;
            trailColor = '#84cc16';

            if (moveP < 0.42) {
              // 3 rapid crossover zig-zags ("HUSS! HUSS! HUSS!")
              const cp = moveP / 0.42;
              const zig = Math.sin(cp * Math.PI * 3);
              actorRig.tPos.set(startX + dir * cp * 2.1, Math.abs(zig) * 0.18, zig * 1.45);
              actorRig.tTorsoZ = -dir * 0.22;
              actorRig.tTorsoX = zig * 0.28;
              actorRig.tRArmZ = dir * (0.7 + Math.abs(zig) * 0.45);
              actorRig.tRElbowZ = 0.65;
              actorRig.tLLegZ = zig * 0.5;
              actorRig.tRLegZ = -zig * 0.5;
              actorRig.tLKneeZ = -0.35;
              actorRig.tRKneeZ = -0.35;

              // Defender stumbles backwards and spins!
              defRig.tPos.set(startX + dir * (2.4 + cp * 1.2), 0, -zig * 0.65);
              defRig.tYaw = (isP1Actor ? Math.PI : 0) + cp * Math.PI * 1.5;

              // Speed shadow clones
              shadowClones.forEach((sc, idx) => {
                sc.group.visible = true;
                sc.group.position.set(
                  actorRig.root.position.x - dir * (0.45 + idx * 0.45),
                  0,
                  Math.sin((cp - idx * 0.1) * Math.PI * 3) * 1.2
                );
                sc.mat.color.set('#84cc16');
                sc.mat.opacity = 0.42;
              });

              ballPosX = actorRig.root.position.x + dir * 0.42;
              ballPosZ = actorRig.root.position.z + zig * 0.35;
              ballPosY = BALL_R + Math.abs(Math.cos(cp * Math.PI * 3)) * 0.85;
            } else if (moveP < 0.62) {
              // ANKLE SNAP! Defender collapses flat onto the floor, player steps back behind arc!
              const sp = easeOutCubic((moveP - 0.42) / 0.2);
              actorRig.tPos.set(startX + dir * (2.1 - sp * 2.4), Math.sin(sp * Math.PI) * 0.9, 0.35 * dir);
              actorRig.tRArmZ = dir * (1.2 + sp * 1.45);
              actorRig.tRElbowZ = 0.25;
              actorRig.tLArmZ = dir * 1.6;

              // Defender knocked flat with broken ankles!
              defRig.tPos.set(startX + dir * 3.8, 0.28, -0.4);
              defRig.tPitch = -dir * 1.42; // fallen flat on back!
              defRig.tLLegZ = 0.55;
              defRig.tRLegZ = -0.45;
              defRig.tLKneeZ = -0.8;

              if (ankleBurstFiredId !== ev.id) {
                ankleBurstFiredId = ev.id;
                shakeAmt = 0.28;
                spawnBurst(_v1.set(defRig.root.position.x, 0.3, defRig.root.position.z), '#ef4444', 28, 5.2);
                spawnShockwave(_v2.set(defRig.root.position.x, 0.05, defRig.root.position.z), '#84cc16', 4.4);
                fxLight.position.set(defRig.root.position.x, 1.8, defRig.root.position.z);
                fxLight.color.set('#84cc16');
                fxLight.intensity = 6.0;
              }

              ballPosX = actorRig.root.position.x + dir * 0.35;
              ballPosZ = actorRig.root.position.z;
              ballPosY = actorRig.tPos.y + 1.95;
            } else {
              // Defender still down holding ankles while 3PT drains!
              defRig.tPos.set(startX + dir * 3.8, 0.28, -0.4);
              defRig.tPitch = -dir * 1.42;
              defRig.tLLegZ = 0.55;

              const flightT = easeInOutCubic(Math.min(1, (moveP - 0.62) / 0.26));
              if (moveP < 0.88) {
                const sx = startX - dir * 0.3;
                ballPosX = THREE.MathUtils.lerp(sx, targetRim.x, flightT);
                ballPosZ = THREE.MathUtils.lerp(0.35 * dir, 0, flightT);
                ballPosY = THREE.MathUtils.lerp(2.25, RIM_Y + 0.2, flightT) + Math.sin(flightT * Math.PI) * 3.6;
                ballMat.emissive.set('#84cc16');
                ballMat.emissiveIntensity = 1.6;
              } else {
                const nt = (moveP - 0.88) / 0.12;
                ballPosX = targetRim.x;
                ballPosZ = 0;
                ballPosY = Math.max(BALL_R, RIM_Y - nt * 2.8);
                targetHoop.netGroup.scale.set(1.26, 0.85, 1.26);
                if (burstFiredId !== ev.id) {
                  burstFiredId = ev.id;
                  crowdExciteTimer = 2.0;
                  rimFlashTimer = 0.85;
                  rimFlashMat.color.set('#84cc16');
                  rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                  if (isP1Actor) rimDipRight = 0.22;
                  else rimDipLeft = 0.22;
                  spawnBurst(targetRim, '#84cc16', 44, 6.4);
                  spawnBurst(targetRim, '#fde047', 18, 4.8);
                  spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#84cc16', 5.6);
                  spawnShockwave(_v1.set(targetRim.x, 0.08, 0), '#fde047', 3.6);
                }
              }
            }
          } else if (ev.move === 'CHAINSAW_DASH_SAW' && ev.success) {
            // CHAINSAW DASHER: Dash Saw — Chainsaw rev & dash-dodge past opponent, then backflip 3-point shot!
            showTrail = true;
            trailColor = '#facc15';
            stadium.perimeterMat.color.set('#fb923c');
            stadium.perimeterMat.opacity = 0.85;

            const dashEndX = startX + dir * 4.4;
            const dodgeZ = 2.65 * dir;

            if (moveP < 0.36) {
              // Phase 1: Chainsaw revs with sparks, player S-curve dashes cleanly around defender!
              const dt1 = easeInOutCubic(moveP / 0.36);
              const px = THREE.MathUtils.lerp(startX, dashEndX, dt1);
              const pz = Math.sin(dt1 * Math.PI) * dodgeZ + 0.35 * dir * (1 - dt1);
              actorRig.tPos.set(px, 0, pz);
              actorRig.tTorsoZ = -dir * 0.36;
              actorRig.tRArmZ = dir * 1.95;
              actorRig.tLArmZ = -dir * 0.45;
              actorRig.tRElbowZ = 0.14;
              actorRig.tLLegZ = Math.sin(dt1 * Math.PI * 5) * 0.65;
              actorRig.tRLegZ = -Math.sin(dt1 * Math.PI * 5) * 0.65;

              // Defender lunges & whiffs completely!
              defRig.tPos.set(startX + dir * 2.1, 0, -0.85 * dir);
              defRig.tTorsoZ = dir * 0.38;
              defRig.tPitch = -dir * 0.28 * dt1;
              defRig.tLArmZ = 1.4;
              defRig.tRArmZ = -1.4;

              // Orange/yellow speed ghosts trail behind the Chainsaw Dasher
              shadowClones.forEach((sc, idx) => {
                sc.group.visible = true;
                sc.mat.color.set(idx % 2 === 0 ? '#facc15' : '#fb923c');
                const lag = (idx + 1) * 0.12;
                const lt = Math.max(0, dt1 - lag);
                sc.group.position.set(
                  THREE.MathUtils.lerp(startX, dashEndX, lt),
                  0,
                  Math.sin(lt * Math.PI) * dodgeZ + 0.35 * dir * (1 - lt)
                );
                sc.group.rotation.y = actorRig.root.rotation.y;
                sc.mat.opacity = 0.55 - idx * 0.1;
              });

              ballPosX = px + dir * 0.35;
              ballPosZ = pz - 0.32 * dir;
              ballPosY = 1.25;

              if (chainsawSparkBurstId !== ev.id && moveP > 0.08) {
                chainsawSparkBurstId = ev.id;
                shakeAmt = 0.22;
                spawnBurst(_v1.set(startX + dir * 0.8, 0.9, 0.35 * dir), '#facc15', 24, 5.8);
                spawnBurst(_v1.set(startX + dir * 0.8, 0.9, 0.35 * dir), '#fb923c', 18, 4.6);
                spawnShockwave(_v2.set(startX, 0.05, 0.35 * dir), '#fb923c', 4.2);
              }
            } else if (moveP < 0.72) {
              // Phase 2: Full 360-degree BACKFLIP jump shot while releasing the fiery ball mid-flip!
              const ft = (moveP - 0.36) / 0.36;
              const jumpY = Math.sin(ft * Math.PI) * 2.45;
              actorRig.tPos.set(dashEndX, jumpY, 0.2 * dir);
              actorRig.tPitch = dir * ft * Math.PI * 2;
              actorRig.tTorsoZ = dir * 0.25;
              actorRig.tLKneeZ = -0.85;
              actorRig.tRKneeZ = -0.85;
              actorRig.tRArmZ = dir * 2.65;
              actorRig.tLArmZ = dir * 2.35;

              // Stunned defender stays tripped up behind
              defRig.tPos.set(startX + dir * 2.0, 0, -0.95 * dir);
              defRig.tPitch = -dir * 0.42;

              auraBeam.visible = true;
              auraBeam.position.set(dashEndX, jumpY + 1.1, 0.2 * dir);
              auraBeamMat.color.set('#fb923c');
              auraBeamMat.opacity = Math.sin(ft * Math.PI) * 0.35;

              if (moveP < 0.54) {
                ballPosX = dashEndX + dir * 0.32;
                ballPosZ = 0.2 * dir;
                ballPosY = jumpY + 1.85;
              } else {
                const bt = easeInOutCubic((moveP - 0.54) / 0.34);
                ballPosX = THREE.MathUtils.lerp(dashEndX + dir * 0.32, targetRim.x, bt);
                ballPosZ = THREE.MathUtils.lerp(0.2 * dir, 0, bt);
                ballPosY = THREE.MathUtils.lerp(3.2, RIM_Y + 0.2, bt) + Math.sin(bt * Math.PI) * 2.3;
                ballMat.emissive.set('#fb923c');
                ballMat.emissiveIntensity = 1.9;
                fxLight.position.set(ballPosX, ballPosY, ballPosZ);
                fxLight.color.set('#facc15');
                fxLight.intensity = 6.0;
              }
            } else {
              // Phase 3: Dasher lands heroically as shot rockets through the hoop!
              const lt = easeOutCubic(Math.min(1, (moveP - 0.72) / 0.16));
              actorRig.tPos.set(dashEndX, 0, 0.2 * dir);
              actorRig.tPitch = 0;
              actorRig.tLArmZ = dir * 1.4;
              actorRig.tRArmZ = dir * 2.2;

              if (moveP < 0.88) {
                const bt = easeInOutCubic((moveP - 0.54) / 0.34);
                ballPosX = THREE.MathUtils.lerp(dashEndX + dir * 0.32, targetRim.x, bt);
                ballPosZ = THREE.MathUtils.lerp(0.2 * dir, 0, bt);
                ballPosY = THREE.MathUtils.lerp(3.2, RIM_Y + 0.2, bt) + Math.sin(bt * Math.PI) * 2.3;
                ballMat.emissive.set('#fb923c');
                ballMat.emissiveIntensity = 1.9;
              } else {
                const nt = (moveP - 0.88) / 0.12;
                ballPosX = targetRim.x;
                ballPosZ = 0;
                ballPosY = Math.max(BALL_R, RIM_Y - nt * 2.8);
                targetHoop.netGroup.scale.set(1.28, 0.84, 1.28);
                if (burstFiredId !== ev.id) {
                  burstFiredId = ev.id;
                  crowdExciteTimer = 2.0;
                  rimFlashTimer = 0.85;
                  rimFlashMat.color.set('#facc15');
                  rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                  if (isP1Actor) rimDipRight = 0.22;
                  else rimDipLeft = 0.22;
                  shakeAmt = 0.3;
                  spawnBurst(targetRim, '#facc15', 42, 6.4);
                  spawnBurst(targetRim, '#fb923c', 26, 5.2);
                  spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#facc15', 5.6);
                  spawnShockwave(_v1.set(targetRim.x, 0.08, 0), '#fb923c', 3.6);
                }
              }
              void lt;
            }
          } else if (ev.move === 'ALIEN_BALDY_DUNK' && ev.success) {
            // TALL ALIEN: Mad Baldy Beam — fires cosmic beam at Baldy, turning him furious to slam dunk for the team!
            showTrail = true;
            trailColor = '#ef4444';
            stadium.perimeterMat.color.set('#a3e635');
            stadium.perimeterMat.opacity = 0.85;

            const baldyHomeX = 3.2;
            const baldyHomeZ = -7.1;
            const takeoffX = targetRim.x - dir * 4.2;
            const landX = targetRim.x - dir * 0.9;

            actorRig.tPos.set(startX, 0, 0.35 * dir);
            actorRig.tYaw = Math.atan2(-(baldyHomeZ - 0.35 * dir), baldyHomeX - startX);
            actorRig.tRArmZ = dir * 2.25;

            if (moveP < 0.30) {
              // Phase 1: Tall Alien blasts a cosmic mind-control beam right into Baldy's dome!
              const bp = moveP / 0.30;
              const beamStart = _v1.set(startX + dir * 0.35, 2.35, 0.35 * dir);
              const beamEnd = _v2.set(baldyHomeX, 1.85, baldyHomeZ);
              const diff = beamEnd.clone().sub(beamStart);
              const dist = diff.length();

              laserBeam.visible = true;
              laserBeam.position.copy(beamStart).addScaledVector(diff, 0.5);
              laserBeam.scale.set(1.6, dist, 1.6);
              laserBeam.quaternion.setFromUnitVectors(_vUp, diff.normalize());
              laserMat.color.set('#e879f9');
              laserMat.opacity = 0.92;

              sniperRingMid.visible = true;
              sniperRingMat.color.set('#a3e635');
              sniperRingMid.position.lerpVectors(beamStart, _v2.set(baldyHomeX, 1.85, baldyHomeZ), bp);
              sniperRingMid.lookAt(baldyHomeX, 1.85, baldyHomeZ);
              sniperRingMid.rotateZ(tSec * 8);

              baldyRig.tPos.set(baldyHomeX, 0, baldyHomeZ);
              baldyRig.tTorsoZ = Math.sin(tSec * 30) * 0.25;
              baldyRig.tLArmZ = 2.3;
              baldyRig.tRArmZ = -2.3;
              baldyRig.auraMat.color.set('#ef4444');

              ballPosX = startX + dir * 0.4;
              ballPosZ = 0.35 * dir;
              ballPosY = 1.4;

              fxLight.position.set(baldyHomeX, 2.0, baldyHomeZ);
              fxLight.color.set('#e879f9');
              fxLight.intensity = 6.5;
            } else if (moveP < 0.48) {
              // Phase 2: Baldy turns bright RAGE RED & storms onto court as Tall Alien passes him the ball!
              const rp = easeInOutCubic((moveP - 0.30) / 0.18);
              baldyRig.auraMat.color.set('#ef4444');
              baldyRig.tPos.set(
                THREE.MathUtils.lerp(baldyHomeX, takeoffX, rp),
                Math.abs(Math.sin(rp * Math.PI * 3)) * 0.25,
                THREE.MathUtils.lerp(baldyHomeZ, 0, rp)
              );
              baldyRig.tYaw = isP1Actor ? 0 : Math.PI;
              baldyRig.tTorsoZ = -dir * 0.35;
              baldyRig.tLLegZ = Math.sin(rp * Math.PI * 5) * 0.65;
              baldyRig.tRLegZ = -Math.sin(rp * Math.PI * 5) * 0.65;
              baldyRig.tRArmZ = dir * 1.9;
              baldyRig.tLArmZ = dir * 1.9;

              auraBeam.visible = true;
              auraBeam.position.set(baldyRig.root.position.x, 1.7, baldyRig.root.position.z);
              auraBeamMat.color.set('#ef4444');
              auraBeamMat.opacity = 0.45;

              ballPosX = THREE.MathUtils.lerp(startX + dir * 0.4, baldyRig.root.position.x, rp);
              ballPosZ = THREE.MathUtils.lerp(0.35 * dir, baldyRig.root.position.z, rp);
              ballPosY = 1.55 + Math.sin(rp * Math.PI) * 1.25;
              ballMat.emissive.set('#ef4444');
              ballMat.emissiveIntensity = 1.5;

              if (baldyMadBurstId !== ev.id) {
                baldyMadBurstId = ev.id;
                shakeAmt = 0.32;
                spawnBurst(_v1.set(baldyHomeX, 1.4, baldyHomeZ), '#ef4444', 28, 6.0);
                spawnBurst(_v1.set(baldyHomeX, 1.4, baldyHomeZ), '#a3e635', 16, 4.8);
                spawnShockwave(_v2.set(baldyHomeX, 0.05, baldyHomeZ), '#ef4444', 4.6);
              }
            } else if (moveP < 0.86) {
              // Phase 3: Furious Baldy flies 2.85m into the air & THROWS DOWN A MONSTER DUNK!
              const dp = (moveP - 0.48) / 0.38;
              const edp = easeOutCubic(dp);
              baldyRig.auraMat.color.set('#ef4444');
              baldyRig.tPos.set(
                THREE.MathUtils.lerp(takeoffX, landX, edp),
                Math.sin(dp * Math.PI * 0.78) * 2.85,
                0
              );
              baldyRig.tYaw = (isP1Actor ? 0 : Math.PI) + edp * Math.PI * 2;
              baldyRig.tTorsoZ = -dir * 0.32;
              baldyRig.tRArmZ = dir * (2.9 - dp * 0.7);
              baldyRig.tLArmZ = dir * (2.6 - dp * 0.6);
              baldyRig.tLKneeZ = -0.5;
              baldyRig.tRKneeZ = -0.5;

              // Defender dives clear of furious Baldy!
              defRig.tPos.set(takeoffX + dir * 1.2, 0, 2.3);
              defRig.tTorsoZ = dir * 0.3;

              auraBeam.visible = true;
              auraBeam.position.set(baldyRig.root.position.x, baldyRig.root.position.y + 1.3, 0);
              auraBeamMat.color.set('#ef4444');
              auraBeamMat.opacity = 0.42;

              ballPosX = THREE.MathUtils.lerp(
                baldyRig.root.position.x + dir * 0.35,
                targetRim.x,
                Math.min(1, edp * 1.15)
              );
              ballPosZ = 0;
              ballPosY = baldyRig.tPos.y + 1.85;
              ballMat.emissive.set('#ef4444');
              ballMat.emissiveIntensity = 1.9;
              fxLight.position.set(ballPosX, ballPosY, 0);
              fxLight.color.set('#ef4444');
              fxLight.intensity = 7.0;
            } else {
              // Phase 4: Rim-shattering dunk impact & explosion!
              const lt = easeOutCubic((moveP - 0.86) / 0.14);
              baldyRig.auraMat.color.set('#ef4444');
              baldyRig.tPos.set(landX, Math.max(0, 1.4 * (1 - lt * 1.4)), 0);
              baldyRig.tYaw = isP1Actor ? 0 : Math.PI;
              baldyRig.tRArmZ = dir * 2.2;
              baldyRig.tLArmZ = dir * 2.2;
              defRig.tPos.set(takeoffX + dir * 1.2, 0, 2.3);

              ballPosX = targetRim.x;
              ballPosZ = 0;
              ballPosY = Math.max(BALL_R, RIM_Y - lt * 2.8);
              targetHoop.netGroup.scale.set(1.36, 0.8, 1.36);

              if (burstFiredId !== ev.id) {
                burstFiredId = ev.id;
                crowdExciteTimer = 2.2;
                rimFlashTimer = 0.9;
                rimFlashMat.color.set('#ef4444');
                rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                shakeAmt = 0.56;
                if (isP1Actor) rimDipRight = 0.36;
                else rimDipLeft = 0.36;

                spawnBurst(targetRim, '#ef4444', 44, 7.6);
                spawnBurst(targetRim, '#a3e635', 24, 5.8);
                spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#ef4444', 6.8);
                spawnShockwave(_v1.set(targetRim.x, 0.08, 0), '#a3e635', 4.6);
              }
            }
          } else if (ev.move === 'ALIEN_CARO_KANN_DESTROYER' && ev.success) {
            // TALL ALIEN: DESTROYER OF CARO-KANN — Yells "MY GAMBIT! MY LEGACY!" and obliterates the basketball!
            showTrail = true;
            trailColor = '#10b981';
            stadium.perimeterMat.color.set('#10b981');
            stadium.perimeterMat.opacity = 0.9;

            const blastX = startX + dir * 1.45;
            const blastY = 2.45;
            const blastZ = 0.25 * dir;

            // Gambit Chessboard Seal glows beneath Tall Alien
            chessSealMesh.visible = moveP < 0.82;
            chessSealMesh.position.set(startX, 0.036, 0.35 * dir);
            chessSealMesh.rotation.z = tSec * 0.65;
            chessSealMesh.scale.setScalar(0.7 + Math.min(1, moveP * 3) * 0.45);
            chessSealMat.opacity = moveP < 0.68 ? 0.85 : Math.max(0, 0.85 * (1 - (moveP - 0.68) / 0.14));

            // Floating comic shout plaque above Tall Alien!
            if (moveP < 0.72) {
              shoutSprite.visible = true;
              const pop = moveP < 0.12 ? easeOutCubic(moveP / 0.12) : 1 + Math.sin(tSec * 14) * 0.04;
              shoutSprite.position.set(
                actorRig.root.position.x,
                actorRig.root.position.y + 3.45,
                actorRig.root.position.z
              );
              shoutSprite.scale.set(4.6 * pop, 1.32 * pop, 1);
            }

            if (moveP < 0.36) {
              // Phase 1: Tall Alien levitates, raises arms, yells "MY GAMBIT!! MY LEGACY!!" while ball charges with destructive energy
              const yp = easeOutCubic(moveP / 0.36);
              actorRig.tPos.set(startX, yp * 0.65, 0.35 * dir);
              actorRig.tTorsoZ = -dir * 0.12;
              actorRig.tLArmZ = -dir * 2.25;
              actorRig.tRArmZ = dir * 2.25;

              auraBeam.visible = true;
              auraBeam.position.set(startX, 1.75 + yp * 0.65, 0.35 * dir);
              auraBeamMat.color.set('#10b981');
              auraBeamMat.opacity = 0.44;

              ballPosX = blastX;
              ballPosZ = blastZ;
              ballPosY = THREE.MathUtils.lerp(1.4, blastY, yp);
              ballScale = 1.0 + yp * 0.42 + Math.sin(tSec * 36) * 0.08;
              ballMat.emissive.set('#ef4444');
              ballMat.emissiveIntensity = 0.8 + yp * 1.4;

              sniperRingOuter.visible = true;
              sniperRingOuter.position.set(blastX, blastY, blastZ);
              sniperRingOuter.rotation.set(tSec * 5, tSec * 4, 0);
              sniperRingOuter.scale.setScalar(1.6 - yp * 0.65);
              sniperRingMat.color.set('#fbbf24');

              fxLight.position.set(blastX, blastY, blastZ);
              fxLight.color.set('#10b981');
              fxLight.intensity = 5.5;
            } else if (moveP < 0.64) {
              // Phase 2: OBLITERATE THE BALL!! Cosmic blast shatters basketball into 14 flying chunks!
              const sp = (moveP - 0.36) / 0.28;
              actorRig.tPos.set(startX, 0.65 * (1 - sp * 0.6), 0.35 * dir);
              actorRig.tTorsoZ = dir * 0.28;
              actorRig.tRArmZ = dir * 1.55;
              actorRig.tLArmZ = dir * 1.55;

              // Opponent blown back covering face!
              defRig.tPos.set(startX + dir * (2.6 + sp * 1.1), 0, -0.8 * dir);
              defRig.tTorsoZ = dir * 0.45;
              defRig.tPitch = -dir * 0.45;
              defRig.tLArmZ = 1.9;
              defRig.tRArmZ = -1.9;

              if (sp < 0.22) {
                const beamOrigin = _v1.set(startX + dir * 0.35, 2.25, 0.35 * dir);
                const beamDest = _v2.set(blastX, blastY, blastZ);
                const diff = beamDest.clone().sub(beamOrigin);
                const dist = Math.max(0.1, diff.length());
                laserBeam.visible = true;
                laserBeam.position.copy(beamOrigin).addScaledVector(diff, 0.5);
                laserBeam.scale.set(2.2, dist, 2.2);
                laserBeam.quaternion.setFromUnitVectors(_vUp, diff.normalize());
                laserMat.color.set('#fbbf24');
                laserMat.opacity = 0.95;

                ballPosX = blastX;
                ballPosY = blastY;
                ballPosZ = blastZ;
                ballScale = 1.48;
                ballMat.emissive.set('#fbbf24');
                ballMat.emissiveIntensity = 2.4;
              } else {
                // BALL DESTROYED! Hide main ball and scatter all 14 jagged basketball chunks!
                const elapsedS = ((moveP - 0.42) / 0.46) * 0.95;
                ballMesh.visible = false;
                ballPosX = blastX;
                ballPosY = blastY;
                ballPosZ = blastZ;

                destroyedBallShards.forEach((s) => {
                  s.mesh.visible = true;
                  const sy = Math.max(0.08, blastY + s.vy * elapsedS - 4.9 * elapsedS * elapsedS);
                  s.mesh.position.set(
                    blastX + s.vx * elapsedS,
                    sy,
                    blastZ + s.vz * elapsedS
                  );
                  s.mesh.rotation.set(s.rx * elapsedS, s.ry * elapsedS, elapsedS * 6);
                });

                if (caroKannShatterBurstId !== ev.id) {
                  caroKannShatterBurstId = ev.id;
                  shakeAmt = 0.56;
                  spawnBurst(_v1.set(blastX, blastY, blastZ), '#fb923c', 36, 7.6);
                  spawnBurst(_v1.set(blastX, blastY, blastZ), '#10b981', 28, 6.8);
                  spawnBurst(_v1.set(blastX, blastY, blastZ), '#fbbf24', 22, 6.0);
                  spawnShockwave(_v2.set(blastX, 0.05, blastZ), '#10b981', 6.8);
                  spawnShockwave(_v2.set(blastX, blastY, blastZ), '#fbbf24', 4.6, blastY);
                  fxLight.position.set(blastX, blastY, blastZ);
                  fxLight.color.set('#fbbf24');
                  fxLight.intensity = 9.0;
                }
              }
            } else if (moveP < 0.88) {
              // Phase 3: Shards rain onto court while white-hot destroyed ball core rockets into the hoop!
              const elapsedS = ((moveP - 0.42) / 0.46) * 0.95;
              destroyedBallShards.forEach((s) => {
                s.mesh.visible = true;
                const sy = Math.max(0.08, blastY + s.vy * elapsedS - 4.9 * elapsedS * elapsedS);
                s.mesh.position.set(
                  blastX + s.vx * elapsedS,
                  sy,
                  blastZ + s.vz * elapsedS
                );
                s.mesh.rotation.set(s.rx * elapsedS, s.ry * elapsedS, elapsedS * 6);
              });

              actorRig.tPos.set(startX, 0, 0.35 * dir);
              actorRig.tRArmZ = dir * 2.4;
              defRig.tPos.set(startX + dir * 3.7, 0, -0.8 * dir);
              defRig.tPitch = -dir * 0.3;

              const ft = easeInOutCubic((moveP - 0.64) / 0.24);
              ballMesh.visible = true;
              ballScale = 0.68;
              ballPosX = THREE.MathUtils.lerp(blastX, targetRim.x, ft);
              ballPosZ = THREE.MathUtils.lerp(blastZ, 0, ft);
              ballPosY = THREE.MathUtils.lerp(blastY, RIM_Y + 0.2, ft) + Math.sin(ft * Math.PI) * 2.6;
              ballMat.emissive.set('#10b981');
              ballMat.emissiveIntensity = 2.2;
              fxLight.position.set(ballPosX, ballPosY, ballPosZ);
              fxLight.color.set('#10b981');
              fxLight.intensity = 6.5;
            } else {
              // Phase 4: Core explodes through net!
              const nt = (moveP - 0.88) / 0.12;
              actorRig.tPos.set(startX, 0, 0.35 * dir);
              ballMesh.visible = true;
              ballScale = 0.68;
              ballPosX = targetRim.x;
              ballPosZ = 0;
              ballPosY = Math.max(BALL_R, RIM_Y - nt * 2.8);
              targetHoop.netGroup.scale.set(1.38, 0.78, 1.38);

              if (burstFiredId !== ev.id) {
                burstFiredId = ev.id;
                crowdExciteTimer = 2.3;
                rimFlashTimer = 0.95;
                rimFlashMat.color.set('#10b981');
                rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                shakeAmt = 0.45;
                if (isP1Actor) rimDipRight = 0.34;
                else rimDipLeft = 0.34;

                spawnBurst(targetRim, '#10b981', 38, 7.2);
                spawnBurst(targetRim, '#fbbf24', 28, 6.0);
                spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#10b981', 6.4);
                spawnShockwave(_v1.set(targetRim.x, 0.08, 0), '#fbbf24', 4.2);
              }
            }
          } else if (ev.move === 'CHAINSAW_TIME_OUT' && ev.success) {
            // CHAINSAW DASHER: TIME OUT — Screen turns RED, enters rage mode -> Half-Court Rocket OR Throw Opponent at Baldy!
            showTrail = true;
            trailColor = '#ef4444';
            actorRig.auraMat.color.set('#ef4444');
            stadium.perimeterMat.color.set('#ef4444');
            stadium.perimeterMat.opacity = 0.94;

            if (ev.timeOutVariant === 'HALF_COURT_SHOT') {
              // Variant A: Mad Half-Court Crimson Bomb!
              if (moveP < 0.34) {
                const rt = moveP / 0.34;
                actorRig.tPos.set(0, Math.abs(Math.sin(rt * Math.PI * 3)) * 0.18, 0.2 * dir);
                actorRig.tTorsoZ = Math.sin(tSec * 28) * 0.22;
                actorRig.tRArmZ = dir * (1.8 + Math.sin(tSec * 24) * 0.35);
                actorRig.tLArmZ = -dir * 1.4;
                auraBeam.visible = true;
                auraBeam.position.set(0, 1.75, 0.2 * dir);
                auraBeamMat.color.set('#ef4444');
                auraBeamMat.opacity = 0.55;
                fxLight.position.set(0, 2.2, 0.2 * dir);
                fxLight.color.set('#ef4444');
                fxLight.intensity = 7.0;
                ballPosX = dir * 0.45;
                ballPosZ = 0.2 * dir;
                ballPosY = 1.25;
                if (chainsawSparkBurstId !== ev.id && moveP > 0.06) {
                  chainsawSparkBurstId = ev.id;
                  shakeAmt = 0.28;
                  spawnBurst(_v1.set(0, 1.1, 0.2 * dir), '#ef4444', 32, 6.2);
                  spawnBurst(_v1.set(0, 1.1, 0.2 * dir), '#facc15', 16, 4.8);
                  spawnShockwave(_v2.set(0, 0.05, 0.2 * dir), '#ef4444', 5.2);
                }
              } else if (moveP < 0.86) {
                const st = easeInOutCubic((moveP - 0.34) / 0.52);
                const jumpY = Math.sin(Math.min(1, st * 1.45) * Math.PI) * 1.65;
                actorRig.tPos.set(0, jumpY, 0.2 * dir);
                actorRig.tRArmZ = dir * 2.55;
                actorRig.tLArmZ = dir * 2.15;
                auraBeam.visible = true;
                auraBeam.position.set(0, jumpY + 1.5, 0.2 * dir);
                auraBeamMat.color.set('#ef4444');
                auraBeamMat.opacity = 0.45 * (1 - st * 0.5);

                ballPosX = THREE.MathUtils.lerp(dir * 0.35, targetRim.x, st);
                ballPosZ = THREE.MathUtils.lerp(0.2 * dir, 0, st);
                ballPosY =
                  THREE.MathUtils.lerp(2.45, RIM_Y + 0.25, st) + Math.sin(st * Math.PI) * 5.2;
                ballMat.emissive.set('#ef4444');
                ballMat.emissiveIntensity = 2.2;
                fxLight.position.set(ballPosX, ballPosY, ballPosZ);
                fxLight.color.set('#ef4444');
                fxLight.intensity = 7.5;
              } else {
                const nt = (moveP - 0.86) / 0.14;
                actorRig.tPos.set(0, 0, 0.2 * dir);
                actorRig.tRArmZ = dir * 2.3;
                ballPosX = targetRim.x;
                ballPosZ = 0;
                ballPosY = Math.max(BALL_R, RIM_Y - nt * 2.8);
                targetHoop.netGroup.scale.set(1.36, 0.8, 1.36);
                if (burstFiredId !== ev.id) {
                  burstFiredId = ev.id;
                  crowdExciteTimer = 2.2;
                  rimFlashTimer = 0.9;
                  rimFlashMat.color.set('#ef4444');
                  rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                  if (isP1Actor) rimDipRight = 0.32;
                  else rimDipLeft = 0.32;
                  shakeAmt = 0.45;
                  spawnBurst(targetRim, '#ef4444', 46, 7.2);
                  spawnBurst(targetRim, '#facc15', 24, 5.6);
                  spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#ef4444', 6.4);
                  spawnShockwave(_v1.set(targetRim.x, 0.08, 0), '#facc15', 4.2);
                }
              }
            } else {
              // Variant B: Furious Dribble -> Grab & Throw Opponent Straight at Baldy!
              const grabX = startX + dir * 2.1;
              const grabZ = -0.5 * dir;
              const baldyX = 3.2;
              const baldyZ = -7.1;

              if (moveP < 0.32) {
                const dt1 = easeInOutCubic(moveP / 0.32);
                actorRig.tPos.set(
                  THREE.MathUtils.lerp(startX, grabX - dir * 0.45, dt1),
                  0,
                  THREE.MathUtils.lerp(0.35 * dir, grabZ, dt1)
                );
                actorRig.tTorsoZ = -dir * 0.32;
                actorRig.tLLegZ = Math.sin(dt1 * Math.PI * 6) * 0.65;
                actorRig.tRLegZ = -Math.sin(dt1 * Math.PI * 6) * 0.65;
                actorRig.tRArmZ = dir * (1.2 + Math.sin(dt1 * Math.PI * 6) * 0.35);

                defRig.tPos.set(grabX, 0, grabZ);

                auraBeam.visible = true;
                auraBeam.position.set(actorRig.root.position.x, 1.7, actorRig.root.position.z);
                auraBeamMat.color.set('#ef4444');
                auraBeamMat.opacity = 0.42;

                ballPosX = actorRig.root.position.x + dir * 0.38;
                ballPosZ = actorRig.root.position.z + 0.25;
                ballPosY = BALL_R + Math.abs(Math.sin(dt1 * Math.PI * 6)) * 0.78;
              } else if (moveP < 0.68) {
                const tt = (moveP - 0.32) / 0.36;
                const ett = easeOutCubic(tt);
                actorRig.tPos.set(grabX - dir * 0.45, 0, grabZ);
                actorRig.tYaw = Math.atan2(-(baldyZ - grabZ), baldyX - grabX);
                actorRig.tTorsoZ = -0.25;
                actorRig.tRArmZ = 2.45;
                actorRig.tLArmZ = -2.45;

                // Hurl defender in a massive spinning arc straight into Baldy!
                defRig.tPos.set(
                  THREE.MathUtils.lerp(grabX, baldyX, ett),
                  Math.sin(tt * Math.PI) * 3.1 + 0.4,
                  THREE.MathUtils.lerp(grabZ, baldyZ, ett)
                );
                defRig.tYaw = tt * Math.PI * 4;
                defRig.tPitch = -tt * Math.PI * 3;
                defRig.tLArmZ = 2.0;
                defRig.tRArmZ = -2.0;

                ballPosX = actorRig.root.position.x + dir * 0.4;
                ballPosZ = grabZ + 0.3;
                ballPosY = 1.2;

                if (chainsawSparkBurstId !== ev.id) {
                  chainsawSparkBurstId = ev.id;
                  shakeAmt = 0.26;
                  spawnBurst(_v1.set(grabX, 1.2, grabZ), '#ef4444', 24, 5.5);
                }
              } else {
                const ct = easeOutCubic((moveP - 0.68) / 0.32);
                if (timeOutCrashBurstId !== ev.id) {
                  timeOutCrashBurstId = ev.id;
                  shakeAmt = 0.52;
                  spawnBurst(_v1.set(baldyX, 1.2, baldyZ), '#ef4444', 40, 7.2);
                  spawnBurst(_v1.set(baldyX, 1.2, baldyZ), '#facc15', 22, 5.4);
                  spawnShockwave(_v2.set(baldyX, 0.05, baldyZ), '#ef4444', 6.2);
                }

                // Defender crashes flat onto the sideline
                defRig.tPos.set(baldyX + 1.2, 0.28, baldyZ - 0.5);
                defRig.tPitch = -1.48;
                defRig.tYaw = Math.PI * 0.3;

                if (ev.baldyBattleMad) {
                  // 50% MAD BALDY (or Clone Ambush if Time Out was overused)!
                  const cloneCount = Math.min(3, ev.baldyCloneCount ?? 0);
                  baldyRig.auraMat.color.set('#ef4444');
                  baldyRig.tPos.set(
                    THREE.MathUtils.lerp(baldyX, 1.3, ct),
                    Math.sin(ct * Math.PI) * 1.45,
                    THREE.MathUtils.lerp(baldyZ, 0.2, ct)
                  );
                  baldyRig.tYaw = Math.PI;
                  baldyRig.tTorsoZ = 0.25;
                  baldyRig.tRArmZ = -2.3;
                  baldyRig.tLArmZ = 2.3;

                  if (cloneCount > 0) {
                    const zOffsets = [-1.2, 1.2, 0];
                    const xOffsets = [1.55, 1.55, 2.35];
                    for (let ci = 0; ci < cloneCount; ci++) {
                      const bc = baldyClones[ci];
                      bc.root.visible = true;
                      bc.auraMat.color.set('#ef4444');
                      bc.tPos.set(
                        THREE.MathUtils.lerp(baldyX, xOffsets[ci], ct),
                        Math.sin(ct * Math.PI) * 1.75,
                        THREE.MathUtils.lerp(baldyZ, 0.2 + zOffsets[ci], ct)
                      );
                      bc.tYaw = Math.PI;
                      bc.tTorsoZ = 0.25;
                      bc.tRArmZ = -2.2;
                      bc.tLArmZ = 2.2;
                    }
                    if (baldySummonBurstId !== ev.id && ct > 0.15) {
                      baldySummonBurstId = ev.id;
                      for (let ci = 0; ci < cloneCount; ci++) {
                        spawnBurst(_v1.set(xOffsets[ci], 1.1, 0.2 + zOffsets[ci]), '#ef4444', 20, 5.2);
                        spawnShockwave(_v2.set(xOffsets[ci], 0.05, 0.2 + zOffsets[ci]), '#facc15', 3.4);
                      }
                    }
                  }

                  actorRig.tPos.set(THREE.MathUtils.lerp(grabX - dir * 0.45, -1.3, ct), 0, 0.2);
                  actorRig.tYaw = 0;
                  actorRig.tTorsoZ = -0.22;

                  auraBeam.visible = true;
                  auraBeam.position.set(baldyRig.root.position.x, baldyRig.root.position.y + 1.5, baldyRig.root.position.z);
                  auraBeamMat.color.set('#ef4444');
                  auraBeamMat.opacity = 0.55;

                  ballPosX = isP1Actor ? -5.0 : 5.0;
                  ballPosZ = 4.5;
                  ballPosY = BALL_R;
                } else {
                  // 50% Baldy gets bowled flat & Chainsaw Dasher sinks a rage shot!
                  baldyRig.tPos.set(baldyX - 0.4, 0.28, baldyZ - 1.2);
                  baldyRig.tPitch = -1.45;
                  baldyRig.tYaw = Math.PI * 0.7;

                  actorRig.tPos.set(grabX - dir * 0.45, Math.sin(ct * Math.PI) * 0.9, 0);
                  actorRig.tYaw = isP1Actor ? 0 : Math.PI;
                  actorRig.tRArmZ = dir * 2.45;

                  const shotP = Math.min(1, ct / 0.72);
                  if (ct < 0.72) {
                    ballPosX = THREE.MathUtils.lerp(grabX, targetRim.x, shotP);
                    ballPosZ = THREE.MathUtils.lerp(grabZ, 0, shotP);
                    ballPosY =
                      THREE.MathUtils.lerp(1.9, RIM_Y + 0.25, shotP) +
                      Math.sin(shotP * Math.PI) * 3.1;
                    ballMat.emissive.set('#ef4444');
                    ballMat.emissiveIntensity = 2.0;
                  } else {
                    const nt = (ct - 0.72) / 0.28;
                    ballPosX = targetRim.x;
                    ballPosZ = 0;
                    ballPosY = Math.max(BALL_R, RIM_Y - nt * 2.8);
                    targetHoop.netGroup.scale.set(1.32, 0.82, 1.32);
                    if (burstFiredId !== ev.id) {
                      burstFiredId = ev.id;
                      crowdExciteTimer = 2.0;
                      rimFlashTimer = 0.85;
                      rimFlashMat.color.set('#ef4444');
                      rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                      if (isP1Actor) rimDipRight = 0.25;
                      else rimDipLeft = 0.25;
                      spawnBurst(targetRim, '#ef4444', 36, 6.4);
                      spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#ef4444', 5.4);
                    }
                  }
                }
              }
            }
          } else if (ev.move === 'RECOVER') {
            const healE = easeInOutCubic(moveP);
            actorRig.tPos.set(startX, Math.sin(moveP * Math.PI) * 0.25, 0.35 * dir);
            actorRig.tTorsoZ = Math.sin(moveP * Math.PI * 3) * 0.14;
            actorRig.tLArmZ = -dir * (1.2 + Math.sin(moveP * Math.PI * 2) * 0.5);
            actorRig.tRArmZ = dir * (1.2 + Math.sin(moveP * Math.PI * 2) * 0.5);
            auraBeam.visible = true;
            auraBeam.position.set(actorRig.root.position.x, 1.7, actorRig.root.position.z);
            auraBeamMat.color.set('#10b981');
            auraBeamMat.opacity = Math.sin(moveP * Math.PI) * 0.35;
            ballPosX = actorRig.root.position.x + dir * 0.45;
            ballPosZ = actorRig.root.position.z + 0.3;
            ballPosY = BALL_R + Math.abs(Math.sin(moveP * Math.PI * 3)) * 0.55;
            if (healE > 0.4 && burstFiredId !== ev.id) {
              burstFiredId = ev.id;
              spawnBurst(_v1.set(startX, 1.2, 0.35 * dir), '#34d399', 20, 4.0);
              spawnShockwave(_v1.set(startX, 0.05, 0.35 * dir), '#10b981', 3.4);
            }
          } else if (!ev.success) {
            const arcT = easeOutCubic(Math.min(1, moveP / 0.8));
            const sx = startX;
            const sz = 0.35 * dir;
            const ex = targetRim.x - dir * 0.5;
            const ez = 0.9;
            ballPosX = THREE.MathUtils.lerp(sx, ex, arcT);
            ballPosZ = THREE.MathUtils.lerp(sz, ez, arcT);
            ballPosY =
              THREE.MathUtils.lerp(1.5, RIM_Y + 0.25, arcT) + Math.sin(arcT * Math.PI) * 2.1;
            showTrail = true;
            trailColor = '#94a3b8';
            if (moveP > 0.72) {
              ballPosY = Math.max(BALL_R, RIM_Y - (moveP - 0.72) * 8.5);
              ballPosX += dir * (moveP - 0.72) * 2.2;
            }
            if (moveP < 0.35) {
              actorRig.tPos.y = Math.sin((moveP / 0.35) * Math.PI) * 0.75;
              actorRig.tRArmZ = dir * 2.2;
            }
          } else if (ev.move === 'DRIBBLE') {
            const e = easeInOutCubic(moveP);
            actorRig.tPos.x = THREE.MathUtils.lerp(startX, startX + dir * 3.1, e);
            actorRig.tPos.z = Math.sin(moveP * Math.PI * 3) * 1.15;
            actorRig.tTorsoZ = -dir * 0.18;
            actorRig.tLLegZ = Math.sin(moveP * Math.PI * 7) * 0.55;
            actorRig.tRLegZ = -Math.sin(moveP * Math.PI * 7) * 0.55;
            actorRig.tLKneeZ = -0.25;
            actorRig.tRKneeZ = -0.25;
            actorRig.tRArmZ = dir * (0.6 + Math.sin(moveP * Math.PI * 7) * 0.35);
            actorRig.tRElbowZ = 0.55;
            ballPosX = actorRig.root.position.x + dir * 0.45;
            ballPosZ = actorRig.root.position.z + 0.32;
            ballPosY = BALL_R + Math.abs(Math.sin(moveP * Math.PI * 6)) * 0.85;
            if (moveP > 0.45 && burstFiredId !== ev.id) {
              burstFiredId = ev.id;
              spawnShockwave(actorRig.root.position, p1Def.accentColor, 2.5);
            }
          } else if (ev.move === 'PASS') {
            const passT = easeOutCubic(Math.min(1, moveP / 0.72));
            ballPosX = THREE.MathUtils.lerp(startX, mateRig.root.position.x, passT);
            ballPosZ = THREE.MathUtils.lerp(0.35 * dir, mateRig.root.position.z, passT);
            ballPosY = 1.35 + Math.sin(passT * Math.PI) * 0.65;
            showTrail = true;
            trailColor = '#60a5fa';
            actorRig.tRArmZ = dir * 1.45;
            actorRig.tLArmZ = dir * 1.45;
            if (moveP > 0.7) {
              mateRig.tRArmZ = 1.05;
              mateRig.tLArmZ = 1.05;
            }
          } else if (ev.move === 'STEAL') {
            const rushT = easeOutCubic(Math.min(1, moveP / 0.5));
            const defX = startX + dir * 2.2;
            const defZ = -0.5 * dir;
            actorRig.tPos.x = THREE.MathUtils.lerp(defX - dir * 2.8, defX - dir * 0.3, rushT);
            actorRig.tPos.z = THREE.MathUtils.lerp(defZ + 1.2, defZ, rushT);
            actorRig.tTorsoZ = -dir * 0.25;
            actorRig.tRArmZ = dir * 1.9;
            ballPosX = moveP < 0.45 ? defX : actorRig.root.position.x + dir * 0.45;
            ballPosZ = moveP < 0.45 ? defZ : actorRig.root.position.z;
            ballPosY = 1.15 + Math.sin(moveP * Math.PI) * 0.7;
            showTrail = true;
            trailColor = '#38bdf8';
            if (moveP > 0.45 && burstFiredId !== ev.id) {
              burstFiredId = ev.id;
              spawnBurst(_v1.set(ballPosX, ballPosY, ballPosZ), '#38bdf8', 18, 5.0);
              spawnShockwave(actorRig.root.position, '#38bdf8', 2.8);
            }
          } else if (ev.move === 'BLOCK') {
            const oppShooterX = -dir * 7.6;
            const blockMeetX = -dir * 9.8;
            defRig.tPos.set(oppShooterX, 0, 0);
            const isBull = ev.maestroClass === 'CHARGING_BULL';
            const isTallAlien = ev.maestroClass === 'TALL_ALIEN';
            const jumpMax = isTallAlien ? 3.15 : isBull ? 2.65 : 1.85;

            if (moveP < 0.45) {
              const t = easeOutCubic(moveP / 0.45);
              actorRig.tPos.set(
                THREE.MathUtils.lerp(-dir * 5.2, blockMeetX, t),
                Math.sin(t * Math.PI * 0.5) * jumpMax,
                0
              );
              actorRig.tRArmZ = dir * 2.95;
              actorRig.tLArmZ = dir * 2.65;
              actorRig.tRElbowZ = 0.06;
              actorRig.tTorsoZ = -dir * 0.16;
              defRig.tPos.y = Math.sin(t * Math.PI) * 0.95;
              defRig.tRArmZ = -dir * 2.1;

              ballPosX = THREE.MathUtils.lerp(oppShooterX, blockMeetX, t);
              ballPosZ = 0;
              ballPosY = THREE.MathUtils.lerp(1.7, jumpMax + 1.9, t);
              showTrail = true;
              trailColor = isTallAlien ? '#a3e635' : isBull ? '#f59e0b' : '#38bdf8';
            } else {
              const t = easeOutCubic((moveP - 0.45) / 0.55);
              actorRig.tPos.set(blockMeetX, Math.max(0, (1 - t) * jumpMax), 0);
              actorRig.tRArmZ = dir * (2.85 - t * 1.6);

              ballPosX = THREE.MathUtils.lerp(blockMeetX, -dir * 1.2, t);
              ballPosZ = t * 2.4;
              ballPosY = Math.max(
                BALL_R,
                (jumpMax + 1.9) * (1 - t * 0.85) + Math.sin(t * Math.PI) * 1.4
              );
              showTrail = true;
              trailColor = isTallAlien ? '#a3e635' : isBull ? '#f59e0b' : '#38bdf8';

              if (burstFiredId !== ev.id) {
                burstFiredId = ev.id;
                shakeAmt = isTallAlien || isBull ? 0.34 : 0.18;
                const impactPt = _v1.set(blockMeetX, jumpMax + 1.85, 0);
                const blkColor = isTallAlien ? '#a3e635' : isBull ? '#f59e0b' : '#38bdf8';
                spawnBurst(impactPt, blkColor, 28, 6.2);
                spawnShockwave(_v2.set(blockMeetX, 0.04, 0), blkColor, 4.4);
                fxLight.position.copy(impactPt);
                fxLight.color.set(blkColor);
                fxLight.intensity = 6.5;
              }
            }
          } else if (ev.move === 'DUNK' || ev.move === 'BULL_METEOR_DUNK') {
            const isMeteor = ev.move === 'BULL_METEOR_DUNK';
            const takeoffX = targetRim.x - dir * 4.0;
            const landX = targetRim.x - dir * 0.9;
            const peakJump = isMeteor ? 2.75 : 1.88;
            const impactX = targetRim.x - dir * 2.1;
            const impactZ = 0;

            showTrail = true;
            trailColor = isMeteor ? '#f59e0b' : '#fb923c';

            if (moveP < 0.25) {
              const t = easeInOutCubic(moveP / 0.25);
              actorRig.tPos.x = THREE.MathUtils.lerp(startX, takeoffX, t);
              actorRig.tTorsoZ = -dir * 0.26;
              actorRig.tLLegZ = Math.sin(t * Math.PI * 3) * 0.55;
              actorRig.tRLegZ = -Math.sin(t * Math.PI * 3) * 0.55;
              ballPosX = actorRig.root.position.x + dir * 0.4;
              ballPosZ = actorRig.root.position.z;
              ballPosY = 1.15;

              if (isMeteor) {
                defRig.tPos.set(impactX + dir * 0.4, 0, -0.5 * dir);
                meteorProp.visible = true;
                meteorProp.position.set(impactX, THREE.MathUtils.lerp(16, 11.5, t), impactZ);
                meteorProp.rotation.y += dt * 6;
                meteorProp.rotation.x += dt * 4;
              }
            } else if (moveP < 0.65) {
              const t = (moveP - 0.25) / 0.4;
              const et = easeOutCubic(t);
              actorRig.tPos.x = THREE.MathUtils.lerp(takeoffX, landX, et);
              actorRig.tPos.y = Math.sin(t * Math.PI * 0.72) * peakJump;
              actorRig.tRArmZ = dir * (2.8 - t * 0.7);
              actorRig.tLArmZ = dir * (2.6 - t * 0.6);
              actorRig.tRElbowZ = 0.08;
              actorRig.tLElbowZ = 0.08;
              actorRig.tLKneeZ = -0.45;
              actorRig.tRKneeZ = -0.45;
              actorRig.tYaw = isMeteor
                ? (isP1Actor ? 0 : Math.PI) + et * Math.PI * 2
                : isP1Actor
                  ? 0
                  : Math.PI;
              actorRig.tTorsoZ = -dir * (isMeteor ? 0.35 : 0.18);

              ballPosX = THREE.MathUtils.lerp(
                actorRig.root.position.x + dir * 0.35,
                targetRim.x,
                Math.min(1, et * 1.15)
              );
              ballPosZ = 0;
              ballPosY = actorRig.tPos.y + 1.85;
              if (isMeteor) {
                defRig.tPos.set(impactX + dir * 0.4, 0, -0.5 * dir);
                meteorProp.visible = true;
                const fallY = THREE.MathUtils.lerp(11.5, 0.55, t * t);
                meteorProp.position.set(impactX, fallY, impactZ);
                meteorProp.rotation.y += dt * 10;
                meteorProp.rotation.x += dt * 7;

                auraBeam.visible = true;
                auraBeam.position.set(actorRig.root.position.x, actorRig.root.position.y + 1.4, 0);
                auraBeamMat.color.set('#ef4444');
                auraBeamMat.opacity = 0.32;
                ballMat.emissive.set('#f97316');
                ballMat.emissiveIntensity = 1.8;
                fxLight.position.set(impactX, fallY + 1.2, impactZ);
                fxLight.color.set('#f97316');
                fxLight.intensity = 7.5;
              }
            } else {
              const t = easeOutCubic((moveP - 0.65) / 0.35);
              actorRig.tPos.set(landX, Math.max(0, peakJump * 0.7 * (1 - t * 1.4)), 0);
              ballPosX = targetRim.x;
              ballPosZ = 0;
              ballPosY = Math.max(BALL_R, RIM_Y - t * 2.8);
              targetHoop.netGroup.scale.set(1.26, 0.84, 1.26);

              if (isMeteor) {
                // Scorching Crater Glow & Nearby Players Blasted Flat + Injured!
                craterDisc.visible = true;
                craterDisc.position.set(impactX, 0.035, impactZ);
                craterMat.opacity = (1 - t) * 0.78;
                craterDisc.scale.setScalar(0.8 + t * 1.35);

                // Defender standing near the paint gets blasted & injured!
                defRig.tPos.set(
                  impactX + dir * (0.4 + t * 2.3),
                  Math.sin(t * Math.PI) * 0.95 + 0.25,
                  -0.5 * dir - dir * t * 1.3
                );
                defRig.tPitch = -dir * 1.45 * Math.min(1, t * 2.2);
                defRig.tLArmZ = 1.6;
                defRig.tRArmZ = -1.6;

                // Teammate if close to the paint also feels the shockwave!
                const mateDist = Math.hypot(mateRig.root.position.x - impactX, mateRig.root.position.z - impactZ);
                if (mateDist < 6.0) {
                  mateRig.tPos.set(
                    mateRig.root.position.x,
                    Math.sin(t * Math.PI) * 0.55 + 0.24,
                    mateRig.root.position.z - t * 1.2
                  );
                  mateRig.tPitch = -1.35 * Math.min(1, t * 2.0);
                }
              }

              if (burstFiredId !== ev.id) {
                burstFiredId = ev.id;
                crowdExciteTimer = 1.9;
                shakeAmt = isMeteor ? 0.62 : 0.22;
                if (isP1Actor) rimDipRight = isMeteor ? 0.38 : 0.2;
                else rimDipLeft = isMeteor ? 0.38 : 0.2;

                spawnBurst(
                  isMeteor ? _v1.set(impactX, 0.7, impactZ) : targetRim,
                  isMeteor ? '#f97316' : '#fb923c',
                  isMeteor ? 52 : 22,
                  isMeteor ? 8.2 : 4.8
                );
                spawnShockwave(
                  _v1.set(isMeteor ? impactX : targetRim.x, 0.04, 0),
                  isMeteor ? '#ef4444' : '#fb923c',
                  isMeteor ? 7.8 : 3.4
                );
                if (isMeteor) {
                  spawnShockwave(_v1.set(impactX, 0.07, 0), '#fbbf24', 5.4);
                  spawnShockwave(_v1.set(impactX, 0.09, 0), '#f97316', 3.6);
                }
              }
            }
          } else {
            // Shot-based moves
            const isLayup = ev.move === 'LAYUP';
            const isSuper = ev.move === 'SUPER_SHOOT';
            const isPhantom = ev.move === 'SHADOW_PHANTOM';
            const isLaser = ev.move === 'SNIPE_LASER_THREE';

            showTrail = true;
            trailColor = isSuper
              ? '#fb923c'
              : isPhantom
                ? '#a5b4fc'
                : isLaser
                  ? '#38bdf8'
                  : isLayup
                    ? '#34d399'
                    : '#fbbf24';

            if (isLayup) {
              const driveEnd = targetRim.x - dir * 2.2;
              if (moveP < 0.35) {
                const t = easeInOutCubic(moveP / 0.35);
                actorRig.tPos.set(
                  THREE.MathUtils.lerp(startX, driveEnd, t),
                  Math.sin(t * Math.PI) * 1.1,
                  0.35 * dir
                );
                actorRig.tRArmZ = dir * 2.35;
                actorRig.tRElbowZ = 0.12;
                actorRig.tTorsoZ = -dir * 0.2;
                ballPosX = actorRig.root.position.x + dir * 0.35;
                ballPosZ = actorRig.root.position.z;
                ballPosY = actorRig.tPos.y + 1.65;
              } else {
                const t = (moveP - 0.35) / 0.65;
                actorRig.tPos.set(driveEnd, 0, 0.35 * dir);
                const flightT = easeOutCubic(Math.min(1, t / 0.72));
                ballPosX = THREE.MathUtils.lerp(driveEnd + dir * 0.35, targetRim.x, flightT);
                ballPosZ = THREE.MathUtils.lerp(0.35 * dir, 0, flightT);
                if (t < 0.72) {
                  const st = t / 0.72;
                  ballPosY =
                    THREE.MathUtils.lerp(1.9, RIM_Y + 0.15, st) + Math.sin(st * Math.PI) * 1.5;
                } else {
                  const dt2 = (t - 0.72) / 0.28;
                  ballPosY = Math.max(BALL_R, RIM_Y - dt2 * 2.75);
                  targetHoop.netGroup.scale.set(1.2, 0.87, 1.2);
                  if (burstFiredId !== ev.id) {
                    burstFiredId = ev.id;
                    crowdExciteTimer = 1.2;
                    if (isP1Actor) rimDipRight = 0.12;
                    else rimDipLeft = 0.12;
                    spawnBurst(targetRim, '#34d399', 18, 4.0);
                  }
                }
              }
            } else {
              if (isPhantom && moveP < 0.32) {
                const pt = easeOutCubic(moveP / 0.32);
                actorRig.tPos.x = startX - dir * pt * 1.65;
                actorRig.tYaw = (isP1Actor ? 0 : Math.PI) + pt * Math.PI * 2;
                actorRig.tTorsoZ = dir * 0.28;
              }

              if (isSuper && moveP < 0.42) {
                auraBeam.visible = true;
                auraBeam.position.set(actorRig.root.position.x, 1.7, actorRig.root.position.z);
                auraBeamMat.color.set('#fb923c');
                auraBeamMat.opacity = Math.sin((moveP / 0.42) * Math.PI) * 0.34;
              }

              if (isLaser && moveP < 0.84) {
                const handPos = _v1.set(
                  actorRig.root.position.x + dir * 0.45,
                  2.25,
                  actorRig.root.position.z
                );
                const diff = _v2.copy(targetRim).sub(handPos);
                const dist = diff.length();
                laserBeam.visible = true;
                laserBeam.position.copy(handPos).addScaledVector(diff, 0.5);
                laserBeam.scale.set(1, dist, 1);
                laserBeam.quaternion.setFromUnitVectors(_vUp, diff.normalize());
                laserMat.opacity = 0.88 * (1 - Math.max(0, (moveP - 0.6) / 0.25));

                sniperRingOuter.visible = true;
                sniperRingInner.visible = true;
                sniperRingMid.visible = true;
                sniperRingOuter.position.set(targetRim.x, targetRim.y + 0.05, 0);
                sniperRingInner.position.set(targetRim.x, targetRim.y + 0.05, 0);
                sniperRingMid.position.lerpVectors(handPos, targetRim, 0.52);
                sniperRingOuter.rotation.set(Math.PI / 2, 0, tSec * 4.8);
                sniperRingInner.rotation.set(Math.PI / 2, 0, -tSec * 6.8);
                sniperRingMid.lookAt(targetRim);
                sniperRingMid.rotateZ(tSec * 5.2);
              }

              if (moveP < 0.28) {
                const t = easeOutCubic(moveP / 0.28);
                actorRig.tPos.y = Math.sin(t * Math.PI * 0.72) * (isSuper ? 1.45 : 1.0);
                actorRig.tRArmZ = dir * (1.2 + t * 1.45);
                actorRig.tLArmZ = dir * (0.9 + t * 1.2);
                actorRig.tRElbowZ = 0.5 - t * 0.4;
                ballPosX = actorRig.root.position.x + dir * 0.35;
                ballPosZ = actorRig.root.position.z;
                ballPosY = actorRig.tPos.y + 1.95;
              } else if (moveP < 0.82) {
                const t = easeInOutCubic((moveP - 0.28) / 0.54);
                actorRig.tRArmZ = dir * 2.45;
                actorRig.tRElbowZ = 0.08;
                const sx = actorRig.root.position.x + dir * 0.35;
                const sz = actorRig.root.position.z;
                ballPosX = THREE.MathUtils.lerp(sx, targetRim.x, t);
                ballPosZ =
                  THREE.MathUtils.lerp(sz, 0, t) +
                  (isPhantom ? Math.sin(t * Math.PI * 2) * 0.9 : 0);
                const arcHeight = isSuper ? 4.5 : isPhantom ? 3.9 : isLaser ? 2.6 : 3.2;
                ballPosY =
                  THREE.MathUtils.lerp(2.25, RIM_Y + 0.2, t) + Math.sin(t * Math.PI) * arcHeight;

                if (isSuper || isPhantom || isLaser) {
                  const glowColor = isSuper
                    ? '#f97316'
                    : isPhantom
                      ? '#818cf8'
                      : '#38bdf8';
                  ballMat.emissive.set(glowColor);
                  ballMat.emissiveIntensity = 1.65;
                  fxLight.position.set(ballPosX, ballPosY, ballPosZ);
                  fxLight.color.set(glowColor);
                  fxLight.intensity = 5.0;
                }
              } else {
                const t = (moveP - 0.82) / 0.18;
                ballPosX = targetRim.x;
                ballPosZ = 0;
                ballPosY = Math.max(BALL_R, RIM_Y - t * 2.8);
                targetHoop.netGroup.scale.set(1.26, 0.85, 1.26);

                if (burstFiredId !== ev.id) {
                  burstFiredId = ev.id;
                  crowdExciteTimer = isSuper || isPhantom || isLaser ? 2.0 : 1.25;
                  rimFlashTimer = 0.75;
                  if (isP1Actor) rimDipRight = isSuper ? 0.2 : 0.12;
                  else rimDipLeft = isSuper ? 0.2 : 0.12;
                  if (isSuper || isLaser) shakeAmt = 0.26;

                  const burstColor = isSuper
                    ? '#fb923c'
                    : isPhantom
                      ? '#a5b4fc'
                      : isLaser
                        ? '#38bdf8'
                        : '#fbbf24';
                  stadium.perimeterMat.color.set(burstColor);
                  stadium.perimeterMat.opacity = 0.8;
                  rimFlashMat.color.set(burstColor);
                  rimFlashRing.position.set(targetRim.x, RIM_Y + 0.05, 0);
                  spawnBurst(
                    targetRim,
                    burstColor,
                    isSuper || isPhantom || isLaser ? 44 : 24,
                    6.2
                  );
                  spawnShockwave(_v1.set(targetRim.x, 0.05, 0), burstColor, isSuper || isPhantom || isLaser ? 5.4 : 3.2);
                }
              }
            }
          }

          // 4-BALDY 10-KICK JUGGLE + GENTLE PUT-DOWN PUNISHMENT!
          if (hasBaldyKick && p >= 0.34) {
            const kp = (p - 0.34) / 0.66;
            const victimRig = ev.baldyKickedActor === 'PLAYER_2' ? awayRig : homeRig;
            const cx = startX;
            const cz = 0.35 * dir;

            // Diamond ring of 4 Baldys around the victim
            const offsets: [number, number, number][] = [
              [-1.55, 0, 0],
              [0, -1.55, -Math.PI / 2],
              [1.55, 0, Math.PI],
              [0, 1.55, Math.PI / 2],
            ];

            baldyClones.forEach((bc) => {
              bc.root.visible = true;
            });

            if (kp < 0.12) {
              // Conjure 4 Baldys into position around the victim
              const st = easeOutCubic(kp / 0.12);
              baldySquad.forEach((b, idx) => {
                const [ox, oz, yaw] = offsets[idx];
                b.tPos.set(
                  THREE.MathUtils.lerp(idx === 0 ? 3.2 : cx, cx + ox, st),
                  Math.sin(st * Math.PI) * 0.9,
                  THREE.MathUtils.lerp(idx === 0 ? -7.1 : cz, cz + oz, st)
                );
                b.tYaw = yaw;
                b.tTorsoZ = 0;
                b.tRLegZ = 0;
                b.tLArmZ = 1.2;
                b.tRArmZ = 1.2;
              });
              if (baldySummonBurstId !== ev.id) {
                baldySummonBurstId = ev.id;
                offsets.forEach(([ox, oz]) => {
                  spawnBurst(_v1.set(cx + ox, 0.9, cz + oz), '#ef4444', 12, 3.8);
                  spawnShockwave(_v2.set(cx + ox, 0.05, cz + oz), '#f87171', 2.2);
                });
              }
              victimRig.tPos.set(cx, st * 0.9, cz);
            } else if (kp < 0.80) {
              // 10 KICKS LIKE A BALL between the 4 Baldys!
              const jp = (kp - 0.12) / 0.68;
              const kickFloat = jp * 10;
              const kIdx = Math.min(9, Math.floor(kickFloat));
              const kt = kickFloat - kIdx;

              const fromBaldy = offsets[kIdx % 4];
              const toBaldy = offsets[(kIdx + 1) % 4];

              baldySquad.forEach((b, idx) => {
                const [ox, oz, yaw] = offsets[idx];
                const isKicker = idx === kIdx % 4;
                b.tPos.set(cx + ox, 0, cz + oz);
                b.tYaw = yaw;
                b.tTorsoZ = isKicker && kt < 0.45 ? -0.24 : 0;
                b.tRLegZ = isKicker && kt < 0.45 ? 1.75 : 0.05;
                b.tRKneeZ = 0.05;
                b.tLArmZ = isKicker ? -0.9 : 0.4;
                b.tRArmZ = isKicker ? 0.9 : -0.4;
              });

              // Victim bounces in crisp arcs from Baldy to Baldy, spinning like a ball!
              victimRig.tPos.set(
                THREE.MathUtils.lerp(cx + fromBaldy[0] * 0.52, cx + toBaldy[0] * 0.52, kt),
                0.72 + Math.sin(kt * Math.PI) * 1.65,
                THREE.MathUtils.lerp(cz + fromBaldy[1] * 0.52, cz + toBaldy[1] * 0.52, kt)
              );
              victimRig.tPitch = kp * Math.PI * 10;
              victimRig.tYaw = kp * Math.PI * 7;
              victimRig.tLArmZ = 1.6;
              victimRig.tRArmZ = -1.6;

              if (lastBaldyKickStep !== kIdx) {
                lastBaldyKickStep = kIdx;
                shakeAmt = 0.24;
                const hitX = cx + fromBaldy[0] * 0.55;
                const hitZ = cz + fromBaldy[1] * 0.55;
                spawnBurst(_v1.set(hitX, 1.0, hitZ), '#ef4444', 12, 4.6);
                fxLight.position.set(hitX, 1.4, hitZ);
                fxLight.color.set('#ef4444');
                fxLight.intensity = 5.5;
              }
            } else {
              // GENTLE PUT-DOWN: 4 Baldys step in & gently place the dizzy player back upright!
              const gt = easeOutCubic((kp - 0.80) / 0.20);
              baldySquad.forEach((b, idx) => {
                const [ox, oz, yaw] = offsets[idx];
                b.tPos.set(cx + ox * (1 - gt * 0.25), 0, cz + oz * (1 - gt * 0.25));
                b.tYaw = yaw;
                b.tTorsoZ = 0.14 * (1 - gt * 0.5);
                b.tRLegZ = 0;
                b.tLArmZ = 1.25;
                b.tRArmZ = 1.25;
                b.tLElbowZ = 0.35;
                b.tRElbowZ = 0.35;
              });

              victimRig.tPos.set(cx, THREE.MathUtils.lerp(1.2, 0.0, gt), cz);
              victimRig.tPitch = THREE.MathUtils.lerp(Math.PI * 0.25, 0, gt);
              victimRig.tYaw = isP1Actor ? 0 : Math.PI;
              victimRig.tLArmZ = -0.2;
              victimRig.tRArmZ = 0.2;

              if (baldyGentleBurstId !== ev.id && gt > 0.65) {
                baldyGentleBurstId = ev.id;
                spawnShockwave(_v2.set(cx, 0.05, cz), '#4ade80', 2.8);
              }
            }

            // Camera focuses on the 4-Baldy juggle ring!
            _camPosTarget.set(cx - 1.2, 4.8, cz + 8.6);
            _camLookTarget.set(cx, 1.35, cz);
          } else if (hasBaldyBounce && p >= 0.34) {
            // FOODIE TOO FAT TO KICK! 4 Baldys charge in, BOING off Foodie's massive belly, and crash!
            const bp = (p - 0.34) / 0.66;
            const foodieRig = ev.baldyBouncedActor === 'PLAYER_2' ? awayRig : homeRig;
            const cx = startX;
            const cz = 0.35 * dir;

            if (ev.baldyBouncedActor === 'PLAYER_2') awayBellyBoost = 1.55;
            else homeBellyBoost = 1.55;
            setRigHeavyFoodie(foodieRig, true, 1.55);

            const offsets: [number, number, number][] = [
              [-1.45, 0, 0],
              [0, -1.45, -Math.PI / 2],
              [1.45, 0, Math.PI],
              [0, 1.45, Math.PI / 2],
            ];
            baldyClones.forEach((bc) => {
              bc.root.visible = true;
            });

            if (bp < 0.25) {
              // 4 Baldys surround Foodie and wind up kicks!
              const st = easeOutCubic(bp / 0.25);
              baldySquad.forEach((b, idx) => {
                const [ox, oz, yaw] = offsets[idx];
                b.tPos.set(
                  THREE.MathUtils.lerp(idx === 0 ? 3.2 : cx, cx + ox, st),
                  Math.sin(st * Math.PI) * 0.7,
                  THREE.MathUtils.lerp(idx === 0 ? -7.1 : cz, cz + oz, st)
                );
                b.tYaw = yaw;
                b.tRLegZ = st > 0.65 ? 1.55 : 0;
                b.tLArmZ = 0.9;
                b.tRArmZ = -0.9;
              });
              if (baldySummonBurstId !== ev.id) {
                baldySummonBurstId = ev.id;
                offsets.forEach(([ox, oz]) => {
                  spawnBurst(_v1.set(cx + ox, 0.9, cz + oz), '#ef4444', 10, 3.5);
                });
              }
              foodieRig.tPos.set(cx, 0, cz);
              foodieRig.tTorsoZ = 0;
            } else if (bp < 0.68) {
              // BOING!! All 4 Baldys hit Foodie's fat belly & get launched backward through the air!
              const rt = easeOutCubic((bp - 0.25) / 0.43);
              baldySquad.forEach((b, idx) => {
                const [ox, oz, yaw] = offsets[idx];
                const nx = ox / 1.45;
                const nz = oz / 1.45;
                b.tPos.set(
                  cx + ox + nx * rt * 2.8,
                  Math.sin(rt * Math.PI) * 2.1 + rt * 0.28,
                  cz + oz + nz * rt * 2.8
                );
                b.tYaw = yaw;
                b.tPitch = -rt * 1.48; // flying backward flat!
                b.tLArmZ = 2.1;
                b.tRArmZ = -2.1;
                b.tRLegZ = 0.85;
              });

              // Foodie barely jiggles smugly on the spot!
              foodieRig.tPos.set(cx, 0, cz);
              foodieRig.tTorsoZ = Math.sin(rt * Math.PI * 5) * 0.08;
              foodieRig.tLArmZ = -0.45;
              foodieRig.tRArmZ = 0.45;

              if (baldyBounceBurstId !== ev.id) {
                baldyBounceBurstId = ev.id;
                shakeAmt = 0.42;
                spawnBurst(_v1.set(cx, 1.15, cz), '#f472b6', 32, 6.2);
                spawnBurst(_v1.set(cx, 1.15, cz), '#fbbf24', 22, 5.2);
                spawnShockwave(_v2.set(cx, 0.05, cz), '#f472b6', 5.2);
                fxLight.position.set(cx, 1.6, cz);
                fxLight.color.set('#f472b6');
                fxLight.intensity = 6.5;
              }
            } else {
              // Baldys groaning flat on floor while Foodie bounces in victory!
              const gt = (bp - 0.68) / 0.32;
              baldySquad.forEach((b, idx) => {
                const [ox, oz, yaw] = offsets[idx];
                const nx = ox / 1.45;
                const nz = oz / 1.45;
                b.tPos.set(cx + ox + nx * 2.8, 0.28, cz + oz + nz * 2.8);
                b.tYaw = yaw;
                b.tPitch = -1.48;
              });
              foodieRig.tPos.set(cx, Math.abs(Math.sin(gt * Math.PI * 2)) * 0.32, cz);
              foodieRig.tPitch = 0;
              foodieRig.tLArmZ = 2.4;
              foodieRig.tRArmZ = -2.4;
            }

            _camPosTarget.set(cx - 1.2, 5.2, cz + 9.4);
            _camLookTarget.set(cx, 1.25, cz);
          } else if (ev.isReplay) {
            _camPosTarget.set(
              THREE.MathUtils.lerp(ballPosX * 0.45, targetRim.x - dir * 5.6, p),
              THREE.MathUtils.lerp(5.1, 4.0, p),
              THREE.MathUtils.lerp(11.2, 7.4, p)
            );
            _camLookTarget.set(
              THREE.MathUtils.lerp(ballPosX, targetRim.x, 0.55),
              THREE.MathUtils.lerp(1.8, RIM_Y - 0.3, 0.65),
              ballPosZ * 0.4
            );
          }
        }
      } else {
        burstFiredId = -1;
        injuryBurstFiredId = -1;
        ankleBurstFiredId = -1;
        baldySummonBurstId = -1;
        lastBaldyKickStep = -1;
        baldyGentleBurstId = -1;
        baldyBounceBurstId = -1;
        foodieBellyBurstId = -1;
        foodTowerEatStep = -1;
        fartLaunchBurstId = -1;
        samuraiSlashBurstId = -1;
        ufoBeamBurstId = -1;
        caroKannShatterBurstId = -1;
        chainsawSparkBurstId = -1;
        baldyMadBurstId = -1;
        timeOutCrashBurstId = -1;
      }

      // INTERACTIVE UFO PILOTING MODE (Player directly steers Alien Spaceship to steal & shoot!)
      const pilotActor = cur.ufoPilotActor ?? null;
      if (pilotActor && !cur.paused && !activeAnimRef.current) {
        const isP1 = pilotActor === 'PLAYER_1';
        const dir = isP1 ? 1 : -1;
        const pilotRig = isP1 ? homeRig : awayRig;
        const oppRig = isP1 ? awayRig : homeRig;
        const targetHoop = isP1 ? rightHoop : leftHoop;
        const targetRim = targetHoop.rimWorldPos;

        // Place opponent with the basketball at mid-court/opposite wing to steal from!
        const stealTargetX = isP1 ? 2.2 : -2.2;
        const stealTargetZ = isP1 ? -1.4 : 1.4;
        oppRig.tPos.set(stealTargetX, 0, stealTargetZ);
        oppRig.tYaw = isP1 ? Math.PI : 0;

        // Tall Alien beams UFO down from base position
        pilotRig.tPos.set(isP1 ? -4.2 : 4.2, 0, 1.2 * dir);
        pilotRig.tYaw = isP1 ? 0 : Math.PI;
        pilotRig.tRArmZ = dir * 2.6;

        if (!ufoPilot.wasActive) {
          ufoPilot.wasActive = true;
          ufoPilot.pos.set(isP1 ? -3.8 : 3.8, 4.7, 1.0);
          ufoPilot.vel.set(0, 0, 0);
          ufoPilot.hasBall = false;
          ufoPilot.shotFlying = false;
          ufoPilot.shotT = 0;
          ufoPilot.lastActionSeq = cur.ufoInputRef?.current.actionSeq ?? 0;
          ufoKeys.actionTriggered = false;
          ufoPilot.lastStatusKey = '';
          spawnBurst(_v1.set(ufoPilot.pos.x, ufoPilot.pos.y, ufoPilot.pos.z), '#a3e635', 24, 5.0);
        }

        const uiIn = cur.ufoInputRef?.current;
        const moveX =
          (ufoKeys.right || uiIn?.right ? 1 : 0) - (ufoKeys.left || uiIn?.left ? 1 : 0);
        const moveZ =
          (ufoKeys.backward || uiIn?.backward ? 1 : 0) - (ufoKeys.forward || uiIn?.forward ? 1 : 0);
        const moveY =
          (ufoKeys.ascend || uiIn?.ascend ? 1 : 0) - (ufoKeys.descend || uiIn?.descend ? 1 : 0);

        const maxSpeed = 10.5;
        ufoPilot.vel.x = THREE.MathUtils.damp(ufoPilot.vel.x, moveX * maxSpeed, 8, dt);
        ufoPilot.vel.z = THREE.MathUtils.damp(ufoPilot.vel.z, moveZ * maxSpeed, 8, dt);
        ufoPilot.vel.y = THREE.MathUtils.damp(ufoPilot.vel.y, moveY * 6.0, 8, dt);

        if (!ufoPilot.shotFlying) {
          ufoPilot.pos.x = THREE.MathUtils.clamp(
            ufoPilot.pos.x + ufoPilot.vel.x * dt,
            -COURT_LEN * 0.48,
            COURT_LEN * 0.48
          );
          ufoPilot.pos.z = THREE.MathUtils.clamp(
            ufoPilot.pos.z + ufoPilot.vel.z * dt,
            -COURT_WID * 0.46,
            COURT_WID * 0.46
          );
          ufoPilot.pos.y = THREE.MathUtils.clamp(ufoPilot.pos.y + ufoPilot.vel.y * dt, 3.2, 7.0);
        }

        const hoverY = ufoPilot.pos.y + Math.sin(tSec * 4.5) * 0.14;
        ufoProp.root.visible = true;
        ufoProp.root.position.set(ufoPilot.pos.x, hoverY, ufoPilot.pos.z);
        ufoProp.root.rotation.set(
          THREE.MathUtils.clamp(ufoPilot.vel.z * 0.032, -0.28, 0.28),
          0,
          THREE.MathUtils.clamp(-ufoPilot.vel.x * 0.032, -0.28, 0.28)
        );
        ufoProp.ringGroup.rotation.y = tSec * (ufoPilot.hasBall ? 5.2 : 3.2);
        ufoProp.tractorBeam.scale.y = Math.max(0.45, hoverY / 4.7);
        ufoProp.tractorBeam.position.y = -0.35 - (hoverY * 0.48);

        const distToSteal = Math.hypot(ufoPilot.pos.x - stealTargetX, ufoPilot.pos.z - stealTargetZ);
        const distToRim = Math.hypot(ufoPilot.pos.x - targetRim.x, ufoPilot.pos.z - targetRim.z);
        const inStealRange = !ufoPilot.hasBall && distToSteal <= 3.6;
        const inShootRange = ufoPilot.hasBall && !ufoPilot.shotFlying && distToRim <= 12.5;

        // Consume queued action from keyboard or UI button
        let actionPressed = ufoKeys.actionTriggered;
        ufoKeys.actionTriggered = false;
        if (uiIn && uiIn.actionSeq !== ufoPilot.lastActionSeq) {
          ufoPilot.lastActionSeq = uiIn.actionSeq;
          actionPressed = true;
        }

        if (actionPressed && !ufoPilot.shotFlying) {
          if (!ufoPilot.hasBall && inStealRange) {
            ufoPilot.hasBall = true;
            sound.playUfoTractorBeam();
            shakeAmt = 0.24;
            spawnBurst(_v1.set(stealTargetX, 1.3, stealTargetZ), '#a3e635', 28, 5.5);
            spawnShockwave(_v2.set(stealTargetX, 0.05, stealTargetZ), '#a3e635', 4.5);
          } else if (ufoPilot.hasBall && inShootRange) {
            ufoPilot.shotFlying = true;
            ufoPilot.shotT = 0;
            ufoPilot.shotStart.set(ufoPilot.pos.x, hoverY - 0.55, ufoPilot.pos.z);
            sound.playUfoShot();
            shakeAmt = 0.28;
            spawnBurst(ufoPilot.shotStart, '#a3e635', 24, 5.2);
          }
        }

        // Ground target ring + laser guide
        ufoTargetRing.visible = !ufoPilot.shotFlying;
        ufoTargetRing.position.set(ufoPilot.pos.x, 0.04, ufoPilot.pos.z);
        ufoTargetRing.scale.setScalar(1 + Math.sin(tSec * 7) * 0.08);

        if (!ufoPilot.hasBall) {
          // Highlight steal zone over opponent
          ufoProp.tractorMat.color.set(inStealRange ? '#a3e635' : '#38bdf8');
          ufoProp.tractorMat.opacity = inStealRange ? 0.56 : 0.28;
          ufoTargetRingMat.color.set(inStealRange ? '#a3e635' : '#38bdf8');

          sniperRingOuter.visible = true;
          sniperRingOuter.position.set(stealTargetX, 0.05, stealTargetZ);
          sniperRingOuter.rotation.set(Math.PI / 2, 0, tSec * 3.5);
          sniperRingOuter.scale.setScalar(inStealRange ? 2.1 : 1.6);
          sniperRingMat.color.set(inStealRange ? '#a3e635' : '#fbbf24');

          ballPosX = stealTargetX - dir * 0.42;
          ballPosZ = stealTargetZ;
          ballPosY = BALL_R + Math.abs(Math.sin(tSec * 5.2)) * 0.55;
        } else if (!ufoPilot.shotFlying) {
          // Ball tractor-locked inside UFO! Show laser aiming line to target hoop!
          ufoProp.tractorMat.color.set('#c084fc');
          ufoProp.tractorMat.opacity = 0.42;
          ufoTargetRingMat.color.set(inShootRange ? '#a3e635' : '#c084fc');

          const ufoBallPos = _v1.set(ufoPilot.pos.x, hoverY - 0.55, ufoPilot.pos.z);
          ballPosX = ufoBallPos.x;
          ballPosY = ufoBallPos.y;
          ballPosZ = ufoBallPos.z;
          ballMat.emissive.set('#a3e635');
          ballMat.emissiveIntensity = 1.65;
          showTrail = true;
          trailColor = '#a3e635';

          if (inShootRange) {
            const diff = _v2.copy(targetRim).sub(ufoBallPos);
            const dist = diff.length();
            laserBeam.visible = true;
            laserBeam.position.copy(ufoBallPos).addScaledVector(diff, 0.5);
            laserBeam.scale.set(1, dist, 1);
            laserBeam.quaternion.setFromUnitVectors(_vUp, diff.normalize());
            laserMat.color.set('#a3e635');
            laserMat.opacity = 0.72;

            sniperRingOuter.visible = true;
            sniperRingOuter.position.set(targetRim.x, targetRim.y + 0.06, 0);
            sniperRingOuter.rotation.set(Math.PI / 2, 0, tSec * 5);
            sniperRingOuter.scale.setScalar(1.3);
            sniperRingMat.color.set('#a3e635');
          }
        } else {
          // Shot flying straight from UFO to the net!
          ufoPilot.shotT = Math.min(1, ufoPilot.shotT + dt * 1.45);
          const st = easeInOutCubic(ufoPilot.shotT);
          showTrail = true;
          trailColor = '#a3e635';
          ballMat.emissive.set('#a3e635');
          ballMat.emissiveIntensity = 2.0;

          if (ufoPilot.shotT < 0.85) {
            const ft = ufoPilot.shotT / 0.85;
            ballPosX = THREE.MathUtils.lerp(ufoPilot.shotStart.x, targetRim.x, ft);
            ballPosZ = THREE.MathUtils.lerp(ufoPilot.shotStart.z, 0, ft);
            ballPosY =
              THREE.MathUtils.lerp(ufoPilot.shotStart.y, RIM_Y + 0.2, ft) +
              Math.sin(ft * Math.PI) * 1.35;
          } else {
            const nt = (ufoPilot.shotT - 0.85) / 0.15;
            ballPosX = targetRim.x;
            ballPosZ = 0;
            ballPosY = Math.max(BALL_R, RIM_Y - nt * 2.5);
            targetHoop.netGroup.scale.set(1.35, 0.82, 1.35);
            if (isP1) rimDipRight = 0.25;
            else rimDipLeft = 0.25;
            if (ufoPilot.shotT >= 1) {
              ufoPilot.shotFlying = false;
              ufoPilot.wasActive = false;
              spawnBurst(targetRim, '#a3e635', 34, 6.8);
              spawnBurst(targetRim, '#c084fc', 24, 5.4);
              spawnShockwave(_v1.set(targetRim.x, 0.05, 0), '#a3e635', 5.8);
              cur.onUfoComplete?.(pilotActor);
            }
          }
          void st;
        }

        // Dynamic UFO chase camera
        _camPosTarget.set(ufoPilot.pos.x * 0.45, 10.6, 17.5);
        _camLookTarget.set(ufoPilot.pos.x * 0.6, 2.2, ufoPilot.pos.z * 0.4);
        stadium.perimeterMat.color.set('#a3e635');
        stadium.perimeterMat.opacity = 0.72;

        const statusKey = `${ufoPilot.hasBall}|${inStealRange}|${inShootRange}|${ufoPilot.shotFlying}`;
        if (statusKey !== ufoPilot.lastStatusKey) {
          ufoPilot.lastStatusKey = statusKey;
          cur.onUfoStatusChange?.({
            hasBall: ufoPilot.hasBall,
            inStealRange,
            inShootRange,
            shotFlying: ufoPilot.shotFlying,
          });
        }
      } else {
        ufoPilot.wasActive = false;
      }

      // INTERACTIVE BALDY BATTLE MODE (Chainsaw Dasher vs Furious Baldy + summoned Clones rapid-tap clash!)
      const battle = cur.baldyBattleState;
      if (battle?.active && !cur.paused && !activeAnimRef.current) {
        const isP1 = battle.actor === 'PLAYER_1';
        const fighterRig = isP1 ? homeRig : awayRig;
        const otherRig = isP1 ? awayRig : homeRig;
        const shift = ((battle.powerMeter - 50) / 50) * 1.6;
        const clashCenterX = shift;
        const clashZ = 0.2;
        const cloneCount = Math.min(3, battle.cloneCount ?? 0);

        // Thrown opponent stays flat on the sideline; ball rests safely out of the brawl
        otherRig.tPos.set(3.4, 0.28, -7.8);
        otherRig.tPitch = -1.48;
        ballPosX = isP1 ? -5.0 : 5.0;
        ballPosZ = 4.5;
        ballPosY = BALL_R;

        fighterRig.auraMat.color.set('#ef4444');
        baldyRig.auraMat.color.set('#ef4444');

        fighterRig.tPos.set(clashCenterX - 1.25, Math.abs(Math.sin(tSec * 14)) * 0.22, clashZ);
        fighterRig.tYaw = 0;
        fighterRig.tTorsoZ = -0.28 + Math.sin(tSec * 22) * 0.14;
        fighterRig.tRArmZ = 1.9 + Math.sin(tSec * 24) * 0.55;
        fighterRig.tLArmZ = -1.3 + Math.cos(tSec * 20) * 0.45;
        fighterRig.tRElbowZ = 0.15;

        baldyRig.tPos.set(clashCenterX + 1.25, Math.abs(Math.cos(tSec * 14)) * 0.22, clashZ);
        baldyRig.tYaw = Math.PI;
        baldyRig.tTorsoZ = 0.28 - Math.sin(tSec * 22) * 0.14;
        baldyRig.tRLegZ = Math.max(0, Math.sin(tSec * 18)) * 1.45;
        baldyRig.tRArmZ = -1.6 + Math.sin(tSec * 20) * 0.5;
        baldyRig.tLArmZ = 1.6 - Math.cos(tSec * 20) * 0.5;

        const cloneZOffsets = [-1.18, 1.18, 0];
        const cloneXOffsets = [1.45, 1.45, 2.3];
        for (let ci = 0; ci < cloneCount; ci++) {
          const bc = baldyClones[ci];
          bc.root.visible = true;
          bc.auraMat.color.set('#ef4444');
          const phase = ci * 1.15;
          bc.tPos.set(
            clashCenterX + cloneXOffsets[ci],
            Math.abs(Math.sin(tSec * 15 + phase)) * 0.26,
            clashZ + cloneZOffsets[ci]
          );
          bc.tYaw = Math.PI + (cloneZOffsets[ci] * 0.35);
          bc.tTorsoZ = 0.3 - Math.sin(tSec * 24 + phase) * 0.15;
          bc.tRLegZ = Math.max(0, Math.sin(tSec * 20 + phase)) * 1.55;
          bc.tRArmZ = -1.7 + Math.sin(tSec * 22 + phase) * 0.55;
          bc.tLArmZ = 1.7 - Math.cos(tSec * 22 + phase) * 0.55;
        }

        auraBeam.visible = true;
        auraBeam.position.set(clashCenterX, 1.7, clashZ);
        auraBeamMat.color.set('#ef4444');
        auraBeamMat.opacity = 0.48;

        fxLight.position.set(clashCenterX, 2.0, clashZ);
        fxLight.color.set('#ef4444');
        fxLight.intensity = cloneCount > 0 ? 7.8 : 6.2;

        if (battle.strikePulseSeq !== lastBattlePulseSeq) {
          lastBattlePulseSeq = battle.strikePulseSeq;
          shakeAmt = cloneCount > 0 ? 0.36 : 0.28;
          spawnBurst(_v1.set(clashCenterX, 1.35, clashZ), '#ef4444', 18, 5.4);
          spawnBurst(_v1.set(clashCenterX, 1.35, clashZ), '#facc15', 12, 4.4);
          spawnShockwave(_v2.set(clashCenterX, 0.05, clashZ), '#ef4444', cloneCount > 0 ? 4.4 : 3.6);
        }

        _camPosTarget.set(clashCenterX * 0.5, cloneCount > 0 ? 4.1 : 3.6, cloneCount > 0 ? 9.0 : 8.2);
        _camLookTarget.set(clashCenterX, 1.35, clashZ);
      } else {
        lastBattlePulseSeq = battle?.strikePulseSeq ?? 0;
      }

      // Apply smooth damped multi-joint kinematics
      applyRigKinematics(homeRig, rigDampLambda, dt);
      applyRigKinematics(awayRig, rigDampLambda, dt);
      applyRigKinematics(mateRig, 10, dt);
      applyRigKinematics(sachioRig, 12, dt);
      baldySquad.forEach((b) => applyRigKinematics(b, 22, dt));

      homeRig.auraRing.scale.setScalar(
        (cur.player1Maestro === 'FOODIE' ? 1.48 : 1) + Math.sin(tSec * 4) * 0.07
      );
      awayRig.auraRing.scale.setScalar(
        (cur.gameMode === 'CHALLENGE' && cur.opponentMaestro === 'FOODIE' ? 1.48 : 1) +
          Math.cos(tSec * 4) * 0.07
      );

      // Update Basketball, Spinning Halo & Rim Flash Ring
      ballMesh.position.set(ballPosX, ballPosY, ballPosZ);
      ballMesh.scale.setScalar(ballScale);
      ballMesh.rotation.x += dt * (showTrail ? 11.5 : 4.5);
      ballMesh.rotation.z -= dt * (showTrail ? 8.8 : 3.2);
      ballShadow.visible = ballMesh.visible || slicedHalfA.visible;
      ballShadow.position.set(ballPosX, 0.012, ballPosZ);
      const sScale = Math.max(0.42, 1 - ballPosY * 0.12);
      ballShadow.scale.setScalar(sScale);
      ballShadowMat.opacity = Math.max(0.08, 0.36 - ballPosY * 0.04);

      if (showTrail && (ballMesh.visible || slicedHalfA.visible)) {
        ballHalo.visible = true;
        ballHalo.position.set(ballPosX, ballPosY, ballPosZ);
        ballHalo.rotation.x = tSec * 7.5;
        ballHalo.rotation.y = tSec * 5.2;
        ballHaloMat.color.set(trailColor);

        for (let i = TRAIL_COUNT - 1; i > 0; i--) {
          trailHistory[i].copy(trailHistory[i - 1]);
        }
        trailHistory[0].set(ballPosX, ballPosY, ballPosZ);
        for (let i = 0; i < TRAIL_COUNT; i++) {
          const node = trailNodes[i];
          const fade = 1 - i / TRAIL_COUNT;
          node.mesh.visible = trailHistory[i].y > -5;
          node.mesh.position.copy(trailHistory[i]);
          node.mesh.scale.setScalar(fade * 1.15);
          node.mat.color.set(trailColor);
          node.mat.opacity = fade * 0.65;
        }
      } else {
        ballHalo.visible = false;
        for (let i = 0; i < TRAIL_COUNT; i++) {
          trailNodes[i].mesh.visible = false;
          trailHistory[i].set(ballPosX, ballPosY, ballPosZ);
        }
      }

      if (rimFlashTimer > 0) {
        rimFlashTimer = Math.max(0, rimFlashTimer - dt);
        rimFlashRing.visible = true;
        rimFlashRing.scale.setScalar(1 + (1 - rimFlashTimer / 0.85) * 2.8);
        rimFlashMat.opacity = (rimFlashTimer / 0.85) * 0.9;
      } else {
        rimFlashRing.visible = false;
      }

      // Update Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          scene.remove(pt.mesh);
          pt.mat.dispose();
          particles.splice(i, 1);
        } else {
          pt.vel.y -= pt.gravity * dt;
          pt.mesh.position.addScaledVector(pt.vel, dt);
          const ratio = 1 - pt.life / pt.maxLife;
          pt.mat.opacity = ratio;
          pt.mesh.scale.setScalar(0.5 + ratio * 0.8);
        }
      }

      // Update Shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.life += dt;
        if (sw.life >= sw.maxLife) {
          scene.remove(sw.mesh);
          sw.mat.dispose();
          shockwaves.splice(i, 1);
        } else {
          const r = sw.life / sw.maxLife;
          sw.mesh.scale.setScalar(1 + r * sw.maxScale);
          sw.mat.opacity = (1 - r) * 0.85;
        }
      }

      // Animate Instanced Crowd
      if (crowdExciteTimer > 0) {
        crowdExciteTimer = Math.max(0, crowdExciteTimer - dt);
      }
      const exciteAmp = crowdExciteTimer > 0 ? 0.24 : 0.03;
      const exciteFreq = crowdExciteTimer > 0 ? 11 : 2.2;
      for (let i = 0; i < stadium.crowdBasePos.length; i++) {
        const b = stadium.crowdBasePos[i];
        const hop = Math.abs(Math.sin(tSec * exciteFreq + b.phase)) * exciteAmp;
        _dummyObj.position.set(b.x, b.y + hop, b.z);
        _dummyObj.updateMatrix();
        stadium.crowdMesh.setMatrixAt(i, _dummyObj.matrix);
      }
      stadium.crowdMesh.instanceMatrix.needsUpdate = true;

      // Damped Camera Tracking + Impact Shake
      const sx = shakeAmt > 0.005 ? Math.sin(tSec * 48) * shakeAmt : 0;
      const sy = shakeAmt > 0.005 ? Math.cos(tSec * 56) * shakeAmt * 0.7 : 0;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPosTarget.x, 4.8, dt) + sx;
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPosTarget.y, 4.8, dt) + sy;
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPosTarget.z, 4.8, dt);
      _camLookCurrent.x = THREE.MathUtils.damp(_camLookCurrent.x, _camLookTarget.x, 5.8, dt);
      _camLookCurrent.y = THREE.MathUtils.damp(_camLookCurrent.y, _camLookTarget.y, 5.8, dt);
      _camLookCurrent.z = THREE.MathUtils.damp(_camLookCurrent.z, _camLookTarget.z, 5.8, dt);
      camera.lookAt(_camLookCurrent);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      tick(performance.now());
    } else {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timeoutId);
      resizeObserver.disconnect();
      window.removeEventListener('keydown', onUfoKeyDown);
      window.removeEventListener('keyup', onUfoKeyUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      stadium.disposableTextures.forEach((t) => t.dispose());
      ballTex.dispose();
      shoutTex.dispose();
      chessSealTex.dispose();
      jTexture.dispose();
      leftHoop.shotClockTex.dispose();
      rightHoop.shotClockTex.dispose();
      homeRig.nameTexture.dispose();
      awayRig.nameTexture.dispose();
      mateRig.nameTexture.dispose();
      sachioRig.nameTexture.dispose();
      baldyRig.nameTexture.dispose();
      baldyClones.forEach((bc) => bc.nameTexture.dispose());
      envTarget.dispose();
      pmrem.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) {
            m.forEach((mat) => mat.dispose());
          } else {
            m?.dispose();
          }
        }
      });

      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const isReplay = Boolean(props.animationEvent?.isReplay);
  const banner = props.animationEvent;
  const isRageRedScreen =
    Boolean(props.rageRedActive) ||
    Boolean(props.baldyBattleState?.active) ||
    Boolean(banner?.rageRedScreen);

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border shadow-2xl transition-colors duration-300 ${
        isRageRedScreen ? 'border-red-500 bg-[#2d0509]' : 'border-slate-800 bg-[#060a13]'
      }`}
    >
      <div
        ref={mountRef}
        className="w-full h-[300px] sm:h-[380px] lg:h-[430px]"
        aria-label="3D Basketball Arena"
      />

      {isRageRedScreen && (
        <div
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{
            background:
              'radial-gradient(circle at center, rgba(220, 38, 38, 0.14) 38%, rgba(185, 28, 28, 0.62) 100%)',
          }}
        />
      )}

      {isReplay && (
        <>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-5 bg-slate-950/95 border-b border-amber-500/40" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-5 bg-slate-950/95 border-t border-amber-500/40" />
        </>
      )}

      {isReplay && (
        <div className="pointer-events-none absolute top-7 left-3 z-10 rounded-md border border-amber-500/60 bg-slate-950/90 px-3 py-1 text-[11px] font-bold tracking-wider text-amber-300 uppercase">
          INSTANT REPLAY · 0.5x SLOW-MO
        </div>
      )}

      {/* Bottom-Right Camera Angle Switcher */}
      <div className="absolute bottom-3 right-3 z-10 flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-950/90 p-1">
        {(
          [
            { id: 'BROADCAST', label: 'Broadcast' },
            { id: 'COURTSIDE', label: 'Courtside' },
            { id: 'RIM_CAM', label: 'Rim Cam' },
          ] as { id: CameraPreset; label: string }[]
        ).map((cam) => (
          <button
            key={cam.id}
            type="button"
            onClick={() => handleSelectCamera(cam.id)}
            className={`rounded px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
              cameraPreset === cam.id
                ? 'bg-orange-600 text-white'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            {cam.label}
          </button>
        ))}
      </div>

      {/* Play Result Banner */}
      {banner && (
        <div className="pointer-events-none absolute inset-x-0 bottom-14 z-10 flex justify-center px-4">
          <div
            className={`animate-pop-in rounded-lg border px-4 py-1.5 text-center text-xs sm:text-sm font-extrabold tracking-wide shadow-lg ${
              banner.bannerTone === 'error'
                ? 'border-red-500/70 bg-red-950/95 text-red-200'
                : banner.bannerTone === 'super'
                  ? 'border-amber-400/80 bg-amber-950/95 text-amber-200'
                  : banner.bannerTone === 'info'
                    ? 'border-sky-500/70 bg-slate-950/95 text-sky-200'
                    : 'border-emerald-500/70 bg-emerald-950/95 text-emerald-200'
            }`}
          >
            {banner.bannerText}
          </div>
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/95 text-sm font-semibold text-slate-200">
          Restoring 3D Arena graphics context...
        </div>
      )}
    </div>
  );
};
