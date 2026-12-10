import { useCallback, useEffect, useRef, useState } from 'react';
import { BaldyBattlePanel } from './components/BaldyBattlePanel';
import {
  BaldyBattleVisualState,
  Court3D,
  UfoFlightStatus,
  UfoInputState,
} from './components/Court3D';
import { IntroSequence } from './components/IntroSequence';
import { MathModalPanel } from './components/MathModalPanel';
import { MoveSelector } from './components/MoveSelector';
import { ScoreboardHUD } from './components/ScoreboardHUD';
import {
  DifficultySelectScreen,
  GameOverScreen,
  MainMenu,
  ModeSelectScreen,
  PauseModal,
} from './components/Screens';
import { UfoControlPanel } from './components/UfoControlPanel';
import {
  CoachDirective,
  CourtAnimationEvent,
  Difficulty,
  DIFFICULTY_CONFIG,
  GameMode,
  getMoveDefinition,
  INJURY_CATALOG,
  InjuryState,
  InjuryType,
  MAESTRO_CLASSES,
  MAESTRO_LIST,
  MaestroClass,
  MathQuestion,
  MoveType,
  PlayerTeam,
  ScreenState,
  TeamStats,
  TurnPhase,
} from './types/game';
import { clearQuestionHistory, generateMathQuestion } from './utils/mathGenerator';
import { sound } from './utils/sound';

const INITIAL_STATS = (): TeamStats => ({
  score: 0,
  questionsAttempted: 0,
  questionsCorrect: 0,
  shotsMade: 0,
  threePointersMade: 0,
  dunksMade: 0,
  freeThrowsMade: 0,
  superShootsMade: 0,
  stealsMade: 0,
  blocksMade: 0,
  currentStreak: 0,
  bestStreak: 0,
});

