import React, { useEffect, useRef } from 'react';
import {
  CourtAnimationEvent,
  Difficulty,
  DIFFICULTY_CONFIG,
  GameMode,
  MAESTRO_CLASSES,
  MaestroClass,
  PlayerTeam,
} from '../types/game';

interface CourtCanvasProps {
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
  courtAdvantage: number; // 0 = perimeter, 1 = mid-range, 2 = paint
  animationEvent: CourtAnimationEvent | null;
  paused: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  color: string;
}

interface TrailDot {
  x: number;
  y: number;
  life: number;
  size: number;
  color: string;
}

const LOGICAL_W = 1000;
const LOGICAL_H = 520;

const HOOP_Y = 178;
const HOOP_LEFT_X = 130;
const BACKBOARD_LEFT_X = 96;
const HOOP_RIGHT_X = 870;
const BACKBOARD_RIGHT_X = 894;

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const CourtCanvas: React.FC<CourtCanvasProps> = ({
  possession,
  gameMode,
  difficulty,
  player1Name,
  player2Name,
  player1Maestro,
  opponentMaestro,
  player1Score,
  opponentScore,
  timeLeftSeconds,
  courtAdvantage,
  animationEvent,
  paused,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animStateRef = useRef<{
    activeEvent: CourtAnimationEvent | null;
    startTime: number;
    leftNetRipple: number;
    rightNetRipple: number;
    leftRimShake: number;
    rightRimShake: number;
    cameraShake: number;
    particles: Particle[];
    shockwaves: Shockwave[];
    ballTrail: TrailDot[];
    lastEventId: number;
    burstFired: boolean;
  }>({
    activeEvent: null,
    startTime: 0,
    leftNetRipple: 0,
    rightNetRipple: 0,
    leftRimShake: 0,
    rightRimShake: 0,
    cameraShake: 0,
    particles: [],
    shockwaves: [],
    ballTrail: [],
    lastEventId: -1,
    burstFired: false,
  });

  useEffect(() => {
    if (!animationEvent) {
      animStateRef.current.activeEvent = null;
      animStateRef.current.ballTrail = [];
      return;
    }
    if (animationEvent.id !== animStateRef.current.lastEventId) {
      animStateRef.current.activeEvent = animationEvent;
      animStateRef.current.startTime = performance.now();
      animStateRef.current.lastEventId = animationEvent.id;
      animStateRef.current.burstFired = false;
      animStateRef.current.ballTrail = [];
      if (animationEvent.isReplay) {
        animStateRef.current.particles = [];
        animStateRef.current.shockwaves = [];
      }
    }
  }, [animationEvent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const spawnBurst = (x: number, y: number, colors: string[], count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const speed = 2.0 + Math.random() * 5.2;
        animStateRef.current.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.0,
          life: 1,
          maxLife: 0.75 + Math.random() * 0.45,
          color: colors[i % colors.length],
          size: 3 + Math.random() * 4.5,
        });
      }
    };

    const spawnShockwave = (x: number, y: number, maxRadius: number, color: string) => {
      animStateRef.current.shockwaves.push({
        x,
        y,
        radius: 10,
        maxRadius,
        life: 1,
        color,
      });
    };

    const drawArenaScoreboard = () => {
      const boardW = 410;
      const boardH = 92;
      const bx = (LOGICAL_W - boardW) / 2;
      const by = 12;

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(bx + 55, 0);
      ctx.lineTo(bx + 55, by + 4);
      ctx.moveTo(bx + boardW - 55, 0);
      ctx.lineTo(bx + boardW - 55, by + 4);
      ctx.stroke();

      ctx.fillStyle = '#090E1A';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bx, by, boardW, boardH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(bx + 3, by + 3, boardW - 6, 20, [7, 7, 0, 0]);
      ctx.fill();

      ctx.fillStyle = '#FB923C';
      ctx.font = '800 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        `SHINANO SCOREBOARD  •  ${DIFFICULTY_CONFIG[difficulty].label.toUpperCase()}`,
        LOGICAL_W / 2,
        by + 16
      );

      const p1Label = player1Name.toUpperCase().slice(0, 12);
      ctx.fillStyle = '#172554';
      ctx.beginPath();
      ctx.roundRect(bx + 12, by + 29, 120, 52, 6);
      ctx.fill();
      if (possession === 'PLAYER_1') {
        ctx.strokeStyle = '#3B82F6';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = '#93C5FD';
      ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(p1Label, bx + 72, by + 44);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 30px "JetBrains Mono", monospace';
      ctx.fillText(String(player1Score), bx + 72, by + 74);

      ctx.fillStyle = possession === 'PLAYER_1' ? '#3B82F6' : '#EF4444';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(possession === 'PLAYER_1' ? '◀ POSS' : 'POSS ▶', LOGICAL_W / 2, by + 40);

      ctx.fillStyle = timeLeftSeconds <= 15 ? '#F87171' : '#FBBF24';
      ctx.font = '700 28px "JetBrains Mono", monospace';
      ctx.fillText(formatClock(timeLeftSeconds), LOGICAL_W / 2, by + 71);

      const oppLabel =
        gameMode === 'PRACTICE'
          ? 'TARGET'
          : gameMode === 'TWO_PLAYER'
            ? player2Name.toUpperCase().slice(0, 12)
            : MAESTRO_CLASSES[opponentMaestro].name.toUpperCase().slice(0, 13);
      ctx.fillStyle = gameMode === 'PRACTICE' ? '#1E293B' : '#450A0A';
      ctx.beginPath();
      ctx.roundRect(bx + boardW - 132, by + 29, 120, 52, 6);
      ctx.fill();
      if (possession !== 'PLAYER_1' && gameMode !== 'PRACTICE') {
        ctx.strokeStyle = '#EF4444';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = gameMode === 'PRACTICE' ? '#94A3B8' : '#FCA5A5';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(oppLabel, bx + boardW - 72, by + 44);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 30px "JetBrains Mono", monospace';
      ctx.fillText(
        gameMode === 'PRACTICE' ? '---' : String(opponentScore),
        bx + boardW - 72,
        by + 74
      );
    };

    const drawHoopStructure = (
      side: 'LEFT' | 'RIGHT',
      timeSec: number,
      rimOffsetY: number,
      netRipple: number
    ) => {
      const isLeft = side === 'LEFT';
      const hoopX = isLeft ? HOOP_LEFT_X : HOOP_RIGHT_X;
      const bbX = isLeft ? BACKBOARD_LEFT_X : BACKBOARD_RIGHT_X;
      const poleX = isLeft ? 54 : 946;
      const bbArmX = isLeft ? bbX + 4 : bbX + 6;

      ctx.fillStyle = '#1E293B';
      ctx.fillRect(poleX - 14, 260, 28, 84);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(poleX - 20, 326, 40, 22);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(poleX, 265);
      ctx.lineTo(poleX, 152);
      ctx.lineTo(bbArmX, 152);
      ctx.stroke();

      ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
      ctx.strokeStyle = '#F8FAFC';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(bbX, 106, 10, 88, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#F97316';
      ctx.fillRect(isLeft ? bbX + 6 : bbX - 1, 144, 5, 34);

      ctx.strokeStyle = '#EA580C';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(hoopX, HOOP_Y + rimOffsetY, 20, 6, 0, Math.PI, Math.PI * 2);
      ctx.stroke();

      const netSway = Math.sin(timeSec * 14) * netRipple * 10;
      const netExpand = netRipple * 6;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.8;
      const topPts = [-18, -11, -4, 4, 11, 18];
      const botPts = [-10, -6, -2, 2, 6, 10];
      for (let i = 0; i < topPts.length; i++) {
        ctx.beginPath();
        ctx.moveTo(hoopX + topPts[i], HOOP_Y + 2 + rimOffsetY);
        ctx.quadraticCurveTo(
          hoopX + topPts[i] * 0.75 + netSway * 0.6,
          HOOP_Y + 20 + rimOffsetY,
          hoopX + botPts[i] + netSway + (i < 3 ? -netExpand : netExpand) * 0.4,
          HOOP_Y + 38 + rimOffsetY
        );
        ctx.stroke();
      }
      for (const rowY of [13, 25, 34]) {
        const w = lerp(17, 10, rowY / 38) + netExpand * 0.3;
        ctx.beginPath();
        ctx.moveTo(hoopX - w + netSway * (rowY / 38), HOOP_Y + rowY + rimOffsetY);
        ctx.lineTo(hoopX + w + netSway * (rowY / 38), HOOP_Y + rowY + rimOffsetY);
        ctx.stroke();
      }
    };

    const drawFrontRim = (hoopX: number, rimOffsetY: number) => {
      ctx.strokeStyle = '#F97316';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.ellipse(hoopX, HOOP_Y + rimOffsetY, 20, 6, 0, 0, Math.PI);
      ctx.stroke();
    };

    const drawCourt = (
      timeSec: number,
      leftRimOffsetY: number,
      rightRimOffsetY: number,
      leftNetRipple: number,
      rightNetRipple: number
    ) => {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 185);
      skyGrad.addColorStop(0, '#090F1E');
      skyGrad.addColorStop(1, '#162038');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, LOGICAL_W, 185);

      for (const sx of [180, 500, 820]) {
        const spot = ctx.createRadialGradient(sx, 10, 5, sx, 130, 180);
        spot.addColorStop(0, 'rgba(255, 245, 220, 0.12)');
        spot.addColorStop(1, 'rgba(255, 245, 220, 0)');
        ctx.fillStyle = spot;
        ctx.fillRect(sx - 180, 0, 360, 190);
      }

      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 118, LOGICAL_W, 64);
      for (let row = 0; row < 2; row++) {
        const baseY = 128 + row * 20;
        for (let cx = 24; cx < LOGICAL_W - 20; cx += 34) {
          const bob = Math.sin(timeSec * 2.2 + cx * 0.05 + row) * 1.5;
          ctx.fillStyle = row === 0 ? '#27354F' : '#334155';
          ctx.beginPath();
          ctx.arc(cx + row * 14, baseY + bob, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.roundRect(cx + row * 14 - 10, baseY + 8 + bob, 20, 14, 5);
          ctx.fill();
        }
      }

      drawArenaScoreboard();

      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 158, LOGICAL_W, 24);
      ctx.fillStyle = '#EA580C';
      ctx.fillRect(0, 158, LOGICAL_W, 3);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '700 11px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SHINANO  •  THREE MAESTROS ARENA', LOGICAL_W / 2, 174);

      const topY = 182;
      const botY = 498;
      const topLeftX = 55;
      const topRightX = 945;
      const botLeftX = 12;
      const botRightX = 988;

      ctx.fillStyle = '#0B1324';
      ctx.fillRect(0, topY, LOGICAL_W, LOGICAL_H - topY);

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(topLeftX, topY);
      ctx.lineTo(topRightX, topY);
      ctx.lineTo(botRightX, botY);
      ctx.lineTo(botLeftX, botY);
      ctx.closePath();
      ctx.clip();

      const floorGrad = ctx.createLinearGradient(0, topY, 0, botY);
      floorGrad.addColorStop(0, '#C98944');
      floorGrad.addColorStop(0.5, '#DC9F59');
      floorGrad.addColorStop(1, '#BA7A36');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, topY, LOGICAL_W, botY - topY);

      const plankRows = 14;
      for (let r = 0; r < plankRows; r++) {
        const y0 = topY + ((botY - topY) * r) / plankRows;
        const y1 = topY + ((botY - topY) * (r + 1)) / plankRows;
        ctx.fillStyle = r % 2 === 0 ? 'rgba(255, 240, 210, 0.06)' : 'rgba(90, 45, 10, 0.06)';
        ctx.fillRect(0, y0, LOGICAL_W, y1 - y0);
        ctx.strokeStyle = 'rgba(110, 58, 18, 0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, y0);
        ctx.lineTo(LOGICAL_W, y0);
        ctx.stroke();

        const offset = (r % 3) * 45;
        for (let px = offset; px < LOGICAL_W; px += 120) {
          ctx.beginPath();
          ctx.moveTo(px, y0);
          ctx.lineTo(px, y1);
          ctx.stroke();
        }
      }

      // LEFT PAINTED KEY
      ctx.fillStyle = 'rgba(185, 28, 28, 0.82)';
      ctx.beginPath();
      ctx.moveTo(78, 276);
      ctx.lineTo(275, 276);
      ctx.lineTo(286, 398);
      ctx.lineTo(62, 398);
      ctx.closePath();
      ctx.fill();

      // RIGHT PAINTED KEY
      ctx.fillStyle = 'rgba(29, 78, 216, 0.85)';
      ctx.beginPath();
      ctx.moveTo(725, 276);
      ctx.lineTo(922, 276);
      ctx.lineTo(938, 398);
      ctx.lineTo(714, 398);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 3;

      // Left markings
      ctx.beginPath();
      ctx.moveTo(78, 276);
      ctx.lineTo(275, 276);
      ctx.lineTo(286, 398);
      ctx.lineTo(62, 398);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(280, 337, 22, 61, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.ellipse(280, 337, 22, 61, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.ellipse(135, 337, 22, 34, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(96, 206);
      ctx.lineTo(185, 206);
      ctx.bezierCurveTo(370, 215, 385, 460, 180, 468);
      ctx.lineTo(48, 468);
      ctx.stroke();

      // Right markings
      ctx.beginPath();
      ctx.moveTo(922, 276);
      ctx.lineTo(725, 276);
      ctx.lineTo(714, 398);
      ctx.lineTo(938, 398);
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(720, 337, 22, 61, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();
      ctx.save();
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.ellipse(720, 337, 22, 61, 0, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.stroke();
      ctx.restore();

      ctx.beginPath();
      ctx.ellipse(865, 337, 22, 34, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(904, 206);
      ctx.lineTo(815, 206);
      ctx.bezierCurveTo(630, 215, 615, 460, 820, 468);
      ctx.lineTo(952, 468);
      ctx.stroke();

      // Center court
      ctx.beginPath();
      ctx.moveTo(500, topY);
      ctx.lineTo(500, botY);
      ctx.stroke();

      ctx.fillStyle = 'rgba(234, 88, 12, 0.24)';
      ctx.beginPath();
      ctx.ellipse(500, 337, 36, 70, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.ellipse(500, 337, 13, 25, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(topLeftX + 2, topY + 2);
      ctx.lineTo(topRightX - 2, topY + 2);
      ctx.lineTo(botRightX - 2, botY - 2);
      ctx.lineTo(botLeftX + 2, botY - 2);
      ctx.closePath();
      ctx.stroke();

      ctx.restore();

      drawHoopStructure('LEFT', timeSec, leftRimOffsetY, leftNetRipple);
      drawHoopStructure('RIGHT', timeSec, rightRimOffsetY, rightNetRipple);
    };

    const drawPlayer = (
      x: number,
      y: number,
      jumpY: number,
      jerseyColor: string,
      accentColor: string,
      numberText: string,
      facingRight: boolean,
      pose: 'IDLE' | 'SHOOT' | 'DUNK' | 'DEFEND' | 'RUN' | 'BLOCK',
      timeSec: number,
      label?: string,
      auraColor?: string,
      alpha = 1,
      showSuperAura = false
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const dir = facingRight ? 1 : -1;
      const py = y - jumpY;

      // Ground shadow + Maestro / Super floor aura
      const shadowScale = Math.max(0.45, 1 - jumpY / 160);
      if (showSuperAura || auraColor) {
        const pulse = 1 + Math.sin(timeSec * 10) * 0.12;
        ctx.strokeStyle = showSuperAura ? '#FACC15' : auraColor!;
        ctx.lineWidth = showSuperAura ? 3 : 2;
        ctx.beginPath();
        ctx.ellipse(x, y + 4, 28 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.beginPath();
      ctx.ellipse(x, y + 4, 22 * shadowScale, 7 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      const stride = pose === 'RUN' ? Math.sin(timeSec * 16) * 8 : 0;
      const crouch = pose === 'DEFEND' ? 5 : 0;

      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x - 6, py - 24 + crouch);
      ctx.lineTo(x - 8 - stride, py - 4);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + 6, py - 24 + crouch);
      ctx.lineTo(x + 8 + stride, py - 4);
      ctx.stroke();

      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.roundRect(x - 13 - stride, py - 6, 12, 6, 2);
      ctx.roundRect(x + 3 + stride, py - 6, 12, 6, 2);
      ctx.fill();

      ctx.fillStyle = jerseyColor;
      ctx.beginPath();
      ctx.roundRect(x - 13, py - 38 + crouch, 26, 16, 4);
      ctx.fill();

      ctx.fillStyle = jerseyColor;
      ctx.beginPath();
      ctx.roundRect(x - 14, py - 68 + crouch, 28, 32, 6);
      ctx.fill();

      // Jersey text visibility on light White Snipe jersey
      const isLightJersey = jerseyColor.toUpperCase() === '#E2E8F0';
      ctx.fillStyle = accentColor;
      ctx.fillRect(x - 14, py - 68 + crouch, 28, 4);
      ctx.fillStyle = isLightJersey ? '#0F172A' : '#FFFFFF';
      ctx.font = '800 13px "Barlow Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(numberText, x, py - 47 + crouch);

      ctx.strokeStyle = '#E2A376';
      ctx.lineWidth = 6;
      if (pose === 'SHOOT') {
        ctx.beginPath();
        ctx.moveTo(x + dir * 10, py - 62);
        ctx.lineTo(x + dir * 18, py - 88);
        ctx.stroke();
      } else if (pose === 'DUNK' || pose === 'BLOCK') {
        ctx.beginPath();
        ctx.moveTo(x + dir * 10, py - 62);
        ctx.lineTo(x + dir * 20, py - 98);
        ctx.moveTo(x - dir * 8, py - 60);
        ctx.lineTo(x - dir * 16, py - 82);
        ctx.stroke();
      } else if (pose === 'DEFEND') {
        const wave = Math.sin(timeSec * 8) * 3;
        ctx.beginPath();
        ctx.moveTo(x - 13, py - 58 + crouch);
        ctx.lineTo(x - 24, py - 70 + wave);
        ctx.moveTo(x + 13, py - 58 + crouch);
        ctx.lineTo(x + 24, py - 70 - wave);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(x + dir * 11, py - 60);
        ctx.lineTo(x + dir * 19, py - 44);
        ctx.stroke();
      }

      ctx.fillStyle = '#E2A376';
      ctx.beginPath();
      ctx.arc(x, py - 80 + crouch, 12, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.arc(x, py - 83 + crouch, 12, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accentColor;
      ctx.fillRect(x - 12, py - 85 + crouch, 24, 4);

      if (label) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.86)';
        ctx.beginPath();
        ctx.roundRect(x - 32, py - 109 + crouch, 64, 17, 4);
        ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(label, x, py - 97 + crouch);
      }

      ctx.restore();
    };

    const drawSniperReticle = (x: number, y: number, timeSec: number) => {
      ctx.save();
      const pulse = 1 + Math.sin(timeSec * 15) * 0.15;
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 22 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - 30, y);
      ctx.lineTo(x - 12, y);
      ctx.moveTo(x + 12, y);
      ctx.lineTo(x + 30, y);
      ctx.moveTo(x, y - 30);
      ctx.lineTo(x, y - 12);
      ctx.moveTo(x, y + 12);
      ctx.lineTo(x, y + 30);
      ctx.stroke();
      ctx.restore();
    };

    const drawBasketball = (
      x: number,
      y: number,
      groundY: number,
      spin: number,
      isSuper = false,
      radius = 12
    ) => {
      const height = Math.max(0, groundY - y);
      const sScale = Math.max(0.3, 1 - height / 260);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.beginPath();
      ctx.ellipse(x, groundY + 2, radius * sScale, radius * 0.35 * sScale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isSuper) {
        const glow = ctx.createRadialGradient(x, y, 4, x, y, radius * 2.4);
        glow.addColorStop(0, 'rgba(250, 204, 21, 0.85)');
        glow.addColorStop(0.5, 'rgba(249, 115, 22, 0.45)');
        glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(spin);

      const ballGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, radius);
      if (isSuper) {
        ballGrad.addColorStop(0, '#FEF08A');
        ballGrad.addColorStop(0.55, '#F97316');
        ballGrad.addColorStop(1, '#DC2626');
      } else {
        ballGrad.addColorStop(0, '#FB923C');
        ballGrad.addColorStop(0.7, '#EA580C');
        ballGrad.addColorStop(1, '#9A3412');
      }
      ctx.fillStyle = ballGrad;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#431407';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-radius, 0);
      ctx.lineTo(radius, 0);
      ctx.moveTo(0, -radius);
      ctx.lineTo(0, radius);
      ctx.stroke();

      ctx.restore();
    };

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;

      const dpr = window.devicePixelRatio || 1;
      const targetW = LOGICAL_W * dpr;
      const targetH = LOGICAL_H * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const st = animStateRef.current;
      if (!paused) {
        st.leftNetRipple = Math.max(0, st.leftNetRipple - dt * 1.4);
        st.rightNetRipple = Math.max(0, st.rightNetRipple - dt * 1.4);
        st.leftRimShake = Math.max(0, st.leftRimShake - dt * 2.5);
        st.rightRimShake = Math.max(0, st.rightRimShake - dt * 2.5);
        st.cameraShake = Math.max(0, st.cameraShake - dt * 2.8);
        st.particles = st.particles.filter((p) => {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.16;
          p.life -= dt / p.maxLife;
          return p.life > 0;
        });
        st.shockwaves = st.shockwaves.filter((sw) => {
          sw.radius = lerp(sw.radius, sw.maxRadius, dt * 8);
          sw.life -= dt * 1.7;
          return sw.life > 0;
        });
        st.ballTrail = st.ballTrail.filter((t) => {
          t.life -= dt * 2.8;
          return t.life > 0;
        });
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      // Compute Replay Broadcast Camera Zoom & Pan (world transform)
      const isReplay = Boolean(st.activeEvent?.isReplay);
      const replayElapsed = isReplay && st.activeEvent ? (now - st.startTime) / 1000 : 0;
      const replayDuration = st.activeEvent?.move === 'SUPER_SHOOT' ? 2.6 : 2.35;
      const replayP = isReplay ? Math.min(1, replayElapsed / replayDuration) : 0;

      const activeTeam = st.activeEvent ? st.activeEvent.actor : possession;
      const attackingRight = activeTeam === 'PLAYER_1';
      const dir = attackingRight ? 1 : -1;
      const targetHoopX = attackingRight ? HOOP_RIGHT_X : HOOP_LEFT_X;
      const targetBackboardFaceX = attackingRight ? BACKBOARD_RIGHT_X : BACKBOARD_LEFT_X + 10;

      const effectiveAdv = st.activeEvent?.courtAdvantage ?? courtAdvantage;
      const advOffsetsFromCenter = [20, 145, 255];
      const advDist = advOffsetsFromCenter[Math.min(2, Math.max(0, effectiveAdv))];
      const baseOffX = 500 + dir * advDist;
      const baseOffY = 345;
      const baseDefX = 500 + dir * Math.min(345, advDist + 76);
      const baseDefY = 335;
      const teammateX = 500 + dir * (effectiveAdv === 0 ? 175 : 85);
      const teammateY = 432;

      ctx.save();
      if (isReplay) {
        const zoomBell = Math.sin(Math.min(1, replayP * 1.05) * Math.PI);
        const zoom = 1 + zoomBell * 0.34;
        const focusStartX = lerp(baseOffX, targetHoopX, 0.3);
        const focusEndX = targetHoopX - dir * 25;
        const focusX = lerp(focusStartX, focusEndX, easeInOutQuad(Math.min(1, replayP * 1.15)));
        const focusY = lerp(290, HOOP_Y + 35, easeInOutQuad(Math.min(1, replayP * 1.15)));

        const halfW = LOGICAL_W / (2 * zoom);
        const halfH = LOGICAL_H / (2 * zoom);
        const clampedX = Math.max(halfW, Math.min(LOGICAL_W - halfW, focusX));
        const clampedY = Math.max(halfH, Math.min(LOGICAL_H - halfH, focusY));

        ctx.translate(LOGICAL_W / 2, LOGICAL_H / 2);
        ctx.scale(zoom, zoom);
        ctx.translate(-clampedX, -clampedY);
      } else if (st.cameraShake > 0.01) {
        const sx = (Math.random() - 0.5) * st.cameraShake * 8;
        const sy = (Math.random() - 0.5) * st.cameraShake * 8;
        ctx.translate(sx, sy);
      }

      const leftRimOffsetY = Math.sin(timeSec * 45) * st.leftRimShake * 5;
      const rightRimOffsetY = Math.sin(timeSec * 45) * st.rightRimShake * 5;

      drawCourt(timeSec, leftRimOffsetY, rightRimOffsetY, st.leftNetRipple, st.rightNetRipple);

      const isHomeTeam = activeTeam === 'PLAYER_1';
      const offMaestro = isHomeTeam ? player1Maestro : opponentMaestro;
      const defMaestro = isHomeTeam ? opponentMaestro : player1Maestro;

      const offMDef = MAESTRO_CLASSES[offMaestro];
      const defMDef = MAESTRO_CLASSES[defMaestro];

      const offJersey = isHomeTeam ? offMDef.jerseyColor : '#DC2626';
      const offAccent = isHomeTeam ? offMDef.accentColor : '#F8FAFC';
      const offNum = isHomeTeam ? '23' : '11';

      const p1Tag = player1Name.toUpperCase().slice(0, 10);
      const p2Tag = player2Name.toUpperCase().slice(0, 10);
      const offLabel =
        activeTeam === 'PLAYER_1'
          ? p1Tag
          : activeTeam === 'AI'
            ? offMDef.name.split(' ')[0].toUpperCase()
            : p2Tag;

      const defJersey = isHomeTeam ? '#DC2626' : defMDef.jerseyColor;
      const defAccent = isHomeTeam ? '#F8FAFC' : defMDef.accentColor;
      const defNum = isHomeTeam ? '11' : '23';
      const defLabel =
        gameMode === 'PRACTICE'
          ? 'DEFENDER'
          : isHomeTeam
            ? gameMode === 'TWO_PLAYER'
              ? p2Tag
              : defMDef.name.split(' ')[0].toUpperCase()
            : p1Tag;

      let offX = baseOffX;
      let offY = baseOffY;
      let offJump = 0;
      let offPose: 'IDLE' | 'SHOOT' | 'DUNK' | 'DEFEND' | 'RUN' | 'BLOCK' = 'IDLE';

      let defX = baseDefX;
      let defY = baseDefY;
      let defJump = 0;
      let defPose: 'IDLE' | 'SHOOT' | 'DUNK' | 'DEFEND' | 'RUN' | 'BLOCK' = 'DEFEND';

      let mateX = teammateX;
      let mateY = teammateY;
      let matePose: 'IDLE' | 'SHOOT' | 'DUNK' | 'DEFEND' | 'RUN' | 'BLOCK' = 'IDLE';

      const dribbleBounce = Math.abs(Math.sin(timeSec * 6.5)) * 22;
      let ballX = offX + dir * 20;
      let ballY = offY - 22 - (22 - dribbleBounce);
      let ballGroundY = offY;
      let ballSpin = timeSec * 2;
      let drawBallBehindRim = false;
      let isSuperBall = false;
      let showSniperTarget = false;
      let showShadowGhosts = false;
      let showSuperAura = false;

      if (st.activeEvent) {
        const elapsed = (now - st.startTime) / 1000;
        const duration = st.activeEvent.isReplay
          ? st.activeEvent.move === 'SUPER_SHOOT'
            ? 2.6
            : 2.35
          : st.activeEvent.move === 'SUPER_SHOOT'
            ? 1.65
            : 1.45;
        const p = Math.min(1, elapsed / duration);
        const ev = st.activeEvent;

        const triggerNetRipple = (val: number) => {
          if (attackingRight) st.rightNetRipple = val;
          else st.leftNetRipple = val;
        };

        const triggerRimShake = (val: number) => {
          if (attackingRight) st.rightRimShake = val;
          else st.leftRimShake = val;
        };

        if (ev.maestroClass === 'BEHIND_SHADOW') {
          showShadowGhosts = true;
        }

        if (elapsed > duration + 0.35) {
          st.activeEvent = null;
        } else if (ev.success) {
          if (ev.move === 'SUPER_SHOOT') {
            isSuperBall = true;
            showSuperAura = true;
            const startX = attackingRight ? 425 : 575;
            const startY = 345;
            offX = startX;
            offY = startY;

            // Dramatic arena spotlight dim during Shinano Super Shoot
            ctx.fillStyle = `rgba(9, 14, 26, ${p < 0.78 ? 0.34 : 0.1})`;
            ctx.fillRect(0, 182, LOGICAL_W, LOGICAL_H - 182);

            if (p < 0.28) {
              const t = p / 0.28;
              offJump = Math.sin(t * Math.PI * 0.5) * 44;
              offPose = 'SHOOT';
              ballX = offX + dir * 18;
              ballY = offY - offJump - 92;
              if (ev.maestroClass === 'WHITE_SNIPE') {
                showSniperTarget = true;
              }
            } else {
              const t = (p - 0.28) / 0.72;
              offJump = Math.max(0, (1 - t * 2.2) * 44);
              offPose = t < 0.35 ? 'SHOOT' : 'IDLE';
              defJump = Math.sin(Math.min(1, t * 2) * Math.PI) * 38;

              if (t < 0.74) {
                const airT = t / 0.74;
                ballX = lerp(startX + dir * 18, targetHoopX, airT);
                const linearY = lerp(startY - 102, HOOP_Y - 4, airT);
                const arcLift = Math.sin(airT * Math.PI) * (linearY - 28);
                ballY = linearY - arcLift;
                ballGroundY = lerp(startY, 340, airT);
                ballSpin = airT * 18 * dir;

                // Fiery meteor comet trail
                st.ballTrail.push({
                  x: ballX,
                  y: ballY,
                  life: 1,
                  size: 13 - airT * 4,
                  color: airT % 0.12 < 0.06 ? '#FEF08A' : '#F97316',
                });
              } else {
                const dropT = (t - 0.74) / 0.26;
                drawBallBehindRim = true;
                ballX = targetHoopX;
                ballY = lerp(HOOP_Y, HOOP_Y + 80, easeOutCubic(dropT));
                ballGroundY = 340;
                if (!st.burstFired) {
                  st.burstFired = true;
                  st.cameraShake = 0.85;
                  triggerRimShake(0.8);
                  triggerNetRipple(1.4);
                  spawnShockwave(targetHoopX, HOOP_Y + 8, 95, '#FACC15');
                  spawnShockwave(targetHoopX, HOOP_Y + 8, 65, '#F97316');
                  spawnBurst(
                    targetHoopX,
                    HOOP_Y + 10,
                    ['#FEF08A', '#F97316', '#EF4444', '#38BDF8', '#FFFFFF'],
                    34
                  );
                }
              }
            }
          } else if (ev.move === 'BLOCK') {
            // Super Cool Block Animation:
            // Opponent (def) launches shot toward our hoop, our hero (off) leaps sky-high & swats it mid-air!
            const shooterX = baseDefX;
            const shooterY = baseDefY;
            const blockerStartX = baseOffX;
            const blockerJumpX = targetHoopX - dir * 88;
            const interceptX = targetHoopX - dir * 56;
            const interceptY = 178;

            defX = shooterX;
            defY = shooterY;

            if (p < 0.44) {
              const t = p / 0.44;
              defJump = Math.sin(t * Math.PI * 0.75) * 34;
              defPose = 'SHOOT';
              offX = lerp(blockerStartX, blockerJumpX, easeInOutQuad(t));
              offY = lerp(baseOffY, 318, t);
              offJump = t > 0.3 ? ((t - 0.3) / 0.7) * 96 : 0;
              offPose = t > 0.35 ? 'BLOCK' : 'RUN';
              ballX = lerp(shooterX + dir * 10, interceptX, t);
              ballY = lerp(shooterY - 82, interceptY, t) - Math.sin(t * Math.PI) * 36;
              ballGroundY = lerp(shooterY, 325, t);
            } else {
              const t = (p - 0.44) / 0.56;
              offX = blockerJumpX;
              offY = 318;
              offJump = lerp(96, 0, easeInOutQuad(t));
              offPose = t < 0.45 ? 'BLOCK' : 'IDLE';
              defJump = 0;
              defPose = 'IDLE';

              // Ricochet ball backward across court
              ballX = lerp(interceptX, interceptX - dir * 240, easeOutCubic(t));
              ballY = lerp(interceptY, 345, t * t) - Math.sin(t * Math.PI) * 55;
              ballGroundY = 345;
              ballSpin = -dir * t * 14;

              if (!st.burstFired) {
                st.burstFired = true;
                st.cameraShake = 0.9;
                spawnShockwave(interceptX, interceptY, 85, '#38BDF8');
                spawnShockwave(interceptX, interceptY, 55, '#FACC15');
                spawnBurst(
                  interceptX,
                  interceptY,
                  ['#38BDF8', '#FACC15', '#EF4444', '#FFFFFF'],
                  24
                );
              }
            }
          } else if (ev.move === 'SHOOT' || ev.move === 'THREE_POINT' || ev.move === 'FREE_THROW') {
            const threePtX = attackingRight ? 540 : 460;
            const freeThrowX = attackingRight ? 720 : 280;
            const startX =
              ev.move === 'THREE_POINT'
                ? threePtX
                : ev.move === 'FREE_THROW'
                  ? freeThrowX
                  : baseOffX;
            const startY =
              ev.move === 'THREE_POINT' ? 355 : ev.move === 'FREE_THROW' ? 337 : baseOffY;
            offX = startX;
            offY = startY;

            if (ev.maestroClass === 'WHITE_SNIPE' && p < 0.55) {
              showSniperTarget = true;
            }

            if (p < 0.25) {
              const t = p / 0.25;
              offJump = Math.sin(t * Math.PI * 0.5) * 28;
              offPose = 'SHOOT';
              ballX = offX + dir * 18;
              ballY = offY - offJump - 86;
            } else {
              const t = (p - 0.25) / 0.75;
              offJump = Math.max(0, (1 - t * 2.5) * 28);
              offPose = t < 0.4 ? 'SHOOT' : 'IDLE';
              defJump = Math.sin(Math.min(1, t * 2) * Math.PI) * 32;

              if (t < 0.72) {
                const airT = t / 0.72;
                const peak = ev.move === 'THREE_POINT' ? 42 : 72;
                ballX = lerp(startX + dir * 18, targetHoopX, airT);
                const linearY = lerp(startY - 96, HOOP_Y - 4, airT);
                const arcLift = Math.sin(airT * Math.PI) * (linearY - peak);
                ballY = linearY - arcLift;
                ballGroundY = lerp(startY, 340, airT);
                ballSpin = airT * 10 * dir;

                if (ev.maestroClass === 'WHITE_SNIPE') {
                  st.ballTrail.push({
                    x: ballX,
                    y: ballY,
                    life: 0.9,
                    size: 7,
                    color: '#38BDF8',
                  });
                }
              } else {
                const dropT = (t - 0.72) / 0.28;
                drawBallBehindRim = true;
                ballX = targetHoopX;
                ballY = lerp(HOOP_Y, HOOP_Y + 75, easeOutCubic(dropT));
                ballGroundY = 340;
                if (!st.burstFired) {
                  st.burstFired = true;
                  triggerNetRipple(1);
                  if (ev.move === 'THREE_POINT') {
                    spawnShockwave(targetHoopX, HOOP_Y + 8, 65, '#38BDF8');
                  }
                  spawnBurst(
                    targetHoopX,
                    HOOP_Y + 12,
                    ev.move === 'THREE_POINT'
                      ? ['#FACC15', '#F97316', '#FFFFFF']
                      : ['#34D399', '#FACC15', '#FFFFFF'],
                    ev.move === 'THREE_POINT' ? 22 : 14
                  );
                }
              }
            }
          } else if (ev.move === 'LAYUP') {
            const driveTargetX = targetHoopX - dir * 75;
            if (p < 0.45) {
              const t = easeInOutQuad(p / 0.45);
              offX = lerp(baseOffX, driveTargetX, t);
              offY = lerp(baseOffY, 330, t);
              offPose = 'RUN';
              offJump = p > 0.3 ? ((p - 0.3) / 0.15) * 48 : 0;
              ballX = offX + dir * 18;
              ballY = offY - offJump - 45;
            } else {
              const t = (p - 0.45) / 0.55;
              offX = driveTargetX + dir * 10;
              offY = 330;
              offJump = Math.max(0, Math.sin((1 - Math.min(1, t * 1.4)) * Math.PI * 0.5) * 52);
              offPose = t < 0.45 ? 'SHOOT' : 'IDLE';
              const bankX = targetBackboardFaceX - dir * 6;
              if (t < 0.42) {
                const bT = t / 0.42;
                ballX = lerp(offX + dir * 16, bankX, bT);
                ballY = lerp(215, 148, bT);
              } else if (t < 0.72) {
                const rT = (t - 0.42) / 0.3;
                ballX = lerp(bankX, targetHoopX, rT);
                ballY = lerp(148, HOOP_Y, rT);
              } else {
                const dT = (t - 0.72) / 0.28;
                drawBallBehindRim = true;
                ballX = targetHoopX;
                ballY = lerp(HOOP_Y, HOOP_Y + 68, dT);
                if (!st.burstFired) {
                  st.burstFired = true;
                  triggerNetRipple(0.9);
                  spawnBurst(targetHoopX, HOOP_Y + 12, ['#60A5FA', '#FACC15', '#FFFFFF'], 14);
                }
              }
              ballGroundY = 335;
            }
          } else if (ev.move === 'DUNK') {
            const launchX = targetHoopX - dir * 80;
            const rimHangX = targetHoopX - dir * 24;
            if (p < 0.42) {
              const t = easeInOutQuad(p / 0.42);
              offX = lerp(baseOffX, launchX, t);
              offY = lerp(baseOffY, 332, t);
              offPose = 'RUN';
              ballX = offX + dir * 18;
              ballY = offY - 30 - Math.abs(Math.sin(t * Math.PI * 3)) * 18;
            } else if (p < 0.68) {
              const t = (p - 0.42) / 0.26;
              offX = lerp(launchX, rimHangX, t);
              offY = 332;
              offJump = Math.sin(t * Math.PI * 0.5) * 112;
              offPose = 'DUNK';
              ballX = offX + dir * 20;
              ballY = offY - offJump - 88;
              ballGroundY = 335;
            } else {
              const t = (p - 0.68) / 0.32;
              offX = rimHangX;
              offY = 332;
              offJump = lerp(112, 0, easeInOutQuad(t));
              offPose = t < 0.35 ? 'DUNK' : 'IDLE';
              drawBallBehindRim = true;
              ballX = targetHoopX;
              ballY = lerp(HOOP_Y, HOOP_Y + 85, Math.min(1, t * 1.4));
              ballGroundY = 335;
              if (!st.burstFired) {
                st.burstFired = true;
                st.cameraShake = ev.maestroClass === 'CHARGING_BULL' ? 1.0 : 0.7;
                triggerRimShake(1);
                triggerNetRipple(1.25);
                spawnShockwave(
                  targetHoopX,
                  HOOP_Y + 8,
                  ev.maestroClass === 'CHARGING_BULL' ? 95 : 70,
                  '#F97316'
                );
                spawnBurst(
                  targetHoopX,
                  HOOP_Y + 6,
                  ['#F97316', '#FACC15', '#EF4444', '#FFFFFF'],
                  26
                );
              }
            }
          } else if (ev.move === 'DRIBBLE') {
            const t = easeInOutQuad(p);
            const targetX = baseOffX;
            offX = lerp(targetX - dir * 110, targetX, t);
            offY = baseOffY + Math.sin(t * Math.PI) * 28;
            offPose = 'RUN';
            defX = lerp(baseDefX - dir * 40, baseDefX + dir * 25, t);
            ballX = offX + dir * 18;
            ballY = offY - 12 - Math.abs(Math.sin(t * Math.PI * 5)) * 26;
            ballGroundY = offY;
          } else if (ev.move === 'PASS') {
            const t = easeInOutQuad(p);
            matePose = 'RUN';
            ballX = lerp(offX + dir * 16, mateX - dir * 10, t);
            ballY = lerp(offY - 52, mateY - 52, t) - Math.sin(t * Math.PI) * 38;
            ballGroundY = lerp(offY, mateY, t);
            if (p > 0.85 && !st.burstFired) {
              st.burstFired = true;
              spawnBurst(mateX, mateY - 55, ['#38BDF8', '#FFFFFF'], 10);
            }
          } else if (ev.move === 'STEAL') {
            const t = easeInOutQuad(p);
            offX = lerp(baseDefX + dir * 30, baseOffX + dir * 10, t);
            offPose = 'RUN';
            defX = lerp(baseOffX, baseOffX - dir * 40, t);
            defPose = 'IDLE';
            ballX = lerp(baseOffX + dir * 15, offX + dir * 18, t);
            ballY = lerp(310, 295, t) - Math.sin(t * Math.PI) * 25;
            if (p > 0.45 && !st.burstFired) {
              st.burstFired = true;
              spawnShockwave(ballX, ballY, 55, '#10B981');
              spawnBurst(ballX, ballY, ['#10B981', '#FACC15'], 14);
            }
          }
        } else {
          if (
            ev.move === 'SHOOT' ||
            ev.move === 'THREE_POINT' ||
            ev.move === 'SUPER_SHOOT' ||
            ev.move === 'LAYUP' ||
            ev.move === 'DUNK' ||
            ev.move === 'FREE_THROW'
          ) {
            const rimMissX = targetHoopX - dir * 16;
            if (p < 0.55) {
              const t = p / 0.55;
              offPose = 'SHOOT';
              ballX = lerp(offX + dir * 16, rimMissX, t);
              ballY = lerp(offY - 75, HOOP_Y - 4, t) - Math.sin(t * Math.PI) * 55;
            } else {
              const t = (p - 0.55) / 0.45;
              ballX = lerp(rimMissX, targetHoopX - dir * 120, t);
              ballY = lerp(HOOP_Y - 4, 340, t * t);
              if (!st.burstFired) {
                st.burstFired = true;
                triggerRimShake(0.65);
              }
            }
            ballGroundY = 340;
          } else {
            const t = easeOutCubic(p);
            ballX = lerp(offX + dir * 16, defX - dir * 10, t);
            ballY = lerp(offY - 42, defY - 25, t) - Math.abs(Math.sin(t * Math.PI * 2)) * 18;
            ballGroundY = defY;
          }
        }
      }

      if (showSniperTarget) {
        drawSniperReticle(targetHoopX, HOOP_Y, timeSec);
      }

      // Draw ball comet/laser trail
      for (const dot of st.ballTrail) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, dot.life * 0.7);
        ctx.fillStyle = dot.color;
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, dot.size * dot.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Shadow afterimage clones for Behind the Shadow Maestro
      if (showShadowGhosts && offPose !== 'IDLE') {
        drawPlayer(
          offX - dir * 24,
          offY + 2,
          offJump,
          '#312E81',
          '#818CF8',
          offNum,
          attackingRight,
          offPose,
          timeSec,
          undefined,
          undefined,
          0.32
        );
        drawPlayer(
          offX - dir * 46,
          offY + 4,
          offJump * 0.7,
          '#1E1B4B',
          '#6366F1',
          offNum,
          attackingRight,
          offPose,
          timeSec,
          undefined,
          undefined,
          0.16
        );
      }

      // Depth-sorted entities
      const entities = [
        {
          y: mateY,
          draw: () =>
            drawPlayer(
              mateX,
              mateY,
              0,
              offJersey,
              offAccent,
              '7',
              attackingRight,
              matePose,
              timeSec,
              'MATE'
            ),
        },
        {
          y: defY,
          draw: () =>
            drawPlayer(
              defX,
              defY,
              defJump,
              defJersey,
              defAccent,
              defNum,
              !attackingRight,
              defPose,
              timeSec,
              defLabel,
              defMDef.auraColor
            ),
        },
        {
          y: offY,
          draw: () =>
            drawPlayer(
              offX,
              offY,
              offJump,
              offJersey,
              offAccent,
              offNum,
              attackingRight,
              offPose,
              timeSec,
              offLabel,
              offMDef.auraColor,
              1,
              showSuperAura
            ),
        },
      ].sort((a, b) => a.y - b.y);

      if (drawBallBehindRim) {
        drawBasketball(ballX, ballY, ballGroundY, ballSpin, isSuperBall);
        drawFrontRim(HOOP_LEFT_X, leftRimOffsetY);
        drawFrontRim(HOOP_RIGHT_X, rightRimOffsetY);
        entities.forEach((e) => e.draw());
      } else {
        entities.forEach((e) => e.draw());
        drawBasketball(ballX, ballY, ballGroundY, ballSpin, isSuperBall);
        drawFrontRim(HOOP_LEFT_X, leftRimOffsetY);
        drawFrontRim(HOOP_RIGHT_X, rightRimOffsetY);
      }

      // Shockwaves
      for (const sw of st.shockwaves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sw.life);
        ctx.strokeStyle = sw.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Particles
      for (const pt of st.particles) {
        ctx.globalAlpha = Math.max(0, pt.life);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Restore world camera transform before drawing screen-space broadcast overlays
      ctx.restore();

      // Broadcast Instant Replay cinema bars & badge
      if (st.activeEvent?.isReplay) {
        // Cinema letterbox bars
        ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
        ctx.fillRect(0, 0, LOGICAL_W, 24);
        ctx.fillRect(0, LOGICAL_H - 24, LOGICAL_W, 24);

        // Warm broadcast border accent
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.55)';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 24, LOGICAL_W - 2, LOGICAL_H - 48);

        // Top-left INSTANT REPLAY bug
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(18, 34, 248, 32, 6);
        ctx.fill();
        ctx.stroke();

        const blink = Math.sin(timeSec * 8) > 0;
        ctx.fillStyle = blink ? '#EF4444' : '#991B1B';
        ctx.beginPath();
        ctx.arc(34, 50, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#F8FAFC';
        ctx.font = '800 15px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('INSTANT REPLAY  •  0.5x SLOW-MO', 46, 55);
        ctx.restore();

        // Top-right camera angle tag
        ctx.save();
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.beginPath();
        ctx.roundRect(LOGICAL_W - 178, 34, 160, 28, 6);
        ctx.fill();
        ctx.fillStyle = '#FBBF24';
        ctx.font = '700 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('CAM 1 · RIM TRACK', LOGICAL_W - 98, 52);
        ctx.restore();
      }

      // Floating arena play banner
      if (st.activeEvent) {
        const ev = st.activeEvent;
        const bg =
          ev.bannerTone === 'super'
            ? 'rgba(217, 119, 6, 0.96)'
            : ev.bannerTone === 'success'
              ? 'rgba(16, 185, 129, 0.94)'
              : ev.bannerTone === 'error'
                ? 'rgba(220, 38, 38, 0.94)'
                : 'rgba(30, 41, 59, 0.92)';

        const bannerY = ev.isReplay ? LOGICAL_H - 72 : 114;

        ctx.save();
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.roundRect(LOGICAL_W / 2 - 235, bannerY, 470, 38, 8);
        ctx.fill();
        ctx.strokeStyle = ev.bannerTone === 'super' ? '#FEF08A' : 'rgba(255,255,255,0.28)';
        ctx.lineWidth = ev.bannerTone === 'super' ? 2.5 : 1.5;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 19px "Barlow Condensed", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(ev.bannerText, LOGICAL_W / 2, bannerY + 25);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [
    possession,
    gameMode,
    difficulty,
    player1Name,
    player2Name,
    player1Maestro,
    opponentMaestro,
    player1Score,
    opponentScore,
    timeLeftSeconds,
    courtAdvantage,
    paused,
  ]);

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-700/80 bg-[#090F1E] shadow-2xl">
      <canvas
        ref={canvasRef}
        className="block w-full aspect-[1000/520] select-none"
        aria-label="SHINANO Two-Rim Full Court Basketball Arena"
      />
    </div>
  );
};
