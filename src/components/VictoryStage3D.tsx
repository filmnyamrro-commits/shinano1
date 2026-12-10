import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MAESTRO_CLASSES, MaestroClass } from '../types/game';
import {
  applyRigKinematics,
  buildArenaStadium,
  buildDollarBillProp,
  buildHoop,
  buildRealisticPlayerRig,
  buildTrophyProp,
  setRigChainsawDasher,
  setRigGoat,
  setRigHeavyFoodie,
  setRigSamurai,
  setRigTallAlien,
  updateHoopShotClock,
  updatePlayerNameTag,
} from '../utils/courtModels';

interface VictoryStage3DProps {
  winnerName: string;
  winnerMaestro: MaestroClass;
  ceremonyTrigger: number;
}

const _camPos = new THREE.Vector3(0, 2.75, 5.9);
const _camLook = new THREE.Vector3(0, 1.55, 0);
const _camLookCur = new THREE.Vector3(0, 1.55, 0);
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

export const VictoryStage3D: React.FC<VictoryStage3DProps> = ({
  winnerName,
  winnerMaestro,
  ceremonyTrigger,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const resetStartRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    resetStartRef.current?.();
  }, [ceremonyTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = container.clientWidth || 720;
    const height = container.clientHeight || 280;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060a13');
    scene.fog = new THREE.FogExp2('#060a13', 0.014);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 120);
    camera.position.copy(_camPos);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();

    scene.add(new THREE.HemisphereLight('#fde68a', '#1e293b', 0.72));
    const keyLight = new THREE.DirectionalLight('#fff8eb', 2.0);
    keyLight.position.set(4, 14, 9);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -10;
      keyLight.shadow.camera.right = 10;
      keyLight.shadow.camera.top = 10;
      keyLight.shadow.camera.bottom = -10;
    }
    scene.add(keyLight);

    const goldRim = new THREE.DirectionalLight('#fbbf24', 0.85);
    goldRim.position.set(-5, 8, -8);
    scene.add(goldRim);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const stadium = buildArenaStadium(scene, isSoftwareGl, maxAnisotropy);
    const leftHoop = buildHoop('LEFT', !isSoftwareGl, maxAnisotropy);
    const rightHoop = buildHoop('RIGHT', !isSoftwareGl, maxAnisotropy);
    updateHoopShotClock(leftHoop, '00', false);
    updateHoopShotClock(rightHoop, '00', false);
    scene.add(leftHoop.root, rightHoop.root);

    const mDef = MAESTRO_CLASSES[winnerMaestro];
    const champRig = buildRealisticPlayerRig(
      mDef.jerseyColor,
      mDef.accentColor,
      '#fbbf24',
      '#e5a982',
      !isSoftwareGl,
      'PLAYER'
    );
    const sachioRig = buildRealisticPlayerRig(
      '#0f172a',
      '#22c55e',
      '#4ade80',
      '#e6b18a',
      !isSoftwareGl,
      'COACH_SACHIO'
    );
    setRigHeavyFoodie(champRig, winnerMaestro === 'FOODIE', 1.0);
    setRigSamurai(champRig, winnerMaestro === 'RETIRED_SAMURAI', false);
    setRigTallAlien(champRig, winnerMaestro === 'TALL_ALIEN');
    setRigChainsawDasher(champRig, winnerMaestro === 'CHAINSAW_DASHER');
    setRigGoat(champRig, winnerMaestro === 'THE_GOAT');
    scene.add(champRig.root, sachioRig.root);

    updatePlayerNameTag(champRig, winnerName, `CHAMPION · ${mDef.name}`, '#fbbf24');
    updatePlayerNameTag(sachioRig, 'COACH SACHIO', 'Paying $1 Bonus', '#4ade80');

    // Championship Gold Trophy
    const trophy = buildTrophyProp(!isSoftwareGl);
    scene.add(trophy);

    // Crisp $1 Bill from Coach Sachio
    const dollarProp = buildDollarBillProp(maxAnisotropy);
    dollarProp.group.scale.setScalar(1.35);
    scene.add(dollarProp.group);

    // Podium / Celebration Gold Spotlight Ring
    const spotlightDisc = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.32, 36),
      new THREE.MeshBasicMaterial({
        color: '#fbbf24',
        transparent: true,
        opacity: 0.6,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    spotlightDisc.rotation.x = -Math.PI / 2;
    spotlightDisc.position.set(0.45, 0.03, 0);
    scene.add(spotlightDisc);

    // Instanced Championship Confetti Rain
    const confettiCount = 96;
    const confettiGeo = new THREE.PlaneGeometry(0.11, 0.065);
    const confettiMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.35,
      metalness: 0.35,
      side: THREE.DoubleSide,
    });
    const confettiMesh = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
    confettiMesh.frustumCulled = false;

    const confettiColors = ['#fbbf24', '#22c55e', '#f97316', '#38bdf8', '#f8fafc'];
    const cColor = new THREE.Color();
    const confettiData = Array.from({ length: confettiCount }, (_, i) => {
      cColor.set(confettiColors[i % confettiColors.length]);
      confettiMesh.setColorAt(i, cColor);
      return {
        x: ((i * 73) % 100) / 14 - 3.6,
        yOffset: (i * 0.37) % 5.5,
        z: ((i * 41) % 100) / 32 - 1.5,
        speed: 0.85 + (i % 5) * 0.22,
        spin: 2.2 + (i % 4) * 0.9,
      };
    });
    if (confettiMesh.instanceColor) confettiMesh.instanceColor.needsUpdate = true;
    confettiMesh.computeBoundingSphere();
    scene.add(confettiMesh);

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

    let startMs = performance.now();
    resetStartRef.current = () => {
      startMs = performance.now();
    };

    champRig.root.position.set(0.7, 0, 0);
    sachioRig.root.position.set(-1.7, 0, 0.2);

    let disposed = false;
    let rafId = 0;
    let timeoutId = 0;
    let lastMs = startMs;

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
      const cycle = elapsed % 5.4;

      // Coach Sachio hands over $1 (0s - 1.9s), then Champion lifts Trophy high (1.9s - 5.4s)!
      if (cycle < 1.9) {
        const p = cycle / 1.9;
        // Coach Sachio steps toward Champion & extends $1 bill
        sachioRig.tPos.set(THREE.MathUtils.lerp(-1.6, -0.55, Math.min(1, p * 1.4)), 0, 0.2);
        sachioRig.tYaw = 0; // facing right toward Champion
        sachioRig.tRArmZ = 1.42;
        sachioRig.tLArmZ = -0.25;
        sachioRig.tTorsoZ = -0.08;

        // Champion faces Coach Sachio and reaches to accept the $1
        champRig.tPos.set(0.75, 0, 0);
        champRig.tYaw = Math.PI;
        champRig.tLArmZ = p > 0.35 ? 1.1 : 0.2;
        champRig.tRArmZ = p > 0.35 ? 0.9 : 0.2;
        champRig.tLKneeZ = 0;
        champRig.tRKneeZ = 0;

        // $1 bill glides from Sachio's hand to Champion's hand
        const handProgress = THREE.MathUtils.smoothstep(p, 0.25, 0.85);
        dollarProp.group.position.set(
          THREE.MathUtils.lerp(-0.15, 0.42, handProgress),
          1.45 + Math.sin(handProgress * Math.PI) * 0.28,
          0.36
        );
        dollarProp.group.rotation.set(0, Math.sin(elapsed * 4) * 0.22, Math.sin(elapsed * 5) * 0.1);

        // Trophy rests gleaming right beside Champion before the big lift
        trophy.position.set(0.75, 0.88 + Math.sin(elapsed * 3) * 0.04, -0.58);
        trophy.rotation.y = elapsed * 1.5;

        _camPos.set(-0.05, 2.15, 4.9);
        _camLook.set(0.15, 1.35, 0.05);
      } else {
        const p = (cycle - 1.9) / 3.5;
        const hop = Math.abs(Math.sin(p * Math.PI * 2)) * 0.36;

        // Champion turns forward toward the crowd and LIFTS THE TROPHY overhead!
        champRig.tPos.set(0.55, hop, 0);
        champRig.tYaw = -Math.PI / 2 + Math.sin(p * Math.PI * 2) * 0.35;
        champRig.tLArmZ = 2.88;
        champRig.tRArmZ = 2.88;
        champRig.tLElbowZ = 0.35;
        champRig.tRElbowZ = 0.35;
        champRig.tLKneeZ = hop > 0.15 ? -0.35 : 0;
        champRig.tRKneeZ = hop > 0.15 ? -0.35 : 0;

        // Trophy rides high in Champion's lifted hands!
        trophy.position.set(
          champRig.root.position.x,
          champRig.root.position.y + 2.16,
          champRig.root.position.z
        );
        trophy.rotation.y = elapsed * 2.2;

        // Coach Sachio steps back proudly and cheers with clipboard
        sachioRig.tPos.set(-1.15, 0, 0.25);
        sachioRig.tYaw = -0.45;
        sachioRig.tRArmZ = 2.1 + Math.sin(elapsed * 10) * 0.35;
        sachioRig.tLArmZ = 0.6;
        sachioRig.tTorsoZ = 0;

        // Paid $1 bill orbits/floats proudly beside Champion's shoulder!
        dollarProp.group.position.set(
          1.35,
          1.75 + Math.sin(elapsed * 4.5) * 0.12,
          0.45
        );
        dollarProp.group.rotation.set(0, Math.sin(elapsed * 2.5) * 0.25, 0.08);

        _camPos.set(0.0, 2.6, 5.4);
        _camLook.set(0.15, 1.65, 0);
      }

      applyRigKinematics(champRig, 14, dt);
      applyRigKinematics(sachioRig, 12, dt);

      // Crowd cheering bounce
      for (let i = 0; i < stadium.crowdBasePos.length; i++) {
        const b = stadium.crowdBasePos[i];
        const bounce = Math.abs(Math.sin(elapsed * 7 + b.phase)) * 0.18;
        _dummy.position.set(b.x, b.y + bounce, b.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.updateMatrix();
        stadium.crowdMesh.setMatrixAt(i, _dummy.matrix);
      }
      stadium.crowdMesh.instanceMatrix.needsUpdate = true;

      // Confetti rain update
      for (let i = 0; i < confettiCount; i++) {
        const c = confettiData[i];
        const y = 5.4 - ((elapsed * c.speed + c.yOffset) % 5.4);
        _dummy.position.set(c.x + Math.sin(elapsed * 2 + i) * 0.16, y, c.z);
        _dummy.rotation.set(elapsed * c.spin, elapsed * c.spin * 0.7, i);
        _dummy.updateMatrix();
        confettiMesh.setMatrixAt(i, _dummy.matrix);
      }
      confettiMesh.instanceMatrix.needsUpdate = true;

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPos.x, 4.5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPos.y, 4.5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPos.z, 4.5, dt);
      _camLookCur.x = THREE.MathUtils.damp(_camLookCur.x, _camLook.x, 4.8, dt);
      _camLookCur.y = THREE.MathUtils.damp(_camLookCur.y, _camLook.y, 4.8, dt);
      _camLookCur.z = THREE.MathUtils.damp(_camLookCur.z, _camLook.z, 4.8, dt);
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
      dollarProp.texture.dispose();
      leftHoop.shotClockTex.dispose();
      rightHoop.shotClockTex.dispose();
      champRig.nameTexture.dispose();
      sachioRig.nameTexture.dispose();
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
  }, [winnerName, winnerMaestro]);

  return (
    <div
      ref={mountRef}
      className="w-full h-[240px] sm:h-[290px] rounded-xl overflow-hidden border border-amber-500/40 bg-[#060a13]"
      aria-label="Championship Trophy and Coach Sachio $1 Payout Ceremony"
    />
  );
};
