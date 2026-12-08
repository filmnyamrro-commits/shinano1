import React, { useEffect, useRef, useState } from 'react';
import { Music, Play, SkipForward, Volume2, VolumeX } from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  applyRigKinematics,
  BALL_R,
  buildArenaStadium,
  buildHoop,
  buildMeteorProp,
  buildRealisticPlayerRig,
  createBasketballTexture,
  PlayerRig,
  RIM_Y,
  updateHoopShotClock,
  updatePlayerNameTag,
} from '../utils/courtModels';
import { sound } from '../utils/sound';

interface IntroSequenceProps {
  muted: boolean;
  onToggleMute: () => void;
  onFinishIntro: () => void;
  onQuickPlay: () => void;
}

const _camPos = new THREE.Vector3(0, 9.5, 19);
const _camLook = new THREE.Vector3(0, 1.4, 0);
const _camLookCur = new THREE.Vector3(0, 1.4, 0);
const _dummy = new THREE.Object3D();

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

const INTRO_CALLOUTS = [
  {
    act: 'ACT 1 · ANKLE BREAKER',
    title: 'HUSS HUSS HUSS',
    desc: 'Solve 3 math questions in 17 seconds to break ankles and drain a step-back three.',
  },
  {
    act: 'ACT 2 · METEOR BLAST',
    title: 'CHARGING BULL METEOR',
    desc: 'Charging Bull calls down a blazing meteor that explodes and injures nearby players.',
  },
  {
    act: 'ACT 3 · 4-BALDY 10x JUGGLE',
    title: 'COACH SACHIO & BALDY',
    desc: 'Obey Coach Sachio and Baldy conjures 4 clones to kick you 10 times — then sets you down gently!',
  },
];