function createCoachDirective(isInjured: boolean): CoachDirective {
  const pool: { moveId: MoveType; moveLabel: string; quote: string }[] = [
    {
      moveId: 'HUSS_HUSS_HUSS',
      moveLabel: 'Huss Huss Huss',
      quote: 'Run "Huss Huss Huss" right now and snap their ankles!',
    },
    {
      moveId: 'SUPER_SHOOT',
      moveLabel: 'Shinano Super Shoot',
      quote: 'Launch a "Shinano Super Shoot" straight from the logo!',
    },
    {
      moveId: 'THREE_POINT',
      moveLabel: 'Three-Point Shot',
      quote: 'Pull up for a deep "Three-Point Shot" in their face!',
    },
    {
      moveId: 'LAYUP',
      moveLabel: 'Layup',
      quote: 'Slash hard to the rim for a sneaky "Layup"!',
    },
  ];
  if (!isInjured) {
    pool.push({
      moveId: 'DUNK',
      moveLabel: 'Dunk',
      quote: 'Posterize them! Go up for a massive "Dunk"!',
    });
  }
  return pool[Math.floor(Math.random() * pool.length)];
}

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('INTRO');
  const [gameMode, setGameMode] = useState<GameMode>('CHALLENGE');
  const [difficulty, setDifficulty] = useState<Difficulty>('MEDIUM');
  const [matchMinutes, setMatchMinutes] = useState<number>(2);
  const [player1Name, setPlayer1Name] = useState<string>('Shinano');
  const [player2Name, setPlayer2Name] = useState<string>('Player 2');
  const [player1Maestro, setPlayer1Maestro] = useState<MaestroClass>('WHITE_SNIPE');
  const [opponentMaestro, setOpponentMaestro] = useState<MaestroClass>('CHARGING_BULL');
  const [teammateMaestro, setTeammateMaestro] = useState<MaestroClass>('BEHIND_SHADOW');

  const safeP1Name = player1Name.trim() || 'Shinano';
  const safeP2Name = player2Name.trim() || 'Player 2';

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [coachDollars, setCoachDollars] = useState<number>(() => {
    try {
      const saved = window.localStorage.getItem('shinano_coach_sachio_dollars');
      const parsed = saved ? parseInt(saved, 10) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });
  const victoryAwardedRef = useRef(false);

  // Match state
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(120);
  const [possession, setPossession] = useState<PlayerTeam>('PLAYER_1');
  const [currentTurnPlayer, setCurrentTurnPlayer] = useState<PlayerTeam>('PLAYER_1');
  const [turnPhase, setTurnPhase] = useState<TurnPhase>('SELECT_MOVE');
  const [courtAdvantage, setCourtAdvantage] = useState<number>(0);
  const [freeThrowPending, setFreeThrowPending] = useState<boolean>(false);
  const [coachDirective, setCoachDirective] = useState<CoachDirective | null>(null);

  // Stats & Injuries
  const [p1Stats, setP1Stats] = useState<TeamStats>(INITIAL_STATS);
  const [oppStats, setOppStats] = useState<TeamStats>(INITIAL_STATS);
  const [p1Injury, setP1Injury] = useState<InjuryState | null>(null);
  const [oppInjury, setOppInjury] = useState<InjuryState | null>(null);

  // Math challenge state
  const [selectedMove, setSelectedMove] = useState<MoveType>('SHOOT');
  const [currentQuestion, setCurrentQuestion] = useState<MathQuestion | null>(null);
  const [questionProgress, setQuestionProgress] = useState<{ current: number; total: number }>({
    current: 1,
    total: 1,
  });
  const [questionTimeLeft, setQuestionTimeLeft] = useState<number>(12);
  const [feedbackState, setFeedbackState] = useState<{
    answered: boolean;
    chosenAnswer: number | null;
    isCorrect: boolean;
    message: string;
  } | null>(null);

  // Court animation event & play-by-play
  const [animationEvent, setAnimationEvent] = useState<CourtAnimationEvent | null>(null);
  const [activeReplay, setActiveReplay] = useState<{
    actor: PlayerTeam;
    actorLabel: string;
    maestroClass: MaestroClass;
    move: MoveType;
    moveLabel: string;
    pointsScored: number;
    grantFreeThrow: boolean;
    courtAdvantage: number;
    timeOutVariant?: 'HALF_COURT_SHOT' | 'THROW_AT_BALDY';
    rageRedScreen?: boolean;
    bannerText: string;
    bannerTone: 'success' | 'error' | 'info' | 'super';
  } | null>(null);
  const [lastPlayNote, setLastPlayNote] = useState<string>(
    'Tip-off ready! Choose a basketball move to start.'
  );
  const [ufoPilotActor, setUfoPilotActor] = useState<PlayerTeam | null>(null);
  const [ufoStatus, setUfoStatus] = useState<UfoFlightStatus>({
    hasBall: false,
    inStealRange: false,
    inShootRange: false,
    shotFlying: false,
  });
  const ufoInputRef = useRef<UfoInputState>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    ascend: false,
    descend: false,
    actionSeq: 0,
  });

  const [timeOutUseCount, setTimeOutUseCount] = useState<number>(0);
  const [baldyBattle, setBaldyBattle] = useState<{
    actor: PlayerTeam;
    actorLabel: string;
    actorMaestro: MaestroClass;
    powerMeter: number;
    timeLeft: number;
    tapCount: number;
    strikePulseSeq: number;
    cloneCount: number;
    courtAdvantage: number;
  } | null>(null);
  const baldyBattleResolvedRef = useRef<boolean>(false);

  const eventCounterRef = useRef<number>(1);
  const pendingTimeoutRef = useRef<number | null>(null);
  const secondaryTimeoutRef = useRef<number | null>(null);
  const replayAudioTimeoutRef = useRef<number | null>(null);
  const lastTickIntRef = useRef<number>(-1);

  const clearPendingTimeout = useCallback(() => {
    if (pendingTimeoutRef.current !== null) {
      window.clearTimeout(pendingTimeoutRef.current);
      pendingTimeoutRef.current = null;
    }
    if (secondaryTimeoutRef.current !== null) {
      window.clearTimeout(secondaryTimeoutRef.current);
      secondaryTimeoutRef.current = null;
    }
    if (replayAudioTimeoutRef.current !== null) {
      window.clearTimeout(replayAudioTimeoutRef.current);
      replayAudioTimeoutRef.current = null;
    }
  }, []);

  const rotateOpponentMaestro = useCallback(() => {
    const idx = Math.floor(Math.random() * MAESTRO_LIST.length);
    setOpponentMaestro(MAESTRO_LIST[idx].id);
  }, []);

  const refreshCoachCall = useCallback((isInjured: boolean) => {
    setCoachDirective(createCoachDirective(isInjured));
  }, []);

  const startMatch = useCallback(
    (chosenMode: GameMode, chosenDifficulty: Difficulty, mins: number) => {
      sound.unlock();
      sound.stopIntroMusic();
      clearPendingTimeout();
      clearQuestionHistory();
      setGameMode(chosenMode);
      setDifficulty(chosenDifficulty);
      setTimeLeftSeconds(mins * 60);
      setPossession('PLAYER_1');
      setCurrentTurnPlayer('PLAYER_1');
      setTurnPhase('SELECT_MOVE');
      setCourtAdvantage(0);
      setFreeThrowPending(false);
      setP1Stats(INITIAL_STATS());
      setOppStats(INITIAL_STATS());
      setP1Injury(null);
      setOppInjury(null);
      setCurrentQuestion(null);
      setQuestionProgress({ current: 1, total: 1 });
      setFeedbackState(null);
      setAnimationEvent(null);
      setActiveReplay(null);
      setUfoPilotActor(null);
      setTimeOutUseCount(0);
      setBaldyBattle(null);
      baldyBattleResolvedRef.current = false;
      ufoInputRef.current = {
        forward: false,
        backward: false,
        left: false,
        right: false,
        ascend: false,
        descend: false,
        actionSeq: 0,
      };
      setPaused(false);
      rotateOpponentMaestro();
      refreshCoachCall(false);
      victoryAwardedRef.current = false;
      setLastPlayNote('Tip-off! Choose a basketball move and solve the math challenge.');
      setScreen('GAMEPLAY');
      sound.playMaestroCue(player1Maestro);
    },
    [clearPendingTimeout, player1Maestro, rotateOpponentMaestro, refreshCoachCall]
  );

  useEffect(() => {
    return () => clearPendingTimeout();
  }, [clearPendingTimeout]);

  // Unlock Web Audio cleanly on first user interaction anywhere in the app
  useEffect(() => {
    const unlockOnGesture = () => {
      sound.unlock();
    };
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };
  }, []);

  // Dynamically shift arena soundtrack intensity with screen, clock, rage & replay state
  useEffect(() => {
    if (screen === 'INTRO') return; // IntroSequence controls INTRO anthem directly
    if (screen === 'GAME_OVER') {
      sound.setMusicScene('OFF');
      return;
    }
    if (screen === 'MAIN_MENU' || screen === 'CHOOSE_MODE' || screen === 'CHOOSE_DIFFICULTY') {
      sound.setMusicScene('MENU');
      return;
    }
    // GAMEPLAY
    if (paused) {
      sound.setMusicScene('OFF');
    } else if (turnPhase === 'REPLAY') {
      sound.setMusicScene('REPLAY');
    } else if (
      turnPhase === 'BALDY_BATTLE' ||
      Boolean(animationEvent?.rageRedScreen) ||
      timeLeftSeconds <= 20
    ) {
      sound.setMusicScene('CLUTCH');
    } else {
      sound.setMusicScene('NORMAL');
    }
  }, [screen, paused, turnPhase, timeLeftSeconds, animationEvent]);

  // Award Coach Sachio $1 payout & play trophy ceremony audio on match victory
  useEffect(() => {
    if (screen !== 'GAME_OVER' || victoryAwardedRef.current) return;
    const isHumanWin =
      (gameMode === 'CHALLENGE' && p1Stats.score > oppStats.score) ||
      (gameMode === 'TWO_PLAYER' && p1Stats.score !== oppStats.score);
    if (!isHumanWin) return;

    victoryAwardedRef.current = true;
    setCoachDollars((prev) => {
      const next = prev + 1;
      try {
        window.localStorage.setItem('shinano_coach_sachio_dollars', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    const t = window.setTimeout(() => {
      sound.playVictoryCeremony();
    }, 350);
    return () => window.clearTimeout(t);
  }, [screen, gameMode, p1Stats.score, oppStats.score]);

  // Match countdown clock (pauses during Replay, UFO Piloting, Baldy Battle, or Pause modal)
  useEffect(() => {
    if (
      screen !== 'GAMEPLAY' ||
      paused ||
      turnPhase === 'REPLAY' ||
      turnPhase === 'UFO_PILOT' ||
      turnPhase === 'BALDY_BATTLE'
    ) {
      return;
    }
    const id = window.setInterval(() => {
      setTimeLeftSeconds((prev) => {
        if (prev <= 1) {
          sound.playBuzzer();
          clearPendingTimeout();
          setScreen('GAME_OVER');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, paused, turnPhase, clearPendingTimeout]);

  const finishReplay = useCallback(
    (replayData: NonNullable<typeof activeReplay>) => {
      clearPendingTimeout();
      setActiveReplay(null);
      setAnimationEvent(null);

      if (replayData.grantFreeThrow) {
        setFreeThrowPending(true);
        setTurnPhase('SELECT_MOVE');
        return;
      }

      setFreeThrowPending(false);
      setCourtAdvantage(0);

      if (gameMode === 'PRACTICE') {
        setPossession('PLAYER_1');
        setCurrentTurnPlayer('PLAYER_1');
        refreshCoachCall(Boolean(p1Injury));
        setTurnPhase('SELECT_MOVE');
      } else if (gameMode === 'CHALLENGE') {
        rotateOpponentMaestro();
        setPossession('AI');
        setCurrentTurnPlayer('PLAYER_1');
        setTurnPhase('SELECT_MOVE');
      } else {
        const nextPlayer: PlayerTeam =
          replayData.actor === 'PLAYER_1' ? 'PLAYER_2' : 'PLAYER_1';
        setPossession(nextPlayer);
        setCurrentTurnPlayer(nextPlayer);
        refreshCoachCall(nextPlayer === 'PLAYER_1' ? Boolean(p1Injury) : Boolean(oppInjury));
        setTurnPhase('SELECT_MOVE');
      }
    },
    [clearPendingTimeout, gameMode, rotateOpponentMaestro, refreshCoachCall, p1Injury, oppInjury]
  );

  const startReplaySequence = useCallback(
    (replayData: NonNullable<typeof activeReplay>) => {
      clearPendingTimeout();
      setActiveReplay(replayData);
      setTurnPhase('REPLAY');
      sound.playReplayStinger();

      const evId = eventCounterRef.current++;
      setAnimationEvent({
        id: evId,
        actor: replayData.actor,
        maestroClass: replayData.maestroClass,
        move: replayData.move,
        success: true,
        pointsScored: replayData.pointsScored,
        foulAwarded: replayData.grantFreeThrow,
        courtAdvantage: replayData.courtAdvantage,
        timeOutVariant: replayData.timeOutVariant,
        rageRedScreen: replayData.rageRedScreen,
        baldyBattleMad: false,
        isReplay: true,
        bannerText: `REPLAY · ${replayData.bannerText}`,
        bannerTone: replayData.bannerTone,
      });

      const isSpecialMove =
        replayData.move === 'SUPER_SHOOT' ||
        replayData.move === 'HUSS_HUSS_HUSS' ||
        replayData.move === 'SHADOW_PHANTOM' ||
        replayData.move === 'BULL_METEOR_DUNK' ||
        replayData.move === 'SNIPE_LASER_THREE' ||
        replayData.move === 'FOODIE_EAT_BALL' ||
        replayData.move === 'FOODIE_FOOD_TOWER' ||
        replayData.move === 'SAMURAI_SLICE_BALL' ||
        replayData.move === 'ALIEN_BACKUP_UFO' ||
        replayData.move === 'ALIEN_BALDY_DUNK' ||
        replayData.move === 'ALIEN_CARO_KANN_DESTROYER' ||
        replayData.move === 'CHAINSAW_DASH_SAW' ||
        replayData.move === 'CHAINSAW_TIME_OUT';

      if (replayData.move === 'ALIEN_BACKUP_UFO') {
        sound.playUfoSummon();
      } else if (replayData.move === 'CHAINSAW_DASH_SAW') {
        sound.playChainsawDashSaw();
      } else if (replayData.move === 'CHAINSAW_TIME_OUT') {
        if (replayData.timeOutVariant === 'THROW_AT_BALDY') {
          sound.playTimeOutThrowAtBaldy();
        } else {
          sound.playTimeOutRageHalfCourt();
        }
      } else if (replayData.move === 'ALIEN_BALDY_DUNK') {
        sound.playAlienBaldyBeamDunk();
      } else if (replayData.move === 'ALIEN_CARO_KANN_DESTROYER') {
        sound.playCaroKannDestroyer();
      }

      const impactDelay =
        replayData.move === 'BULL_METEOR_DUNK' || replayData.move === 'DUNK'
          ? 1620
          : replayData.move === 'FOODIE_FOOD_TOWER' ||
              replayData.move === 'ALIEN_BALDY_DUNK' ||
              replayData.move === 'ALIEN_CARO_KANN_DESTROYER' ||
              replayData.move === 'CHAINSAW_TIME_OUT'
            ? 2000
            : replayData.move === 'ALIEN_BACKUP_UFO'
              ? 1550
              : isSpecialMove
                ? 1850
                : 1680;
      replayAudioTimeoutRef.current = window.setTimeout(() => {
        if (
          replayData.move === 'DUNK' ||
          replayData.move === 'BULL_METEOR_DUNK' ||
          replayData.move === 'ALIEN_BALDY_DUNK'
        ) {
          sound.playDunk();
        } else if (replayData.move === 'FOODIE_EAT_BALL') {
          sound.playFoodieEatBall();
        } else if (replayData.move === 'FOODIE_FOOD_TOWER') {
          sound.playFoodTowerFartLaunch();
        } else if (replayData.move === 'SAMURAI_SLICE_BALL') {
          sound.playSamuraiSlice();
        } else if (replayData.move === 'ALIEN_BACKUP_UFO') {
          sound.playUfoShot();
        } else if (replayData.move === 'GOAT_CHEM_CROSS') {
          sound.playGoatChemCross();
        } else {
          sound.playSwish();
        }
      }, impactDelay);

      const replayTotalMs =
        replayData.move === 'FOODIE_FOOD_TOWER' ||
        replayData.move === 'ALIEN_BALDY_DUNK' ||
        replayData.move === 'ALIEN_CARO_KANN_DESTROYER' ||
        replayData.move === 'CHAINSAW_TIME_OUT'
          ? 3100
          : replayData.move === 'SAMURAI_SLICE_BALL' ||
              replayData.move === 'ALIEN_BACKUP_UFO' ||
              replayData.move === 'CHAINSAW_DASH_SAW'
            ? 2950
            : isSpecialMove
              ? 2850
              : 2550;
      pendingTimeoutRef.current = window.setTimeout(() => {
        finishReplay(replayData);
      }, replayTotalMs);
    },
    [clearPendingTimeout, finishReplay]
  );

  useEffect(() => {
    if (screen !== 'GAMEPLAY' || paused || turnPhase !== 'REPLAY' || !activeReplay) {
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        sound.playClick();
        finishReplay(activeReplay);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [screen, paused, turnPhase, activeReplay, finishReplay]);

  const rollInjuryForMove = useCallback(
    (move: MoveType, success: boolean, alreadyInjured: boolean): InjuryState | null => {
      if (alreadyInjured) return null;
      let chance = 0;
      if (move === 'BULL_METEOR_DUNK' || move === 'DUNK') chance = 0.22;
      else if (move === 'BLOCK' || move === 'STEAL') chance = 0.18;
      else if (move === 'LAYUP' || move === 'SHADOW_PHANTOM') chance = 0.14;
      else if (move === 'DRIBBLE') chance = 0.07;

      if (
        !success &&
        (move === 'LAYUP' ||
          move === 'DUNK' ||
          move === 'BULL_METEOR_DUNK' ||
          move === 'BLOCK' ||
          move === 'STEAL')
      ) {
        chance = Math.max(chance, 0.2);
      }

      if (chance <= 0 || Math.random() >= chance) return null;
      const types: InjuryType[] = ['ANKLE_SPRAIN', 'KNEE_STRAIN', 'SHOULDER_JAM'];
      const chosenType = types[Math.floor(Math.random() * types.length)];
      const info = INJURY_CATALOG[chosenType];
      return {
        type: chosenType,
        label: info.label,
        effectSummary: info.effectSummary,
        turnsRemaining: info.turns,
      };
    },
    []
  );

  // AI offensive play execution
  const runAIOffensivePlay = useCallback(() => {
    clearPendingTimeout();
    setTurnPhase('AI_THINKING');
    const oppDef = MAESTRO_CLASSES[opponentMaestro];
    setLastPlayNote(`${oppDef.name} (${oppDef.role}) is attacking the rim...`);

    pendingTimeoutRef.current = window.setTimeout(() => {
      let aiMoves: MoveType[] = ['SHOOT', 'LAYUP', 'DUNK', 'THREE_POINT'];
      if (opponentMaestro === 'WHITE_SNIPE') {
        aiMoves = ['THREE_POINT', 'SNIPE_LASER_THREE', 'SHOOT', 'SUPER_SHOOT'];
      } else if (opponentMaestro === 'CHARGING_BULL') {
        aiMoves = oppInjury ? ['LAYUP', 'SHOOT'] : ['DUNK', 'BULL_METEOR_DUNK', 'LAYUP', 'SHOOT'];
      } else if (opponentMaestro === 'FOODIE') {
        aiMoves = oppInjury
          ? ['FOODIE_EAT_BALL', 'FOODIE_FOOD_TOWER', 'SHOOT', 'LAYUP']
          : ['FOODIE_EAT_BALL', 'FOODIE_FOOD_TOWER', 'DUNK', 'SHOOT'];
      } else if (opponentMaestro === 'RETIRED_SAMURAI') {
        aiMoves = ['SAMURAI_SLICE_BALL', 'THREE_POINT', 'SHOOT', 'LAYUP'];
      } else if (opponentMaestro === 'TALL_ALIEN') {
        aiMoves = ['ALIEN_CARO_KANN_DESTROYER', 'ALIEN_BACKUP_UFO', 'ALIEN_BALDY_DUNK', 'DUNK'];
      } else if (opponentMaestro === 'CHAINSAW_DASHER') {
        aiMoves = ['CHAINSAW_DASH_SAW', 'CHAINSAW_TIME_OUT', 'DUNK', 'THREE_POINT'];
      } else {
        aiMoves = ['SHOOT', 'SHADOW_PHANTOM', 'LAYUP', 'THREE_POINT'];
      }
      if (oppInjury) {
        aiMoves = aiMoves.filter((m) => m !== 'DUNK' && m !== 'BULL_METEOR_DUNK');
      }

      const chosenMove = aiMoves[Math.floor(Math.random() * aiMoves.length)];
      const contestPenalty = MAESTRO_CLASSES[player1Maestro].defenderContestPenalty;
      const injuryPenalty = oppInjury ? 0.15 : 0;
      const accuracy = Math.max(
        0.18,
        DIFFICULTY_CONFIG[difficulty].aiAccuracy - contestPenalty - injuryPenalty
      );
      const aiScores = Math.random() < accuracy;
      const is3OrSpecial =
        chosenMove === 'THREE_POINT' ||
        chosenMove === 'SUPER_SHOOT' ||
        chosenMove === 'SHADOW_PHANTOM' ||
        chosenMove === 'BULL_METEOR_DUNK' ||
        chosenMove === 'SNIPE_LASER_THREE' ||
        chosenMove === 'FOODIE_EAT_BALL' ||
        chosenMove === 'FOODIE_FOOD_TOWER' ||
        chosenMove === 'ALIEN_BACKUP_UFO' ||
        chosenMove === 'ALIEN_BALDY_DUNK' ||
        chosenMove === 'ALIEN_CARO_KANN_DESTROYER' ||
        chosenMove === 'CHAINSAW_DASH_SAW' ||
        chosenMove === 'CHAINSAW_TIME_OUT';
      const pts = chosenMove === 'SAMURAI_SLICE_BALL' ? 4 : is3OrSpecial ? 3 : 2;
      const moveName = getMoveDefinition(chosenMove)?.label ?? 'Shot';
      const aiTimeOutVariant: 'HALF_COURT_SHOT' | 'THROW_AT_BALDY' | undefined =
        chosenMove === 'CHAINSAW_TIME_OUT'
          ? Math.random() < 0.5
            ? 'HALF_COURT_SHOT'
            : 'THROW_AT_BALDY'
          : undefined;

      const newAiInjury = rollInjuryForMove(chosenMove, aiScores, Boolean(oppInjury));
      if (newAiInjury) {
        setOppInjury(newAiInjury);
        sound.playInjury();
      } else if (oppInjury) {
        setOppInjury((prev) =>
          prev && prev.turnsRemaining > 1
            ? { ...prev, turnsRemaining: prev.turnsRemaining - 1 }
            : null
        );
      }

      // Charging Bull Meteor Dunk spawns a meteor blast that injures nearby defender (Player 1)!
      let aiMeteorInjuredP1 = false;
      if (chosenMove === 'BULL_METEOR_DUNK' && aiScores) {
        aiMeteorInjuredP1 = true;
        const mInfo = INJURY_CATALOG.METEOR_BLAST;
        setP1Injury({
          type: 'METEOR_BLAST',
          label: mInfo.label,
          effectSummary: mInfo.effectSummary,
          turnsRemaining: mInfo.turns,
        });
        secondaryTimeoutRef.current = window.setTimeout(() => sound.playInjury(), 820);
      }

      const evId = eventCounterRef.current++;
      setAnimationEvent({
        id: evId,
        actor: 'AI',
        maestroClass: opponentMaestro,
        move: chosenMove,
        success: aiScores,
        pointsScored: aiScores ? pts : 0,
        timeOutVariant: aiTimeOutVariant,
        baldyBattleMad: false,
        rageRedScreen: chosenMove === 'CHAINSAW_TIME_OUT' && aiScores,
        injuredActor: aiMeteorInjuredP1 ? 'PLAYER_1' : newAiInjury ? 'AI' : null,
        injuredLabel: aiMeteorInjuredP1 ? INJURY_CATALOG.METEOR_BLAST.label : newAiInjury?.label,
        meteorInjuredActor: aiMeteorInjuredP1 ? 'PLAYER_1' : null,
        bannerText: aiMeteorInjuredP1
          ? `METEOR EXPLOSION! ${safeP1Name.toUpperCase()} INJURED (+${pts} PTS)!`
          : newAiInjury
            ? `${oppDef.name.toUpperCase()} INJURED (${newAiInjury.label.toUpperCase()})!`
            : aiScores
              ? `${oppDef.name.toUpperCase()} SCORES ${moveName.toUpperCase()} (+${pts} PTS)`
              : `LOCKDOWN DEFENSE! ${oppDef.name.toUpperCase()} MISSED!`,
        bannerTone: aiMeteorInjuredP1 || newAiInjury ? 'error' : aiScores ? 'info' : 'success',
      });

      if (aiScores) {
        if (chosenMove === 'SUPER_SHOOT') sound.playSuperShoot();
        else if (chosenMove === 'SHADOW_PHANTOM') sound.playShadowPhantom();
        else if (chosenMove === 'BULL_METEOR_DUNK') sound.playBullMeteorDunk();
        else if (chosenMove === 'SNIPE_LASER_THREE') sound.playWhiteSnipeLaser();
        else if (chosenMove === 'FOODIE_EAT_BALL') sound.playFoodieEatBall();
        else if (chosenMove === 'FOODIE_FOOD_TOWER') sound.playFoodTowerFartLaunch();
        else if (chosenMove === 'SAMURAI_SLICE_BALL') sound.playSamuraiSlice();
        else if (chosenMove === 'ALIEN_BACKUP_UFO') {
          sound.playUfoSummon();
          secondaryTimeoutRef.current = window.setTimeout(() => sound.playUfoShot(), 1100);
        } else if (chosenMove === 'ALIEN_BALDY_DUNK') {
          sound.playAlienBaldyBeamDunk();
        } else if (chosenMove === 'ALIEN_CARO_KANN_DESTROYER') {
          sound.playCaroKannDestroyer();
        } else if (chosenMove === 'GOAT_CHEM_CROSS') {
          sound.playGoatChemCross();
        } else if (chosenMove === 'CHAINSAW_DASH_SAW') {
          sound.playChainsawDashSaw();
        } else if (chosenMove === 'CHAINSAW_TIME_OUT') {
          if (aiTimeOutVariant === 'THROW_AT_BALDY') {
            sound.playTimeOutThrowAtBaldy();
          } else {
            sound.playTimeOutRageHalfCourt();
          }
        } else if (chosenMove === 'DUNK') sound.playDunk();
        else if (chosenMove === 'THREE_POINT') sound.playThreePoint();
        else if (chosenMove === 'LAYUP') sound.playLayup();
        else sound.playShoot();

        const isSpecialCount =
          chosenMove === 'SUPER_SHOOT' ||
          chosenMove === 'SHADOW_PHANTOM' ||
          chosenMove === 'BULL_METEOR_DUNK' ||
          chosenMove === 'SNIPE_LASER_THREE' ||
          chosenMove === 'FOODIE_EAT_BALL' ||
          chosenMove === 'FOODIE_FOOD_TOWER' ||
          chosenMove === 'SAMURAI_SLICE_BALL' ||
          chosenMove === 'ALIEN_BACKUP_UFO' ||
          chosenMove === 'ALIEN_BALDY_DUNK' ||
          chosenMove === 'ALIEN_CARO_KANN_DESTROYER' ||
          chosenMove === 'CHAINSAW_DASH_SAW' ||
          chosenMove === 'CHAINSAW_TIME_OUT';

        setOppStats((prev) => ({
          ...prev,
          score: prev.score + pts,
          shotsMade: prev.shotsMade + 1,
          threePointersMade: prev.threePointersMade + (chosenMove === 'THREE_POINT' ? 1 : 0),
          dunksMade: prev.dunksMade + (chosenMove === 'DUNK' ? 1 : 0),
          superShootsMade: prev.superShootsMade + (isSpecialCount ? 1 : 0),
        }));
        setLastPlayNote(
          aiMeteorInjuredP1
            ? `${oppDef.name} dropped a Meteor (+${pts} pts) & the explosion injured ${safeP1Name}!`
            : newAiInjury
              ? `${oppDef.name} scored (+${pts} pts) but suffered ${newAiInjury.label}!`
              : chosenMove === 'ALIEN_CARO_KANN_DESTROYER'
                ? `${oppDef.name} yelled "MY GAMBIT! MY LEGACY!" and destroyed the ball for +${pts} pts!`
                : `${oppDef.name} hit a ${moveName} (+${pts} pts). ${safeP1Name}'s ball!`
        );
      } else {
        sound.playMoveFail();
        setLastPlayNote(
          newAiInjury
            ? `${oppDef.name} missed and suffered ${newAiInjury.label}!`
            : `Great defense by ${safeP1Name}! ${oppDef.name} missed the ${moveName}.`
        );
      }

      pendingTimeoutRef.current = window.setTimeout(() => {
        setPossession('PLAYER_1');
        setCurrentTurnPlayer('PLAYER_1');
        setCourtAdvantage(0);
        rotateOpponentMaestro();
        refreshCoachCall(Boolean(aiMeteorInjuredP1 || p1Injury));
        setTurnPhase('SELECT_MOVE');
      }, chosenMove === 'CHAINSAW_TIME_OUT' ? (aiTimeOutVariant === 'THROW_AT_BALDY' ? 2450 : 2250) : chosenMove === 'FOODIE_FOOD_TOWER' ? 2250 : chosenMove === 'BULL_METEOR_DUNK' || chosenMove === 'SAMURAI_SLICE_BALL' || chosenMove === 'ALIEN_BACKUP_UFO' || chosenMove === 'ALIEN_BALDY_DUNK' || chosenMove === 'ALIEN_CARO_KANN_DESTROYER' ? 2150 : chosenMove === 'FOODIE_EAT_BALL' || chosenMove === 'CHAINSAW_DASH_SAW' ? 1950 : 1550);
    }, 550);
  }, [
    clearPendingTimeout,
    difficulty,
    oppInjury,
    p1Injury,
    opponentMaestro,
    player1Maestro,
    rollInjuryForMove,
    rotateOpponentMaestro,
    refreshCoachCall,
    safeP1Name,
  ]);

  // Execute math answer (handles multi-question Huss Huss Huss blitz + Coach Sachio -> Baldy Kick!)
  const resolveMathAnswer = useCallback(
    (chosenAnswer: number | null, timedOut = false) => {
      if (!currentQuestion || feedbackState?.answered) return;
      const isCorrect = !timedOut && chosenAnswer === currentQuestion.correctAnswer;
      const activeActor = currentTurnPlayer;
      const setActorStats = activeActor === 'PLAYER_1' ? setP1Stats : setOppStats;
      const actorLabel = activeActor === 'PLAYER_1' ? safeP1Name : safeP2Name;
      const actorMaestro = activeActor === 'PLAYER_1' ? player1Maestro : opponentMaestro;

      setActorStats((prev) => {
        const nextStreak = isCorrect ? prev.currentStreak + 1 : 0;
        return {
          ...prev,
          questionsAttempted: prev.questionsAttempted + 1,
          questionsCorrect: prev.questionsCorrect + (isCorrect ? 1 : 0),
          currentStreak: nextStreak,
          bestStreak: Math.max(prev.bestStreak, nextStreak),
        };
      });

      if (isCorrect) {
        sound.playCorrect();

        // Multi-question blitz check (e.g. Huss Huss Huss 3 questions / 17s)
        if (questionProgress.current < questionProgress.total) {
          const nextNum = questionProgress.current + 1;
          setFeedbackState({
            answered: true,
            chosenAnswer,
            isCorrect: true,
            message: `${questionProgress.current}/${questionProgress.total} CLEARED! QUESTION ${nextNum} COMING UP!`,
          });

          secondaryTimeoutRef.current = window.setTimeout(() => {
            setQuestionProgress((prev) => ({ ...prev, current: nextNum }));
            setCurrentQuestion(generateMathQuestion(difficulty));
            setFeedbackState(null);
          }, 320);
          return;
        }

        const message =
          selectedMove === 'ALIEN_BACKUP_UFO'
            ? 'UFO SUMMONED! TAKE THE FLIGHT CONTROLS!'
            : 'CORRECT! GREAT JOB!';
        setFeedbackState({
          answered: true,
          chosenAnswer,
          isCorrect: true,
          message,
        });

        // Tall Alien Back Up launches interactive UFO flight mission!
        if (selectedMove === 'ALIEN_BACKUP_UFO') {
          sound.playUfoSummon();
          secondaryTimeoutRef.current = window.setTimeout(() => {
            setFeedbackState(null);
            setCurrentQuestion(null);
            ufoInputRef.current = {
              forward: false,
              backward: false,
              left: false,
              right: false,
              ascend: false,
              descend: false,
              actionSeq: 0,
            };
            setUfoStatus({
              hasBall: false,
              inStealRange: false,
              inShootRange: false,
              shotFlying: false,
            });
            setPossession(activeActor);
            setUfoPilotActor(activeActor);
            setLastPlayNote(
              `${actorLabel} summoned the Alien Spaceship! Fly over the ball to steal it, then shoot into the net!`
            );
            setTurnPhase('UFO_PILOT');
          }, 420);
          return;
        }

        const moveDef = getMoveDefinition(selectedMove);
        const sniperBonus =
          actorMaestro === 'WHITE_SNIPE' &&
          (selectedMove === 'THREE_POINT' ||
            selectedMove === 'SUPER_SHOOT' ||
            selectedMove === 'HUSS_HUSS_HUSS' ||
            selectedMove === 'SNIPE_LASER_THREE')
            ? MAESTRO_CLASSES.WHITE_SNIPE.shooterBonusPoints
            : 0;

        let nextTimeOutCount = timeOutUseCount;
        if (selectedMove === 'CHAINSAW_TIME_OUT') {
          nextTimeOutCount = timeOutUseCount + 1;
          setTimeOutUseCount(nextTimeOutCount);
        }
        const overusedTimeOut = selectedMove === 'CHAINSAW_TIME_OUT' && nextTimeOutCount >= 2;
        const baldyCloneCount = overusedTimeOut ? Math.min(3, nextTimeOutCount - 1) : 0;

        const timeOutVariant: 'HALF_COURT_SHOT' | 'THROW_AT_BALDY' | undefined =
          selectedMove === 'CHAINSAW_TIME_OUT'
            ? overusedTimeOut
              ? 'THROW_AT_BALDY'
              : Math.random() < 0.5
                ? 'HALF_COURT_SHOT'
                : 'THROW_AT_BALDY'
            : undefined;
        const timeOutBaldyMad =
          selectedMove === 'CHAINSAW_TIME_OUT' && timeOutVariant === 'THROW_AT_BALDY'
            ? overusedTimeOut
              ? true
              : Math.random() < 0.5
            : false;

        const basePoints =
          selectedMove === 'FREE_THROW' ? 1 : moveDef ? moveDef.points : 0;
        const pointsScored =
          selectedMove === 'CHAINSAW_TIME_OUT' && timeOutBaldyMad
            ? 0
            : basePoints > 0
              ? basePoints + sniperBonus
              : 0;

        if (selectedMove === 'RECOVER') {
          sound.playRecover();
        } else if (selectedMove === 'HUSS_HUSS_HUSS') {
          sound.playHussHussHuss();
        } else if (selectedMove === 'SUPER_SHOOT') {
          sound.playSuperShoot();
        } else if (selectedMove === 'SHADOW_PHANTOM') {
          sound.playShadowPhantom();
        } else if (selectedMove === 'BULL_METEOR_DUNK') {
          sound.playBullMeteorDunk();
        } else if (selectedMove === 'SNIPE_LASER_THREE') {
          sound.playWhiteSnipeLaser();
        } else if (selectedMove === 'FOODIE_EAT_BALL') {
          sound.playFoodieEatBall();
        } else if (selectedMove === 'FOODIE_FOOD_TOWER') {
          sound.playFoodTowerFartLaunch();
        } else if (selectedMove === 'SAMURAI_SLICE_BALL') {
          sound.playSamuraiSlice();
        } else if (selectedMove === 'CHAINSAW_DASH_SAW') {
          sound.playChainsawDashSaw();
        } else if (selectedMove === 'CHAINSAW_TIME_OUT') {
          if (timeOutVariant === 'THROW_AT_BALDY') {
            sound.playTimeOutThrowAtBaldy();
            if (baldyCloneCount > 0) {
              secondaryTimeoutRef.current = window.setTimeout(() => {
                sound.playBaldyCloneSummon();
              }, 1550);
            }
          } else {
            sound.playTimeOutRageHalfCourt();
          }
        } else if (selectedMove === 'ALIEN_BALDY_DUNK') {
          sound.playAlienBaldyBeamDunk();
        } else if (selectedMove === 'ALIEN_CARO_KANN_DESTROYER') {
          sound.playCaroKannDestroyer();
        } else if (selectedMove === 'GOAT_CHEM_CROSS') {
          sound.playGoatChemCross();
        } else if (selectedMove === 'BLOCK') {
          sound.playBlock();
        } else if (selectedMove === 'DUNK') {
          sound.playDunk();
        } else if (selectedMove === 'THREE_POINT') {
          sound.playThreePoint();
        } else if (selectedMove === 'LAYUP') {
          sound.playLayup();
        } else if (selectedMove === 'SHOOT' || selectedMove === 'FREE_THROW') {
          sound.playShoot();
        } else if (selectedMove === 'DRIBBLE') {
          sound.playDribble();
        } else if (selectedMove === 'PASS') {
          sound.playPass();
        } else if (selectedMove === 'STEAL') {
          sound.playSteal();
        }

        const actorCurrentInjury = activeActor === 'PLAYER_1' ? p1Injury : oppInjury;
        const setActorInjury = activeActor === 'PLAYER_1' ? setP1Injury : setOppInjury;
        const defenderTarget: PlayerTeam =
          activeActor === 'PLAYER_1'
            ? gameMode === 'TWO_PLAYER'
              ? 'PLAYER_2'
              : 'AI'
            : 'PLAYER_1';
        const setDefenderInjury = activeActor === 'PLAYER_1' ? setOppInjury : setP1Injury;

        // Check if player obeyed Coach Sachio -> gets kicked by Baldy (UNLESS player is Foodie — too fat to kick!)
        const obeyedCoach = Boolean(coachDirective && coachDirective.moveId === selectedMove);
        const baldyBlockedByFat = obeyedCoach && actorMaestro === 'FOODIE';
        const baldyKicked = obeyedCoach && !baldyBlockedByFat;

        // Huss Huss Huss breaks ankles; Bull Meteor Dunk blasts nearby; Time Out Throw-at-Baldy slams defender!
        let ankleBroken = false;
        let meteorBlasted = false;
        let timeOutThrownDef = false;
        if (selectedMove === 'HUSS_HUSS_HUSS') {
          ankleBroken = true;
          const sprain = INJURY_CATALOG.ANKLE_SPRAIN;
          setDefenderInjury({
            type: 'ANKLE_SPRAIN',
            label: sprain.label,
            effectSummary: sprain.effectSummary,
            turnsRemaining: sprain.turns,
          });
        } else if (selectedMove === 'BULL_METEOR_DUNK') {
          meteorBlasted = true;
          const mInfo = INJURY_CATALOG.METEOR_BLAST;
          setDefenderInjury({
            type: 'METEOR_BLAST',
            label: mInfo.label,
            effectSummary: mInfo.effectSummary,
            turnsRemaining: mInfo.turns,
          });
        } else if (selectedMove === 'CHAINSAW_TIME_OUT' && timeOutVariant === 'THROW_AT_BALDY') {
          timeOutThrownDef = true;
          const jamInfo = INJURY_CATALOG.SHOULDER_JAM;
          setDefenderInjury({
            type: 'SHOULDER_JAM',
            label: jamInfo.label,
            effectSummary: jamInfo.effectSummary,
            turnsRemaining: jamInfo.turns,
          });
        }

        let newInjury: InjuryState | null = null;
        if (baldyBlockedByFat) {
          // Foodie is too fat! Baldys bounce right off — no kick injury!
          if (actorCurrentInjury) {
            setActorInjury((prev) =>
              prev && prev.turnsRemaining > 1
                ? { ...prev, turnsRemaining: prev.turnsRemaining - 1 }
                : null
            );
          }
          secondaryTimeoutRef.current = window.setTimeout(() => {
            sound.playBaldyBounceOffFoodie();
          }, 920);
        } else if (baldyKicked) {
          const kickInfo = INJURY_CATALOG.BALDY_KICK;
          newInjury = {
            type: 'BALDY_KICK',
            label: kickInfo.label,
            effectSummary: kickInfo.effectSummary,
            turnsRemaining: kickInfo.turns,
          };
          setActorInjury(newInjury);
          secondaryTimeoutRef.current = window.setTimeout(() => {
            sound.playBaldyKick();
          }, 920);
        } else if (selectedMove === 'RECOVER') {
          setActorInjury(null);
        } else {
          newInjury = rollInjuryForMove(selectedMove, true, Boolean(actorCurrentInjury));
          if (newInjury) {
            setActorInjury(newInjury);
            secondaryTimeoutRef.current = window.setTimeout(() => sound.playInjury(), 650);
          } else if (actorCurrentInjury) {
            setActorInjury((prev) =>
              prev && prev.turnsRemaining > 1
                ? { ...prev, turnsRemaining: prev.turnsRemaining - 1 }
                : null
            );
          }
        }

        const grantFreeThrow =
          !freeThrowPending &&
          (selectedMove === 'LAYUP' || selectedMove === 'DUNK' || selectedMove === 'BULL_METEOR_DUNK') &&
          Math.random() < 0.25;

        const evId = eventCounterRef.current++;
        let bannerText = 'CORRECT! GREAT JOB!';
        let bannerTone: 'success' | 'error' | 'info' | 'super' = 'success';

        if (selectedMove === 'RECOVER') {
          bannerTone = 'success';
          bannerText = `${actorLabel.toUpperCase()} HEALED! BACK AT 100%!`;
        } else if (selectedMove === 'HUSS_HUSS_HUSS') {
          bannerTone = 'super';
          bannerText = `HUSS HUSS HUSS! ANKLES BROKEN & +${pointsScored} PTS!`;
        } else if (selectedMove === 'SUPER_SHOOT') {
          bannerTone = 'super';
          bannerText = `${actorLabel.toUpperCase()} SUPER SHOOT! +${pointsScored} PTS!`;
        } else if (selectedMove === 'SHADOW_PHANTOM') {
          bannerTone = 'super';
          bannerText = `${actorLabel.toUpperCase()} SHADOW PHANTOM! +${pointsScored} PTS!`;
        } else if (selectedMove === 'BULL_METEOR_DUNK') {
          bannerTone = 'super';
          bannerText = `METEOR DROPPED & EXPLODED! NEARBY PLAYERS INJURED +${pointsScored} PTS!`;
        } else if (selectedMove === 'SNIPE_LASER_THREE') {
          bannerTone = 'super';
          bannerText = `${actorLabel.toUpperCase()} WHITE SNIPE LASER! +${pointsScored} PTS!`;
        } else if (selectedMove === 'FOODIE_EAT_BALL') {
          bannerTone = 'super';
          bannerText = `${actorLabel.toUpperCase()} ATE THE BALL & BURP-BLASTED +${pointsScored} PTS!`;
        } else if (selectedMove === 'FOODIE_FOOD_TOWER') {
          bannerTone = 'super';
          bannerText = `${actorLabel.toUpperCase()} ATE THE FOOD TOWER & FART-ROCKETED +${pointsScored} PTS!`;
        } else if (selectedMove === 'SAMURAI_SLICE_BALL') {
          bannerTone = 'super';
          bannerText = `${actorLabel.toUpperCase()} SLICED THE BALL IN HALF! BOTH SCORED +${pointsScored} PTS!`;
        } else if (selectedMove === 'CHAINSAW_DASH_SAW') {
          bannerTone = 'super';
          bannerText = `${actorLabel.toUpperCase()} DASH SAW BACKFLIP! DODGED & SWISHED +${pointsScored} PTS!`;
        } else if (selectedMove === 'CHAINSAW_TIME_OUT') {
          if (timeOutVariant === 'HALF_COURT_SHOT') {
            bannerTone = 'super';
            bannerText = `TIME OUT!! SCREEN RED — HALF-COURT RAGE SHOT +${pointsScored} PTS!`;
          } else if (timeOutBaldyMad) {
            bannerTone = 'error';
            bannerText =
              baldyCloneCount > 0
                ? `TOO MANY TIME OUTS!! BALDY SUMMONED ${baldyCloneCount === 1 ? 'A CLONE' : `${baldyCloneCount} CLONES`} — CLICK FASTER!!`
                : `TIME OUT!! THREW OPPONENT AT BALDY — BALDY IS MAD!! TAP FAST TO BATTLE!`;
          } else {
            bannerTone = 'super';
            bannerText = `TIME OUT!! DRIBBLED & THREW OPPONENT AT BALDY! +${pointsScored} PTS!`;
          }
        } else if (selectedMove === 'ALIEN_BALDY_DUNK') {
          bannerTone = 'super';
          bannerText = `BEAM MADE BALDY FURIOUS! BALDY DUNKED IT FOR ${actorLabel.toUpperCase()} (+${pointsScored} PTS)!`;
        } else if (selectedMove === 'ALIEN_CARO_KANN_DESTROYER') {
          bannerTone = 'super';
          bannerText = `MY GAMBIT!! MY LEGACY!! ${actorLabel.toUpperCase()} DESTROYED THE BALL! +${pointsScored} PTS!`;
        } else if (selectedMove === 'BLOCK') {
          bannerTone = 'super';
          bannerText = 'REJECTED! MONSTER BLOCK! POSSESSION WON!';
        } else if (pointsScored > 0) {
          const moveTitle =
            selectedMove === 'FREE_THROW'
              ? 'FREE THROW'
              : (moveDef?.label ?? selectedMove).toUpperCase();
          bannerText = grantFreeThrow
            ? `${moveTitle} +${pointsScored} PTS & FOUL! (+1 FT)`
            : `${moveTitle} GOOD! +${pointsScored} ${pointsScored === 1 ? 'PT' : 'PTS'}`;
        } else if (selectedMove === 'DRIBBLE') {
          bannerText =
            actorMaestro === 'BEHIND_SHADOW'
              ? 'SHADOW STEP DRIBBLE! DEFENDER FROZEN!'
              : 'CROSSOVER DRIBBLE! ADVANCING TOWARD RIM';
        } else if (selectedMove === 'PASS') {
          bannerText = 'CRISP PASS! OPEN LANE TO THE HOOP';
        } else if (selectedMove === 'STEAL') {
          bannerText = 'CLEAN STEAL! POSSESSION WON!';
        }

        if (baldyBlockedByFat) {
          bannerTone = 'super';
          bannerText = `${bannerText} · 4 BALDYS TRIED TO KICK ${actorLabel.toUpperCase()} — TOO FAT! BOUNCED OFF!`;
        } else if (baldyKicked) {
          bannerTone = 'error';
          bannerText = `${bannerText} · 4 BALDYS KICKED ${actorLabel.toUpperCase()} 10x & GENTLY PUT DOWN!`;
        } else if (newInjury) {
          bannerText = `${bannerText} · OUCH! ${newInjury.label.toUpperCase()}!`;
        }

        const advSnapshot = courtAdvantage;

        setAnimationEvent({
          id: evId,
          actor: activeActor,
          maestroClass: actorMaestro,
          move: selectedMove,
          success: true,
          pointsScored,
          foulAwarded: grantFreeThrow,
          injuredActor:
            timeOutThrownDef
              ? defenderTarget
              : newInjury && !baldyKicked
                ? activeActor
                : null,
          injuredLabel: timeOutThrownDef ? INJURY_CATALOG.SHOULDER_JAM.label : newInjury?.label,
          ankleBrokenActor: ankleBroken ? defenderTarget : null,
          baldyKickedActor: baldyKicked ? activeActor : null,
          baldyBouncedActor: baldyBlockedByFat ? activeActor : null,
          meteorInjuredActor: meteorBlasted ? defenderTarget : null,
          timeOutVariant,
          baldyBattleMad: timeOutBaldyMad,
          baldyCloneCount,
          rageRedScreen: selectedMove === 'CHAINSAW_TIME_OUT',
          coachCalled: obeyedCoach,
          courtAdvantage: advSnapshot,
          bannerText,
          bannerTone,
        });

        const moveLabel =
          selectedMove === 'FREE_THROW' ? 'Free Throw' : (moveDef?.label ?? selectedMove);

        const isSpecialStat =
          selectedMove === 'SUPER_SHOOT' ||
          selectedMove === 'HUSS_HUSS_HUSS' ||
          selectedMove === 'SHADOW_PHANTOM' ||
          selectedMove === 'BULL_METEOR_DUNK' ||
          selectedMove === 'SNIPE_LASER_THREE' ||
          selectedMove === 'FOODIE_EAT_BALL' ||
          selectedMove === 'FOODIE_FOOD_TOWER' ||
          selectedMove === 'SAMURAI_SLICE_BALL' ||
          selectedMove === 'CHAINSAW_DASH_SAW' ||
          selectedMove === 'CHAINSAW_TIME_OUT' ||
          selectedMove === 'ALIEN_BALDY_DUNK' ||
          selectedMove === 'ALIEN_CARO_KANN_DESTROYER';

        if (baldyBlockedByFat) {
          setLastPlayNote(
            `${actorLabel} obeyed Coach Sachio — 4 Baldys tried to kick Foodie, but Foodie is too fat and bounced them right off!`
          );
        } else if (baldyKicked) {
          setLastPlayNote(
            `${actorLabel} obeyed Coach Sachio — Baldy conjured 4 clones, kicked them 10 times like a ball, and gently put them down!`
          );
        } else if (selectedMove === 'RECOVER') {
          setLastPlayNote(`${actorLabel} completed Trainer Recovery and healed their injury!`);
        } else if (selectedMove === 'CHAINSAW_TIME_OUT') {
          if (timeOutVariant === 'HALF_COURT_SHOT') {
            setLastPlayNote(
              `TIME OUT! The screen turned red with fury — ${actorLabel} blasted a half-court shot for +${pointsScored} pts!`
            );
          } else if (timeOutBaldyMad) {
            setLastPlayNote(
              baldyCloneCount > 0
                ? `TIME OUT OVERUSED! Baldy summoned ${baldyCloneCount === 1 ? 'a Clone' : `${baldyCloneCount} Clones`} — click MUCH faster to win!`
                : `TIME OUT! ${actorLabel} threw the defender at Baldy — and BALDY IS MAD! Mash the button FAST to win!`
            );
          } else {
            setLastPlayNote(
              `TIME OUT! ${actorLabel} dribbled furiously, hurled the defender into Baldy, and scored +${pointsScored} pts!`
            );
          }
        } else if (selectedMove === 'CHAINSAW_DASH_SAW') {
          setLastPlayNote(
            `${actorLabel} revved the Chainsaw, dash-dodged past the defender, and hit a mid-air backflip shot for +${pointsScored} pts!`
          );
        } else if (selectedMove === 'ALIEN_CARO_KANN_DESTROYER') {
          setLastPlayNote(
            `${actorLabel} yelled "MY GAMBIT!! MY LEGACY!!" and obliterated the basketball into blazing shards for +${pointsScored} pts!`
          );
        } else if (selectedMove === 'ALIEN_BALDY_DUNK') {
          setLastPlayNote(
            `${actorLabel} shot an alien beam at Baldy—turning him furious so Baldy stormed the court and dunked it for +${pointsScored} pts!`
          );
        } else if (selectedMove === 'SAMURAI_SLICE_BALL') {
          setLastPlayNote(
            `${actorLabel} unsheathed a katana, sliced the basketball cleanly in half, and swished BOTH halves for +${pointsScored} pts!`
          );
        } else if (selectedMove === 'FOODIE_FOOD_TOWER') {
          setLastPlayNote(
            `${actorLabel} built a giant Food Tower, ate every bite, and fart-rocketed into the air for +${pointsScored} pts!`
          );
        } else if (selectedMove === 'FOODIE_EAT_BALL') {
          setLastPlayNote(
            `${actorLabel} swallowed the basketball whole, swelled up, and burp-cannoned it in for +${pointsScored} pts!`
          );
        } else if (selectedMove === 'BULL_METEOR_DUNK') {
          setLastPlayNote(
            `${actorLabel} dropped a blazing meteor that exploded, injuring nearby defenders for +${pointsScored} pts!`
          );
        } else if (selectedMove === 'HUSS_HUSS_HUSS') {
          setLastPlayNote(
            `${actorLabel} pulled off HUSS HUSS HUSS, broke the defender's ankles, and sank +${pointsScored} pts!`
          );
        } else if (pointsScored > 0) {
          setLastPlayNote(
            newInjury
              ? `${actorLabel} scored ${pointsScored} pts with ${moveLabel}, but suffered ${newInjury.label}!`
              : `${actorLabel} scored ${pointsScored} ${pointsScored === 1 ? 'point' : 'points'} with ${
                  selectedMove === 'FREE_THROW' ? 'a Free Throw' : moveLabel
                }!`
          );
        } else if (selectedMove === 'BLOCK') {
          setLastPlayNote(`${actorLabel} swatted the shot out of mid-air and won possession!`);
        } else if (selectedMove === 'STEAL') {
          setLastPlayNote(`${actorLabel} pulled off a clean steal!`);
        } else {
          setLastPlayNote(`${actorLabel} executed a ${moveLabel} to get closer to the rim.`);
        }

        if (pointsScored > 0) {
          setActorStats((prev) => ({
            ...prev,
            score: prev.score + pointsScored,
            shotsMade: prev.shotsMade + 1,
            threePointersMade: prev.threePointersMade + (selectedMove === 'THREE_POINT' ? 1 : 0),
            dunksMade: prev.dunksMade + (selectedMove === 'DUNK' ? 1 : 0),
            freeThrowsMade: prev.freeThrowsMade + (selectedMove === 'FREE_THROW' ? 1 : 0),
            superShootsMade: prev.superShootsMade + (isSpecialStat ? 1 : 0),
          }));
        } else if (selectedMove === 'BLOCK') {
          setActorStats((prev) => ({ ...prev, blocksMade: prev.blocksMade + 1 }));
        } else if (selectedMove === 'STEAL') {
          setActorStats((prev) => ({ ...prev, stealsMade: prev.stealsMade + 1 }));
        }

        setTurnPhase('FEEDBACK_ANIMATING');

        const animWait = obeyedCoach
          ? 3750
          : selectedMove === 'CHAINSAW_TIME_OUT'
            ? timeOutVariant === 'THROW_AT_BALDY'
              ? 2450
              : 2250
            : selectedMove === 'FOODIE_FOOD_TOWER' ||
                selectedMove === 'ALIEN_BALDY_DUNK' ||
                selectedMove === 'ALIEN_CARO_KANN_DESTROYER'
              ? 2200
              : selectedMove === 'BULL_METEOR_DUNK' ||
                  selectedMove === 'SAMURAI_SLICE_BALL' ||
                  selectedMove === 'CHAINSAW_DASH_SAW'
                ? 2050
                : selectedMove === 'FOODIE_EAT_BALL'
                  ? 1950
                  : isSpecialStat
                    ? 1750
                    : 1500;
        pendingTimeoutRef.current = window.setTimeout(() => {
          setFeedbackState(null);
          setCurrentQuestion(null);

          if (selectedMove === 'CHAINSAW_TIME_OUT' && timeOutBaldyMad) {
            setAnimationEvent(null);
            baldyBattleResolvedRef.current = false;
            setBaldyBattle({
              actor: activeActor,
              actorLabel,
              actorMaestro,
              powerMeter: baldyCloneCount > 0 ? 44 : 46,
              timeLeft: 5.5,
              tapCount: 0,
              strikePulseSeq: 0,
              cloneCount: baldyCloneCount,
              courtAdvantage: advSnapshot,
            });
            setLastPlayNote(
              baldyCloneCount > 0
                ? `BALDY SUMMONED ${baldyCloneCount === 1 ? 'A CLONE' : `${baldyCloneCount} CLONES`}!! Tap SUPER FAST (or Spacebar) to beat them for +3 PTS!`
                : `BALDY IS MAD!! Tap the button FAST (or press Spacebar) to beat Baldy and win +3 PTS!`
            );
            setTurnPhase('BALDY_BATTLE');
            return;
          }

          if (pointsScored > 0) {
            startReplaySequence({
              actor: activeActor,
              actorLabel,
              maestroClass: actorMaestro,
              move: selectedMove,
              moveLabel,
              pointsScored,
              grantFreeThrow,
              courtAdvantage: advSnapshot,
              timeOutVariant,
              rageRedScreen: selectedMove === 'CHAINSAW_TIME_OUT',
              bannerText,
              bannerTone,
            });
            return;
          }

          setFreeThrowPending(false);

          if (selectedMove === 'DRIBBLE' || selectedMove === 'RECOVER') {
            setCourtAdvantage((prev) => Math.min(2, prev + 1));
            refreshCoachCall(Boolean(newInjury || (selectedMove !== 'RECOVER' && actorCurrentInjury)));
            setTurnPhase('SELECT_MOVE');
          } else if (selectedMove === 'PASS') {
            setCourtAdvantage(2);
            refreshCoachCall(Boolean(newInjury || actorCurrentInjury));
            setTurnPhase('SELECT_MOVE');
          } else if (selectedMove === 'STEAL' || selectedMove === 'BLOCK') {
            setPossession(activeActor);
            setCurrentTurnPlayer(activeActor);
            setCourtAdvantage(1);
            refreshCoachCall(Boolean(newInjury || actorCurrentInjury));
            setTurnPhase('SELECT_MOVE');
          }
        }, animWait);
      } else {
        // WRONG ANSWER OR TIMEOUT
        const actorCurrentInjury = activeActor === 'PLAYER_1' ? p1Injury : oppInjury;
        const setActorInjury = activeActor === 'PLAYER_1' ? setP1Injury : setOppInjury;
        const newInjury = rollInjuryForMove(selectedMove, false, Boolean(actorCurrentInjury));
        if (newInjury) {
          setActorInjury(newInjury);
          sound.playInjury();
        } else {
          sound.playMoveFail();
          if (actorCurrentInjury) {
            setActorInjury((prev) =>
              prev && prev.turnsRemaining > 1
                ? { ...prev, turnsRemaining: prev.turnsRemaining - 1 }
                : null
            );
          }
        }

        const message = timedOut
          ? 'TIME EXPIRED! WRONG ANSWER! MOVE FAILED!'
          : 'WRONG ANSWER! MOVE FAILED!';

        setFeedbackState({
          answered: true,
          chosenAnswer,
          isCorrect: false,
          message,
        });

        const evId = eventCounterRef.current++;
        setAnimationEvent({
          id: evId,
          actor: activeActor,
          maestroClass: actorMaestro,
          move: selectedMove,
          success: false,
          pointsScored: 0,
          injuredActor: newInjury ? activeActor : null,
          injuredLabel: newInjury?.label,
          bannerText: newInjury
            ? `MOVE FAILED! ${actorLabel.toUpperCase()} INJURED (${newInjury.label.toUpperCase()})!`
            : 'WRONG ANSWER! MOVE FAILED!',
          bannerTone: 'error',
        });

        setLastPlayNote(
          newInjury
            ? `${actorLabel} missed the math play and landed hard (${newInjury.label})!`
            : `${actorLabel} missed the math challenge — move failed & turnover!`
        );
        setTurnPhase('FEEDBACK_ANIMATING');

        pendingTimeoutRef.current = window.setTimeout(() => {
          setFeedbackState(null);
          setCurrentQuestion(null);
          setFreeThrowPending(false);
          setCourtAdvantage(0);

          if (gameMode === 'PRACTICE') {
            setPossession('PLAYER_1');
            setCurrentTurnPlayer('PLAYER_1');
            refreshCoachCall(Boolean(newInjury || actorCurrentInjury));
            setTurnPhase('SELECT_MOVE');
          } else if (gameMode === 'CHALLENGE') {
            if (
              (selectedMove === 'STEAL' ||
                selectedMove === 'BLOCK' ||
                selectedMove === 'ALIEN_BACKUP_UFO') &&
              possession === 'AI'
            ) {
              runAIOffensivePlay();
            } else {
              rotateOpponentMaestro();
              setPossession('AI');
              setCurrentTurnPlayer('PLAYER_1');
              setTurnPhase('SELECT_MOVE');
            }
          } else {
            const nextPlayer: PlayerTeam =
              activeActor === 'PLAYER_1' ? 'PLAYER_2' : 'PLAYER_1';
            setPossession(nextPlayer);
            setCurrentTurnPlayer(nextPlayer);
            refreshCoachCall(nextPlayer === 'PLAYER_1' ? Boolean(p1Injury) : Boolean(oppInjury));
            setTurnPhase('SELECT_MOVE');
          }
        }, 1500);
      }
    },
    [
      currentQuestion,
      feedbackState,
      questionProgress,
      difficulty,
      currentTurnPlayer,
      gameMode,
      selectedMove,
      freeThrowPending,
      possession,
      p1Injury,
      oppInjury,
      coachDirective,
      rollInjuryForMove,
      runAIOffensivePlay,
      rotateOpponentMaestro,
      refreshCoachCall,
      player1Maestro,
      opponentMaestro,
      safeP1Name,
      safeP2Name,
      courtAdvantage,
      timeOutUseCount,
      startReplaySequence,
    ]
  );

  const getQuestionTotalTime = useCallback(() => {
    if (selectedMove === 'HUSS_HUSS_HUSS') return 17;
    const base = DIFFICULTY_CONFIG[difficulty].timeSeconds;
    const bonus =
      currentTurnPlayer === 'PLAYER_1'
        ? MAESTRO_CLASSES[player1Maestro].extraTimeSeconds
        : 0;
    const activeInjury = currentTurnPlayer === 'PLAYER_1' ? p1Injury : oppInjury;
    const penalty = activeInjury ? 2 : 0;
    return Math.max(5, base + bonus - penalty);
  }, [selectedMove, difficulty, currentTurnPlayer, player1Maestro, p1Injury, oppInjury]);

  // Question countdown timer (keeps ticking through multi-question transitions!)
  useEffect(() => {
    const isMultiPause =
      Boolean(feedbackState?.answered) &&
      feedbackState?.isCorrect &&
      questionProgress.current < questionProgress.total;

    if (
      screen !== 'GAMEPLAY' ||
      paused ||
      turnPhase !== 'SOLVE_MATH' ||
      (feedbackState?.answered && !isMultiPause)
    ) {
      return;
    }

    const id = window.setInterval(() => {
      setQuestionTimeLeft((prev) => {
        const next = Math.max(0, +(prev - 0.1).toFixed(1));
        const ceilVal = Math.ceil(next);
        if (ceilVal <= 3 && ceilVal > 0 && ceilVal !== lastTickIntRef.current) {
          lastTickIntRef.current = ceilVal;
          sound.playTick();
        }
        if (next <= 0) {
          window.clearInterval(id);
          resolveMathAnswer(null, true);
          return 0;
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(id);
  }, [screen, paused, turnPhase, feedbackState, questionProgress, resolveMathAnswer]);

  const handleSelectMove = (move: MoveType) => {
    if (turnPhase !== 'SELECT_MOVE') return;
    sound.unlock();
    sound.playClick();
    sound.playSneakerSqueak(0.03);

    const actor =
      gameMode === 'TWO_PLAYER' && (move === 'STEAL' || move === 'BLOCK')
        ? possession === 'PLAYER_1'
          ? 'PLAYER_2'
          : 'PLAYER_1'
        : possession === 'AI'
          ? 'PLAYER_1'
          : possession;

    setCurrentTurnPlayer(actor);
    setSelectedMove(move);
    const q = generateMathQuestion(difficulty);
    setCurrentQuestion(q);

    if (move === 'HUSS_HUSS_HUSS') {
      setQuestionProgress({ current: 1, total: 3 });
      setQuestionTimeLeft(17);
    } else {
      setQuestionProgress({ current: 1, total: 1 });
      const baseT = DIFFICULTY_CONFIG[difficulty].timeSeconds;
      const bonusT = actor === 'PLAYER_1' ? MAESTRO_CLASSES[player1Maestro].extraTimeSeconds : 0;
      const actorInj = actor === 'PLAYER_1' ? p1Injury : oppInjury;
      const injPenalty = actorInj ? 2 : 0;
      setQuestionTimeLeft(Math.max(5, baseT + bonusT - injPenalty));
    }

    lastTickIntRef.current = -1;
    setFeedbackState(null);
    setTurnPhase('SOLVE_MATH');
  };

  const handleUfoComplete = useCallback(
    (actor: PlayerTeam) => {
      const setActorStats = actor === 'PLAYER_1' ? setP1Stats : setOppStats;
      const actorLabel = actor === 'PLAYER_1' ? safeP1Name : safeP2Name;
      const actorMaestro = actor === 'PLAYER_1' ? player1Maestro : opponentMaestro;
      const pts = 3;

      setUfoPilotActor(null);
      setActorStats((prev) => ({
        ...prev,
        score: prev.score + pts,
        shotsMade: prev.shotsMade + 1,
        stealsMade: prev.stealsMade + 1,
        superShootsMade: prev.superShootsMade + 1,
      }));

      const bannerText = `${actorLabel.toUpperCase()} UFO STEAL & SCORE! +${pts} PTS!`;
      setLastPlayNote(
        `${actorLabel} piloted the Alien Spaceship, tractor-stole the ball, and scored +${pts} pts!`
      );

      startReplaySequence({
        actor,
        actorLabel,
        maestroClass: actorMaestro,
        move: 'ALIEN_BACKUP_UFO',
        moveLabel: 'Back Up (UFO)',
        pointsScored: pts,
        grantFreeThrow: false,
        courtAdvantage,
        bannerText,
        bannerTone: 'super',
      });
    },
    [courtAdvantage, opponentMaestro, player1Maestro, safeP1Name, safeP2Name, startReplaySequence]
  );

  const resolveBaldyBattle = useCallback(
    (won: boolean, snapshot: NonNullable<typeof baldyBattle>) => {
      if (baldyBattleResolvedRef.current) return;
      baldyBattleResolvedRef.current = true;
      clearPendingTimeout();
      setBaldyBattle(null);

      const setActorStats = snapshot.actor === 'PLAYER_1' ? setP1Stats : setOppStats;
      const setActorInjury = snapshot.actor === 'PLAYER_1' ? setP1Injury : setOppInjury;

      if (won) {
        sound.playBaldyBattleWin();
        const pts = 3;
        setActorStats((prev) => ({
          ...prev,
          score: prev.score + pts,
          shotsMade: prev.shotsMade + 1,
          superShootsMade: prev.superShootsMade + 1,
        }));
        const bannerText = `${snapshot.actorLabel.toUpperCase()} BEAT MAD BALDY!! +${pts} PTS!`;
        setLastPlayNote(
          `${snapshot.actorLabel} tapped fast enough to overpower Mad Baldy and drill a rage shot for +${pts} pts!`
        );
        setTurnPhase('FEEDBACK_ANIMATING');
        const evId = eventCounterRef.current++;
        setAnimationEvent({
          id: evId,
          actor: snapshot.actor,
          maestroClass: snapshot.actorMaestro,
          move: 'CHAINSAW_TIME_OUT',
          success: true,
          pointsScored: pts,
          timeOutVariant: 'HALF_COURT_SHOT',
          rageRedScreen: true,
          courtAdvantage: snapshot.courtAdvantage,
          bannerText,
          bannerTone: 'super',
        });

        pendingTimeoutRef.current = window.setTimeout(() => {
          startReplaySequence({
            actor: snapshot.actor,
            actorLabel: snapshot.actorLabel,
            maestroClass: snapshot.actorMaestro,
            move: 'CHAINSAW_TIME_OUT',
            moveLabel: 'Time Out (KO Baldy)',
            pointsScored: pts,
            grantFreeThrow: false,
            courtAdvantage: snapshot.courtAdvantage,
            timeOutVariant: 'HALF_COURT_SHOT',
            rageRedScreen: true,
            bannerText,
            bannerTone: 'super',
          });
        }, 2150);
      } else {
        sound.playBaldyBattleLose();
        const kickInfo = INJURY_CATALOG.BALDY_KICK;
        setActorInjury({
          type: 'BALDY_KICK',
          label: kickInfo.label,
          effectSummary: kickInfo.effectSummary,
          turnsRemaining: kickInfo.turns,
        });
        setLastPlayNote(
          `Mad Baldy overpowered ${snapshot.actorLabel}! Injured (${kickInfo.label}) & turnover!`
        );
        setTurnPhase('FEEDBACK_ANIMATING');
        const evId = eventCounterRef.current++;
        setAnimationEvent({
          id: evId,
          actor: snapshot.actor,
          maestroClass: snapshot.actorMaestro,
          move: 'CHAINSAW_TIME_OUT',
          success: false,
          pointsScored: 0,
          rageRedScreen: true,
          injuredActor: snapshot.actor,
          injuredLabel: kickInfo.label,
          bannerText: `BALDY WON THE CLASH! ${snapshot.actorLabel.toUpperCase()} INJURED & TURNOVER!`,
          bannerTone: 'error',
        });

        pendingTimeoutRef.current = window.setTimeout(() => {
          setAnimationEvent(null);
          setFreeThrowPending(false);
          setCourtAdvantage(0);
          if (gameMode === 'PRACTICE') {
            setPossession('PLAYER_1');
            setCurrentTurnPlayer('PLAYER_1');
            refreshCoachCall(true);
            setTurnPhase('SELECT_MOVE');
          } else if (gameMode === 'CHALLENGE') {
            rotateOpponentMaestro();
            setPossession('AI');
            setCurrentTurnPlayer('PLAYER_1');
            setTurnPhase('SELECT_MOVE');
          } else {
            const nextPlayer: PlayerTeam =
              snapshot.actor === 'PLAYER_1' ? 'PLAYER_2' : 'PLAYER_1';
            setPossession(nextPlayer);
            setCurrentTurnPlayer(nextPlayer);
            refreshCoachCall(nextPlayer === 'PLAYER_1' ? Boolean(p1Injury) : true);
            setTurnPhase('SELECT_MOVE');
          }
        }, 1700);
      }
    },
    [
      clearPendingTimeout,
      gameMode,
      p1Injury,
      refreshCoachCall,
      rotateOpponentMaestro,
      startReplaySequence,
    ]
  );

  // Interactive fast-tap Baldy Battle loop
  useEffect(() => {
    if (
      screen !== 'GAMEPLAY' ||
      paused ||
      turnPhase !== 'BALDY_BATTLE' ||
      !baldyBattle
    ) {
      return;
    }

    const id = window.setInterval(() => {
      setBaldyBattle((prev) => {
        if (!prev || baldyBattleResolvedRef.current) return prev;
        const dt = 0.05;
        const pushbackRate =
          prev.cloneCount >= 3
            ? 42
            : prev.cloneCount === 2
              ? 35
              : prev.cloneCount === 1
                ? 28
                : 16;
        const nextTime = Math.max(0, +(prev.timeLeft - dt).toFixed(2));
        const nextMeter = Math.max(0, Math.min(100, prev.powerMeter - pushbackRate * dt));
        const nextState = {
          ...prev,
          timeLeft: nextTime,
          powerMeter: nextMeter,
        };
        if (nextMeter >= 100) {
          window.setTimeout(() => resolveBaldyBattle(true, nextState), 0);
        } else if (nextTime <= 0) {
          const won = nextMeter >= 55;
          window.setTimeout(() => resolveBaldyBattle(won, nextState), 0);
        }
        return nextState;
      });
    }, 50);

    return () => window.clearInterval(id);
  }, [screen, paused, turnPhase, baldyBattle, resolveBaldyBattle]);

  const handleBaldyMashStrike = useCallback(() => {
    if (turnPhase !== 'BALDY_BATTLE' || paused || baldyBattleResolvedRef.current) return;
    sound.playBaldyBattleClash();
    setBaldyBattle((prev) => {
      if (!prev || baldyBattleResolvedRef.current) return prev;
      const tapGain =
        prev.cloneCount >= 3
          ? 5.2
          : prev.cloneCount === 2
            ? 5.8
            : prev.cloneCount === 1
              ? 6.5
              : 9.5;
      const nextMeter = Math.min(100, prev.powerMeter + tapGain);
      const nextState = {
        ...prev,
        powerMeter: nextMeter,
        tapCount: prev.tapCount + 1,
        strikePulseSeq: prev.strikePulseSeq + 1,
      };
      if (nextMeter >= 100) {
        window.setTimeout(() => resolveBaldyBattle(true, nextState), 0);
      }
      return nextState;
    });
  }, [turnPhase, paused, resolveBaldyBattle]);

  const handleToggleMute = () => {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
  };

  const handleToggleMusic = () => {
    sound.unlock();
    const next = !musicMuted;
    sound.setMusicMuted(next);
    setMusicMuted(next);
  };

  if (screen === 'INTRO') {
    return (
      <IntroSequence
        muted={muted}
        onToggleMute={handleToggleMute}
        onFinishIntro={() => setScreen('MAIN_MENU')}
        onQuickPlay={() => setScreen('CHOOSE_MODE')}
      />
    );
  }

  if (screen === 'MAIN_MENU') {
    return (
      <MainMenu
        player1Name={player1Name}
        coachDollars={coachDollars}
        onChangePlayer1Name={setPlayer1Name}
        onStart={() => {
          sound.unlock();
          sound.playClick();
          setScreen('CHOOSE_MODE');
        }}
        onQuickMode={(mode) => {
          sound.unlock();
          sound.playClick();
          setGameMode(mode);
          setScreen('CHOOSE_DIFFICULTY');
        }}
        onWatchIntro={() => {
          sound.unlock();
          sound.playClick();
          setScreen('INTRO');
        }}
      />
    );
  }

  if (screen === 'CHOOSE_MODE') {
    return (
      <ModeSelectScreen
        selectedMode={gameMode}
        onSelectMode={(mode) => {
          sound.playClick();
          setGameMode(mode);
          setScreen('CHOOSE_DIFFICULTY');
        }}
        onBack={() => {
          sound.playClick();
          setScreen('MAIN_MENU');
        }}
      />
    );
  }

  if (screen === 'CHOOSE_DIFFICULTY') {
    return (
      <DifficultySelectScreen
        selectedMode={gameMode}
        selectedDifficulty={difficulty}
        selectedMaestro={player1Maestro}
        matchMinutes={matchMinutes}
        player1Name={player1Name}
        player2Name={player2Name}
        onChangeMaestro={(m) => {
          sound.unlock();
          sound.playMaestroCue(m);
          setPlayer1Maestro(m);
        }}
        onChangePlayer1Name={setPlayer1Name}
        onChangePlayer2Name={setPlayer2Name}
        onChangeMatchMinutes={(m) => {
          sound.playClick();
          setMatchMinutes(m);
        }}
        onSelectDifficulty={(diff) => startMatch(gameMode, diff, matchMinutes)}
        onBack={() => {
          sound.playClick();
          setScreen('CHOOSE_MODE');
        }}
      />
    );
  }

  if (screen === 'GAME_OVER') {
    return (
      <GameOverScreen
        gameMode={gameMode}
        difficulty={difficulty}
        player1Name={safeP1Name}
        player2Name={safeP2Name}
        player1Maestro={player1Maestro}
        opponentMaestro={opponentMaestro}
        coachDollars={coachDollars}
        player1Stats={p1Stats}
        opponentStats={oppStats}
        onPlayAgain={() => startMatch(gameMode, difficulty, matchMinutes)}
        onMainMenu={() => {
          sound.playClick();
          setScreen('MAIN_MENU');
        }}
      />
    );
  }

  const activeStats = currentTurnPlayer === 'PLAYER_2' ? oppStats : p1Stats;
  const isRageRedActive =
    turnPhase === 'BALDY_BATTLE' || Boolean(animationEvent?.rageRedScreen);
  const baldyBattleVisualState: BaldyBattleVisualState | null =
    turnPhase === 'BALDY_BATTLE' && baldyBattle
      ? {
          active: true,
          actor: baldyBattle.actor,
          powerMeter: baldyBattle.powerMeter,
          strikePulseSeq: baldyBattle.strikePulseSeq,
          cloneCount: baldyBattle.cloneCount,
        }
      : null;

  return (
    <main
      className={`relative mx-auto flex min-h-screen max-w-6xl flex-col gap-3 px-3 py-3 sm:px-5 sm:py-4 transition-colors duration-300 ${
        isRageRedActive ? 'bg-red-950/40' : ''
      }`}
    >
      {isRageRedActive && (
        <div
          className="pointer-events-none fixed inset-0 z-30"
          style={{
            background:
              'radial-gradient(circle at center, rgba(185, 28, 28, 0.08) 45%, rgba(220, 38, 38, 0.52) 100%)',
          }}
          aria-hidden="true"
        />
      )}
      <ScoreboardHUD
        gameMode={gameMode}
        difficulty={difficulty}
        player1Name={safeP1Name}
        player2Name={safeP2Name}
        player1Maestro={player1Maestro}
        player1Score={p1Stats.score}
        opponentScore={oppStats.score}
        timeLeftSeconds={timeLeftSeconds}
        possession={possession}
        currentTurnPlayer={currentTurnPlayer}
        player1Injury={p1Injury}
        opponentInjury={oppInjury}
        muted={muted}
        musicMuted={musicMuted}
        onToggleMute={handleToggleMute}
        onToggleMusic={handleToggleMusic}
        onPause={() => {
          sound.playClick();
          if (turnPhase === 'REPLAY') {
            clearPendingTimeout();
          }
          setPaused(true);
        }}
      />

      <Court3D
        possession={possession}
        gameMode={gameMode}
        difficulty={difficulty}
        player1Name={safeP1Name}
        player2Name={safeP2Name}
        player1Maestro={player1Maestro}
        opponentMaestro={opponentMaestro}
        player1Score={p1Stats.score}
        opponentScore={oppStats.score}
        timeLeftSeconds={timeLeftSeconds}
        questionTimeLeft={turnPhase === 'SOLVE_MATH' ? questionTimeLeft : null}
        courtAdvantage={courtAdvantage}
        player1Injury={p1Injury}
        opponentInjury={oppInjury}
        coachActive={turnPhase === 'SELECT_MOVE' && Boolean(coachDirective)}
        ufoPilotActor={turnPhase === 'UFO_PILOT' ? ufoPilotActor : null}
        ufoInputRef={ufoInputRef}
        onUfoStatusChange={setUfoStatus}
        onUfoComplete={handleUfoComplete}
        rageRedActive={isRageRedActive}
        baldyBattleState={baldyBattleVisualState}
        animationEvent={animationEvent}
        paused={paused}
      />

      {/* Clean Play-by-Play & Streak Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs sm:text-sm text-slate-300">
        <span className="font-medium">{lastPlayNote}</span>
        <div className="flex items-center gap-3 text-slate-400 tabular-nums">
          <span>Streak: {activeStats.currentStreak}</span>
          <span aria-hidden="true">·</span>
          <span>
            Accuracy:{' '}
            {activeStats.questionsAttempted > 0
              ? Math.round((activeStats.questionsCorrect / activeStats.questionsAttempted) * 100)
              : 0}
            %
          </span>
        </div>
      </div>

      {/* Interactive Control Area */}
      {turnPhase === 'BALDY_BATTLE' && baldyBattle ? (
        <BaldyBattlePanel
          fighterName={baldyBattle.actorLabel}
          powerMeter={baldyBattle.powerMeter}
          timeLeft={baldyBattle.timeLeft}
          tapCount={baldyBattle.tapCount}
          cloneCount={baldyBattle.cloneCount}
          onMashStrike={handleBaldyMashStrike}
        />
      ) : turnPhase === 'UFO_PILOT' && ufoPilotActor ? (
        <UfoControlPanel
          pilotName={ufoPilotActor === 'PLAYER_1' ? safeP1Name : safeP2Name}
          status={ufoStatus}
          inputRef={ufoInputRef}
          onTriggerAction={() => {
            ufoInputRef.current.actionSeq += 1;
          }}
        />
      ) : turnPhase === 'SOLVE_MATH' || (turnPhase === 'FEEDBACK_ANIMATING' && currentQuestion) ? (
        currentQuestion && (
          <MathModalPanel
            question={currentQuestion}
            questionProgress={questionProgress}
            selectedMove={selectedMove}
            currentTurnPlayer={currentTurnPlayer}
            player1Name={safeP1Name}
            player2Name={safeP2Name}
            timeRemaining={questionTimeLeft}
            totalTime={getQuestionTotalTime()}
            feedbackState={feedbackState}
            onSelectAnswer={(choice) => resolveMathAnswer(choice, false)}
          />
        )
      ) : turnPhase === 'REPLAY' && activeReplay ? (
        <section className="animate-pop-in rounded-xl border border-amber-500/50 bg-[#111827] p-4 sm:p-5 shadow-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-amber-400 uppercase tracking-wider">
                Instant Replay · 0.5x Slow Motion
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white mt-0.5">
                {activeReplay.actorLabel} — {activeReplay.moveLabel} (+{activeReplay.pointsScored}{' '}
                {activeReplay.pointsScored === 1 ? 'PT' : 'PTS'})
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Clock paused during broadcast highlight.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  startReplaySequence(activeReplay);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <span>Rewatch Replay</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  finishReplay(activeReplay);
                }}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-amber-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <span>Skip Replay</span>
              </button>
            </div>
          </div>
        </section>
      ) : turnPhase === 'AI_THINKING' ? (
        <section className="rounded-xl border border-slate-800 bg-[#111827] p-5 text-center">
          <div className="font-display text-2xl font-bold text-white">
            {MAESTRO_CLASSES[opponentMaestro].name} Attacking the Hoop...
          </div>
          <p className="text-sm text-slate-400 mt-1">Watch the play unfold on the court.</p>
        </section>
      ) : (
        <MoveSelector
          gameMode={gameMode}
          possession={possession}
          currentTurnPlayer={currentTurnPlayer}
          player1Name={safeP1Name}
          player2Name={safeP2Name}
          player1Maestro={player1Maestro}
          opponentMaestro={opponentMaestro}
          teammateMaestro={teammateMaestro}
          onChangeTeammateMaestro={(m) => {
            sound.unlock();
            sound.playMaestroCue(m);
            setTeammateMaestro(m);
          }}
          player1Injury={p1Injury}
          opponentInjury={oppInjury}
          coachDirective={
            gameMode === 'CHALLENGE' && possession === 'AI' ? null : coachDirective
          }
          courtAdvantage={courtAdvantage}
          freeThrowPending={freeThrowPending}
          disabled={turnPhase !== 'SELECT_MOVE'}
          onSelectMove={handleSelectMove}
          onDefendOpponentPlay={() => {
            sound.playClick();
            runAIOffensivePlay();
          }}
        />
      )}

      {paused && (
        <PauseModal
          onResume={() => {
            sound.playClick();
            setPaused(false);
            if (turnPhase === 'REPLAY' && activeReplay) {
              finishReplay(activeReplay);
            }
          }}
          onRestart={() => startMatch(gameMode, difficulty, matchMinutes)}
          onChangeSetup={() => {
            clearPendingTimeout();
            setActiveReplay(null);
            setAnimationEvent(null);
            setUfoPilotActor(null);
            setBaldyBattle(null);
            setPaused(false);
            setScreen('CHOOSE_MODE');
          }}
          onQuit={() => {
            clearPendingTimeout();
            setActiveReplay(null);
            setAnimationEvent(null);
            setUfoPilotActor(null);
            setBaldyBattle(null);
            setPaused(false);
            setScreen('MAIN_MENU');
          }}
        />
      )}
    </main>
  );
}