export const IntroSequence: React.FC<IntroSequenceProps> = ({
  muted,
  onToggleMute,
  onFinishIntro,
  onQuickPlay,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [musicStarted, setMusicStarted] = useState(false);
  const [actIndex, setActIndex] = useState(0);

  const handleStartMusic = () => {
    sound.unlock();
    if (!muted) {
      sound.playIntroMusic();
    }
    setMusicStarted(true);
  };

  useEffect(() => {
    if (muted) {
      sound.stopIntroMusic();
    } else if (musicStarted) {
      sound.playIntroMusic();
    }
  }, [muted, musicStarted]);

  useEffect(() => {
    return () => {
      sound.stopIntroMusic();
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 1024;
    const height = container.clientHeight || 540;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060a13');
    scene.fog = new THREE.FogExp2('#060a13', 0.013);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.2, 140);
    camera.position.set(0, 8.5, 18.5);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    scene.add(new THREE.HemisphereLight('#c7d9ff', '#3b2514', 0.68));
    const keyLight = new THREE.DirectionalLight('#fff5e6', 1.85);
    keyLight.position.set(6, 20, 12);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -18;
      keyLight.shadow.camera.right = 18;
      keyLight.shadow.camera.top = 12;
      keyLight.shadow.camera.bottom = -12;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 0.65);
    rimLight.position.set(-10, 11, -14);
    scene.add(rimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const stadium = buildArenaStadium(scene, isSoftwareGl, maxAnisotropy);
    const leftHoop = buildHoop('LEFT', !isSoftwareGl, maxAnisotropy);
    const rightHoop = buildHoop('RIGHT', !isSoftwareGl, maxAnisotropy);
    updateHoopShotClock(leftHoop, '17', true);
    updateHoopShotClock(rightHoop, '17', true);
    scene.add(leftHoop.root, rightHoop.root);

    const heroRig = buildRealisticPlayerRig('#1d4ed8', '#38bdf8', '#60a5fa', '#e5a982', !isSoftwareGl, 'PLAYER');
    const rivalRig = buildRealisticPlayerRig('#991b1b', '#f59e0b', '#fbbf24', '#c6865c', !isSoftwareGl, 'PLAYER');
    const sachioRig = buildRealisticPlayerRig('#0f172a', '#f97316', '#fb923c', '#e6b18a', !isSoftwareGl, 'COACH_SACHIO');
    const baldyRig = buildRealisticPlayerRig('#f8fafc', '#ef4444', '#f87171', '#eac09d', !isSoftwareGl, 'BALDY_REF');
    const baldyClones = [1, 2, 3].map((idx) => {
      const c = buildRealisticPlayerRig('#f8fafc', '#ef4444', '#f87171', '#eac09d', !isSoftwareGl, 'BALDY_REF');
      c.root.visible = false;
      updatePlayerNameTag(c, `BALDY #${idx + 1}`, 'Clone', '#ef4444');
      scene.add(c.root);
      return c;
    });
    const baldySquad: PlayerRig[] = [baldyRig, ...baldyClones];
    scene.add(heroRig.root, rivalRig.root, sachioRig.root, baldyRig.root);

    updatePlayerNameTag(heroRig, 'SHINANO', 'White Snipe', '#38bdf8');
    updatePlayerNameTag(rivalRig, 'CHARGING BULL', 'Defender', '#f59e0b');
    updatePlayerNameTag(sachioRig, 'COACH SACHIO', 'Head Coach', '#fb923c');
    updatePlayerNameTag(baldyRig, 'BALDY #1', 'Enforcer Ref', '#ef4444');

    const meteorProp = buildMeteorProp(!isSoftwareGl);
    meteorProp.visible = false;
    scene.add(meteorProp);

    const ballTex = createBasketballTexture(maxAnisotropy);
    const ballMat = new THREE.MeshStandardMaterial({
      map: ballTex,
      roughness: 0.52,
      emissive: '#f97316',
      emissiveIntensity: 0.35,
    });
    const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 20), ballMat);
    scene.add(ballMesh);

    const shockGeo = new THREE.RingGeometry(0.35, 0.55, 28);
    const shockMat = new THREE.MeshBasicMaterial({
      color: '#fb923c',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shockMesh = new THREE.Mesh(shockGeo, shockMat);
    shockMesh.rotation.x = -Math.PI / 2;
    shockMesh.position.y = 0.05;
    scene.add(shockMesh);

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
    const startMs = performance.now();
    let lastMs = startMs;
    let lastAct = 0;
    let shockLife = 1;

    heroRig.root.position.set(2, 0, 0.5);
    rivalRig.root.position.set(6, 0, -0.5);
    sachioRig.root.position.set(-4.2, 0, -7.1);
    baldyRig.root.position.set(3.4, 0, -7.1);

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
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      const elapsed = (nowMs - startMs) * 0.001;
      const cycle = elapsed % 10.5;
      const act = cycle < 3.5 ? 0 : cycle < 7.0 ? 1 : 2;
      if (act !== lastAct) {
        lastAct = act;
        setActIndex(act);
        shockLife = 0;
        if (sound && !sound.muted) {
          if (act === 0) sound.playSneakerSqueak();
          else if (act === 1) sound.playBullMeteorDunk();
          else sound.playBaldyKick();
        }
      }
      meteorProp.visible = false;
      baldyClones.forEach((c) => {
        c.root.visible = false;
      });

      let bx = 0;
      let by = BALL_R + 0.5;
      let bz = 0;

      if (act === 0) {
        // Act 1: Huss Huss Huss Crossover + Ankle Breaker
        const p = cycle / 3.5;
        const zig = Math.sin(p * Math.PI * 4);
        heroRig.tPos.set(2 + p * 3.8, Math.abs(zig) * 0.16, zig * 1.4);
        heroRig.tYaw = 0;
        heroRig.tPitch = 0;
        heroRig.tTorsoZ = -0.22;
        heroRig.tRArmZ = 0.8 + Math.abs(zig) * 0.6;
        heroRig.tLArmZ = -0.5;
        heroRig.tLLegZ = zig * 0.5;
        heroRig.tRLegZ = -zig * 0.5;

        if (p > 0.55) {
          rivalRig.tPos.set(6.8, 0.25, -0.5);
          rivalRig.tPitch = -1.42; // broken ankles fall!
          shockMat.color.set('#84cc16');
          shockMesh.position.set(6.8, 0.05, -0.5);
        } else {
          rivalRig.tPos.set(6.2, 0, -zig * 0.5);
          rivalRig.tPitch = 0;
          rivalRig.tYaw = Math.PI + p * 2.2;
        }

        sachioRig.tPos.set(-4.2, 0, -7.1);
        sachioRig.tRArmZ = 1.8;
        baldyRig.tPos.set(3.4, 0, -7.1);
        baldyRig.tPitch = 0;

        bx = heroRig.root.position.x + 0.4;
        bz = heroRig.root.position.z + zig * 0.35;
        by = BALL_R + Math.abs(Math.cos(p * Math.PI * 4)) * 0.8;

        _camPos.set(THREE.MathUtils.lerp(-3, 4.5, p), 4.6, 12.2);
        _camLook.set(4.5, 1.3, 0);
      } else if (act === 1) {
        // Act 2: Charging Bull 360 Dunk + Falling Meteor Explosion Injuring Nearby Player!
        const p = (cycle - 3.5) / 3.5;
        const impactX = rightHoop.rimWorldPos.x - 2.1;

        rivalRig.tPos.set(
          THREE.MathUtils.lerp(5.5, rightHoop.rimWorldPos.x - 1.1, Math.min(1, p * 1.35)),
          Math.sin(Math.min(1, p * 1.35) * Math.PI) * 2.7,
          0
        );
        rivalRig.tPitch = 0;
        rivalRig.tYaw = p * Math.PI * 2;
        rivalRig.tRArmZ = 2.6;
        rivalRig.tLArmZ = 2.4;

        if (p < 0.65) {
          meteorProp.visible = true;
          const mt = p / 0.65;
          meteorProp.position.set(impactX, THREE.MathUtils.lerp(13.5, 0.55, mt * mt), 0);
          meteorProp.rotation.y += dt * 9;
          meteorProp.rotation.x += dt * 6;
          heroRig.tPos.set(impactX + 0.5, 0, 0.8);
          heroRig.tPitch = 0;
          heroRig.tYaw = 0.2;
        } else {
          const bt = (p - 0.65) / 0.35;
          heroRig.tPos.set(impactX + 0.5 + bt * 1.8, Math.sin(bt * Math.PI) * 0.75 + 0.24, 0.8 + bt * 1.1);
          heroRig.tPitch = -1.42 * Math.min(1, bt * 2.2);
          shockMat.color.set('#ef4444');
          shockMesh.position.set(impactX, 0.05, 0);
        }

        bx = p < 0.72 ? rivalRig.root.position.x + 0.35 : rightHoop.rimWorldPos.x;
        by = p < 0.72 ? rivalRig.tPos.y + 1.85 : Math.max(BALL_R, RIM_Y - (p - 0.72) * 8);
        bz = 0;

        _camPos.set(6.5, 5.4, 11.4);
        _camLook.set(rightHoop.rimWorldPos.x - 1.6, 2.3, 0);
      } else {
        // Act 3: Coach Sachio points & 4 Baldys kick Shinano 10 times like a ball then put him down gently!
        const p = (cycle - 7.0) / 3.5;
        sachioRig.tPos.set(-3.8, 0, -6.4);
        sachioRig.tRArmZ = 1.9 + Math.sin(elapsed * 10) * 0.4;

        const cx = 1.0;
        const cz = 0.3;
        const offsets: [number, number, number][] = [
          [-1.45, 0, 0],
          [0, -1.45, -Math.PI / 2],
          [1.45, 0, Math.PI],
          [0, 1.45, Math.PI / 2],
        ];
        baldyClones.forEach((c) => {
          c.root.visible = true;
        });

        if (p < 0.78) {
          const jp = p / 0.78;
          const kFloat = jp * 10;
          const kIdx = Math.min(9, Math.floor(kFloat));
          const kt = kFloat - kIdx;
          const fromB = offsets[kIdx % 4];
          const toB = offsets[(kIdx + 1) % 4];

          baldySquad.forEach((b, idx) => {
            const [ox, oz, yaw] = offsets[idx];
            const isK = idx === kIdx % 4;
            b.tPos.set(cx + ox, 0, cz + oz);
            b.tYaw = yaw;
            b.tRLegZ = isK && kt < 0.45 ? 1.7 : 0.05;
            b.tTorsoZ = isK && kt < 0.45 ? -0.2 : 0;
          });

          heroRig.tPos.set(
            THREE.MathUtils.lerp(cx + fromB[0] * 0.5, cx + toB[0] * 0.5, kt),
            0.7 + Math.sin(kt * Math.PI) * 1.55,
            THREE.MathUtils.lerp(cz + fromB[1] * 0.5, cz + toB[1] * 0.5, kt)
          );
          heroRig.tPitch = p * Math.PI * 10;
          heroRig.tYaw = p * Math.PI * 7;
          shockMat.color.set('#ef4444');
          shockMesh.position.set(cx, 0.05, cz);
        } else {
          const gt = (p - 0.78) / 0.22;
          baldySquad.forEach((b, idx) => {
            const [ox, oz, yaw] = offsets[idx];
            b.tPos.set(cx + ox * (1 - gt * 0.2), 0, cz + oz * (1 - gt * 0.2));
            b.tYaw = yaw;
            b.tRLegZ = 0;
            b.tLArmZ = 1.25;
            b.tRArmZ = 1.25;
          });
          heroRig.tPos.set(cx, THREE.MathUtils.lerp(1.1, 0, gt), cz);
          heroRig.tPitch = THREE.MathUtils.lerp(Math.PI * 0.2, 0, gt);
          heroRig.tYaw = 0;
          shockMat.color.set('#4ade80');
          shockMesh.position.set(cx, 0.05, cz);
        }

        rivalRig.tPos.set(-5.0, 0, -0.8);
        rivalRig.tPitch = 0;
        bx = -5.4;
        by = BALL_R + Math.abs(Math.sin(elapsed * 5)) * 0.7;
        bz = -0.8;

        _camPos.set(-0.8, 4.8, 9.2);
        _camLook.set(cx, 1.35, cz);
      }

      shockLife = Math.min(1, shockLife + dt * 1.5);
      shockMesh.scale.setScalar(1 + shockLife * 5.2);
      shockMat.opacity = (1 - shockLife) * 0.82;

      applyRigKinematics(heroRig, 20, dt);
      applyRigKinematics(rivalRig, 18, dt);
      applyRigKinematics(sachioRig, 12, dt);
      baldySquad.forEach((b) => applyRigKinematics(b, 22, dt));

      ballMesh.position.set(bx, by, bz);
      ballMesh.rotation.x += dt * 7;
      ballMesh.rotation.z -= dt * 5;

      for (let i = 0; i < stadium.crowdBasePos.length; i++) {
        const b = stadium.crowdBasePos[i];
        const hop = Math.abs(Math.sin(elapsed * 6 + b.phase)) * 0.14;
        _dummy.position.set(b.x, b.y + hop, b.z);
        _dummy.updateMatrix();
        stadium.crowdMesh.setMatrixAt(i, _dummy.matrix);
      }
      stadium.crowdMesh.instanceMatrix.needsUpdate = true;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPos.x, 3.8, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPos.y, 3.8, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPos.z, 3.8, dt);
      _camLookCur.x = THREE.MathUtils.damp(_camLookCur.x, _camLook.x, 4.2, dt);
      _camLookCur.y = THREE.MathUtils.damp(_camLookCur.y, _camLook.y, 4.2, dt);
      _camLookCur.z = THREE.MathUtils.damp(_camLookCur.z, _camLook.z, 4.2, dt);
      camera.lookAt(_camLookCur);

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
      stadium.disposableTextures.forEach((t) => t.dispose());
      ballTex.dispose();
      leftHoop.shotClockTex.dispose();
      rightHoop.shotClockTex.dispose();
      heroRig.nameTexture.dispose();
      rivalRig.nameTexture.dispose();
      sachioRig.nameTexture.dispose();
      baldyRig.nameTexture.dispose();
      baldyClones.forEach((c) => c.nameTexture.dispose());
      envTarget.dispose();
      pmrem.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Sprite) {
          obj.geometry?.dispose();
          const m = obj.material;
          if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
          else m?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const currentCallout = INTRO_CALLOUTS[actIndex];

  return (
    <div
      className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-3 py-4 sm:px-5"
      onClick={!musicStarted ? handleStartMusic : undefined}
    >
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#060a13] shadow-2xl">
        {/* Live 3D Action Intro Stage */}
        <div
          ref={mountRef}
          className="w-full h-[380px] sm:h-[490px] lg:h-[560px]"
          aria-label="Shinano 3D Action Intro"
        />

        {/* Top Bar Overlay */}
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-4 bg-gradient-to-b from-slate-950/90 via-slate-950/50 to-transparent p-4 sm:p-6">
          <div>
            <p className="text-xs font-bold tracking-wider text-orange-400 uppercase">
              Math Basketball Challenge
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-none">
              SHINANO
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {!musicStarted ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStartMusic();
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs sm:text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Music className="h-4 w-4" />
                <span>Start Music</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleMute();
                }}
                aria-label={muted ? 'Unmute intro music' : 'Mute intro music'}
                className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-slate-100 hover:bg-slate-800 cursor-pointer"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sound.stopIntroMusic();
                sound.playClick();
                onFinishIntro();
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/90 px-4 py-2 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <span>Skip Intro</span>
              <SkipForward className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Bottom Action Callout & Start Controls */}
        <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent p-4 sm:p-6">
          <div className="max-w-xl">
            <p className="text-xs font-bold tracking-wider text-lime-400 uppercase">
              {currentCallout.act}
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-white mt-0.5">
              {currentCallout.title}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">{currentCallout.desc}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sound.unlock();
                sound.stopIntroMusic();
                sound.playClick();
                onFinishIntro();
              }}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <span>Main Menu</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                sound.unlock();
                sound.stopIntroMusic();
                sound.playClick();
                onQuickPlay();
              }}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-orange-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-orange-500 transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              <span>Play Now</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
