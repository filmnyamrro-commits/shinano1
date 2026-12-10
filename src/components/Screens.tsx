import React, { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Banknote,
  ChevronRight,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import {
  Difficulty,
  DIFFICULTY_CONFIG,
  GameMode,
  MAESTRO_CLASSES,
  MAESTRO_LIST,
  MaestroClass,
  TeamStats,
} from '../types/game';
import { sound } from '../utils/sound';
import { VictoryStage3D } from './VictoryStage3D';

interface MainMenuProps {
  player1Name: string;
  coachDollars: number;
  onChangePlayer1Name: (name: string) => void;
  onStart: () => void;
  onQuickMode: (mode: GameMode) => void;
  onWatchIntro: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  player1Name,
  coachDollars,
  onChangePlayer1Name,
  onStart,
  onQuickMode,
  onWatchIntro,
}) => {
  return (
    <div className="mx-auto flex min-h-[88vh] max-w-5xl flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-10 shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold tracking-wider text-orange-400 uppercase mb-2">
              Math Basketball Challenge
            </p>
            <h1 className="font-display text-6xl sm:text-7xl font-extrabold tracking-tight text-white leading-[0.95] text-balance">
              SHINANO
            </h1>
            <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-xl">
              Step onto the hardwood where every bucket starts with fast thinking. Choose your
              move—Shoot, Dunk, Layup, Three-Pointer, Huss Huss Huss, Dribble, Pass, or Steal—and
              solve the math challenge before the shot clock expires.
            </p>

            <div className="mt-5 flex flex-wrap items-end gap-4">
              <div className="w-full max-w-xs">
                <label
                  htmlFor="main-player-name"
                  className="block text-xs font-semibold text-slate-400 mb-1.5"
                >
                  Player Name
                </label>
                <input
                  id="main-player-name"
                  type="text"
                  maxLength={16}
                  value={player1Name}
                  onChange={(e) => onChangePlayer1Name(e.target.value)}
                  placeholder="Enter player name"
                  className="w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                />
              </div>

              {coachDollars > 0 && (
                <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-950/50 px-3.5 py-2 text-xs font-bold text-emerald-300">
                  <Banknote className="h-4 w-4 text-emerald-400" />
                  <span>Coach Sachio Payouts: ${coachDollars}</span>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onStart}
                className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-orange-600 px-7 py-3 text-base font-bold text-white hover:bg-orange-500 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <Play className="h-5 w-5 fill-current" />
                <span>Play Game</span>
              </button>
              <button
                type="button"
                onClick={() => onQuickMode('PRACTICE')}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <span>Quick Practice</span>
              </button>
              <button
                type="button"
                onClick={onWatchIntro}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-slate-700 bg-[#090E1A] px-4 py-3 text-sm font-semibold text-amber-300 hover:border-amber-500/60 hover:bg-slate-900 transition-colors cursor-pointer"
              >
                <span>Watch Intro</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#090E1A] p-5 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">How to Play</h2>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-3">
                <span className="font-mono-score text-xs font-bold text-orange-400 mt-0.5">01</span>
                <span>Select a basketball move on offense or defense.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono-score text-xs font-bold text-orange-400 mt-0.5">02</span>
                <span>Answer the math problem correctly before the countdown ends.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono-score text-xs font-bold text-orange-400 mt-0.5">03</span>
                <span>Correct answers unlock the animated move and score 1, 2, or 3 points.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono-score text-xs font-bold text-orange-400 mt-0.5">04</span>
                <span>Wrong answers fail the move and turn the ball over to your opponent.</span>
              </li>
            </ul>
            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
              <span>Free Throw: 1 pt</span>
              <span aria-hidden="true">·</span>
              <span>Shot / Dunk / Layup: 2 pts</span>
              <span aria-hidden="true">·</span>
              <span>Three-Pointer: 3 pts</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ModeSelectProps {
  selectedMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onBack: () => void;
}

export const ModeSelectScreen: React.FC<ModeSelectProps> = ({
  selectedMode,
  onSelectMode,
  onBack,
}) => {
  const modes: {
    id: GameMode;
    title: string;
    subtitle: string;
    detail: string;
    icon: React.ReactNode;
  }[] = [
    {
      id: 'PRACTICE',
      title: 'Practice Mode',
      subtitle: 'Solo Training',
      detail: 'Play alone on the court, try every move, and build math accuracy with no opponent pressure.',
      icon: <User className="h-6 w-6 text-blue-400" />,
    },
    {
      id: 'CHALLENGE',
      title: 'Challenge Mode',
      subtitle: 'Player vs AI Opponent',
      detail: 'Go head-to-head against a smart AI rival that attacks the rim whenever you miss a question.',
      icon: <Shield className="h-6 w-6 text-orange-400" />,
    },
    {
      id: 'TWO_PLAYER',
      title: 'Two Player Mode',
      subtitle: 'Local Turn-Based Match',
      detail: 'Player 1 and Player 2 take turns solving questions and trading buckets on the same screen.',
      icon: <Users className="h-6 w-6 text-emerald-400" />,
    },
  ];

  return (
    <div className="mx-auto flex min-h-[88vh] max-w-4xl flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white mb-5 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Main Menu</span>
        </button>

        <h1 className="font-display text-4xl font-extrabold text-white tracking-tight">
          Choose Game Mode
        </h1>
        <p className="text-sm text-slate-300 mt-1">
          Pick how you want to compete before setting your math difficulty.
        </p>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {modes.map((m) => {
            const active = selectedMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSelectMode(m.id)}
                className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  active
                    ? 'border-orange-500 bg-[#182238]'
                    : 'border-slate-800 bg-[#090E1A] hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    {m.icon}
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </div>
                  <div className="text-xs font-medium text-slate-400">{m.subtitle}</div>
                  <h2 className="font-display text-2xl font-bold text-white mt-0.5">{m.title}</h2>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">{m.detail}</p>
                </div>
                <div className="mt-5 text-sm font-bold text-orange-400">
                  Select {m.title} →
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface DifficultySelectProps {
  selectedMode: GameMode;
  selectedDifficulty: Difficulty;
  selectedMaestro: MaestroClass;
  matchMinutes: number;
  player1Name: string;
  player2Name: string;
  onChangeMaestro: (maestro: MaestroClass) => void;
  onChangePlayer1Name: (name: string) => void;
  onChangePlayer2Name: (name: string) => void;
  onChangeMatchMinutes: (mins: number) => void;
  onSelectDifficulty: (diff: Difficulty) => void;
  onBack: () => void;
}

export const DifficultySelectScreen: React.FC<DifficultySelectProps> = ({
  selectedMode,
  selectedDifficulty,
  selectedMaestro,
  matchMinutes,
  player1Name,
  player2Name,
  onChangeMaestro,
  onChangePlayer1Name,
  onChangePlayer2Name,
  onChangeMatchMinutes,
  onSelectDifficulty,
  onBack,
}) => {
  const levels: Difficulty[] = ['EASY', 'MEDIUM', 'HARD'];

  return (
    <div className="mx-auto flex min-h-[88vh] max-w-6xl flex-col justify-center px-4 py-8">
      <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white mb-5 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Game Mode</span>
        </button>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-orange-400">
              {selectedMode === 'PRACTICE'
                ? 'Practice Mode'
                : selectedMode === 'CHALLENGE'
                  ? 'Challenge Mode'
                  : 'Two Player Mode'}
            </p>
            <h1 className="font-display text-4xl font-extrabold text-white tracking-tight">
              Choose Difficulty
            </h1>
          </div>

          {/* Match Duration Selector */}
          <div className="flex items-center gap-2 rounded-lg border border-slate-800 bg-[#090E1A] p-1">
            {[1, 2, 3].map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => onChangeMatchMinutes(mins)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  matchMinutes === mins
                    ? 'bg-orange-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {mins} Min Match
              </button>
            ))}
          </div>
        </div>

        {/* Player Name Inputs */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="setup-p1-name"
              className="block text-xs font-semibold text-slate-400 mb-1.5"
            >
              {selectedMode === 'TWO_PLAYER' ? 'Player 1 Name' : 'Player Name'}
            </label>
            <input
              id="setup-p1-name"
              type="text"
              maxLength={16}
              value={player1Name}
              onChange={(e) => onChangePlayer1Name(e.target.value)}
              placeholder="Shinano"
              className="w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3.5 py-2 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
            />
          </div>

          {selectedMode === 'TWO_PLAYER' && (
            <div>
              <label
                htmlFor="setup-p2-name"
                className="block text-xs font-semibold text-slate-400 mb-1.5"
              >
                Player 2 Name
              </label>
              <input
                id="setup-p2-name"
                type="text"
                maxLength={16}
                value={player2Name}
                onChange={(e) => onChangePlayer2Name(e.target.value)}
                placeholder="Player 2"
                className="w-full rounded-lg border border-slate-700 bg-[#090E1A] px-3.5 py-2 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-orange-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
              />
            </div>
          )}
        </div>

        {/* Maestro Class Selector */}
        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-2 mb-2.5">
            <h2 className="font-display text-2xl font-bold text-white">
              Choose Maestro Class
            </h2>
            <span className="text-xs text-slate-400">
              Seven Maestros control the court
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {MAESTRO_LIST.map((m) => {
              const active = selectedMaestro === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onChangeMaestro(m.id)}
                  className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                    active
                      ? 'border-orange-500 bg-[#182238]'
                      : 'border-slate-800 bg-[#090E1A] hover:border-slate-600'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="h-3.5 w-3.5 rounded-sm border border-white/25"
                        style={{ backgroundColor: m.jerseyColor }}
                      />
                      <span className="text-[11px] font-bold text-orange-400 uppercase">
                        {m.role}
                      </span>
                    </div>
                    <div className="font-display text-2xl font-extrabold text-white mt-1.5">
                      {m.name}
                    </div>
                    <div className="text-xs font-medium text-slate-400 mt-0.5">
                      {m.specialty}
                    </div>
                    <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                      {m.perkSummary}
                    </p>
                    <div className="mt-2.5 rounded border border-slate-800 bg-[#0b1222] px-2.5 py-1 text-[11px] font-semibold text-amber-300">
                      Special Move: {m.specialMoveLabel}
                    </div>
                  </div>
                  <div className="mt-3 text-xs font-bold text-orange-400">
                    {active ? 'Selected Class' : `Pick ${m.name}`}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {levels.map((level) => {
            const cfg = DIFFICULTY_CONFIG[level];
            const isActive = selectedDifficulty === level;
            const accentText =
              level === 'EASY'
                ? 'text-emerald-400'
                : level === 'MEDIUM'
                  ? 'text-amber-400'
                  : 'text-red-400';

            return (
              <button
                key={level}
                type="button"
                onClick={() => onSelectDifficulty(level)}
                className={`flex flex-col justify-between rounded-xl border p-5 text-left transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
                  isActive
                    ? 'border-orange-500 bg-[#182238]'
                    : 'border-slate-800 bg-[#090E1A] hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`font-display text-3xl font-extrabold ${accentText}`}>
                      {cfg.label.toUpperCase()}
                    </span>
                    <span className="font-mono-score text-sm font-bold text-slate-200">
                      {cfg.timeSeconds}s / Q
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 mt-3 leading-relaxed">{cfg.description}</p>

                  <div className="mt-4 pt-3 border-t border-slate-800 space-y-1.5 text-xs text-slate-400">
                    <div>{cfg.operations}</div>
                    <div>{cfg.numberRange}</div>
                  </div>
                </div>

                <div className="mt-5 inline-flex items-center gap-1.5 text-sm font-bold text-orange-400">
                  <span>Tip Off on {cfg.label}</span>
                  <ChevronRight className="h-4 w-4" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onChangeSetup: () => void;
  onQuit: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onChangeSetup,
  onQuit,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div className="animate-pop-in w-full max-w-sm rounded-2xl border border-slate-700 bg-[#111827] p-6 shadow-2xl">
        <h2 id="pause-title" className="font-display text-3xl font-extrabold text-white text-center">
          GAME PAUSED
        </h2>
        <p className="text-sm text-slate-400 text-center mt-1 mb-6">
          Catch your breath or adjust your match.
        </p>

        <div className="space-y-3">
          <button
            type="button"
            onClick={onResume}
            className="w-full min-h-[46px] rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-500 transition-colors cursor-pointer"
          >
            Resume Match
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full min-h-[46px] rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Restart Match
          </button>
          <button
            type="button"
            onClick={onChangeSetup}
            className="w-full min-h-[46px] rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 transition-colors cursor-pointer"
          >
            Change Mode / Difficulty
          </button>
          <button
            type="button"
            onClick={onQuit}
            className="w-full min-h-[46px] rounded-lg border border-slate-800 bg-[#090E1A] px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white hover:border-slate-600 transition-colors cursor-pointer"
          >
            Quit to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  player1Name: string;
  player2Name: string;
  player1Maestro: MaestroClass;
  opponentMaestro: MaestroClass;
  coachDollars: number;
  player1Stats: TeamStats;
  opponentStats: TeamStats;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

export const GameOverScreen: React.FC<GameOverProps> = ({
  gameMode,
  difficulty,
  player1Name,
  player2Name,
  player1Maestro,
  opponentMaestro,
  coachDollars,
  player1Stats,
  opponentStats,
  onPlayAgain,
  onMainMenu,
}) => {
  const [ceremonyTrigger, setCeremonyTrigger] = useState(1);

  const p1Accuracy =
    player1Stats.questionsAttempted > 0
      ? Math.round((player1Stats.questionsCorrect / player1Stats.questionsAttempted) * 100)
      : 0;

  const maestroName = MAESTRO_CLASSES[player1Maestro].name;
  let headline = 'PRACTICE COMPLETE';
  let subline = `${player1Name} (${maestroName}) finished ${DIFFICULTY_CONFIG[difficulty].label} training.`;
  let humanWinner: { name: string; maestro: MaestroClass } | null = null;

  if (gameMode !== 'PRACTICE') {
    const oppName = gameMode === 'TWO_PLAYER' ? player2Name : 'AI Opponent';
    if (player1Stats.score > opponentStats.score) {
      headline = `${player1Name.toUpperCase()} WINS!`;
      subline = `${player1Name} defeated ${oppName} ${player1Stats.score} – ${opponentStats.score}.`;
      humanWinner = { name: player1Name, maestro: player1Maestro };
    } else if (opponentStats.score > player1Stats.score) {
      headline = `${oppName.toUpperCase()} WINS!`;
      subline = `${oppName} took the win ${opponentStats.score} – ${player1Stats.score}.`;
      if (gameMode === 'TWO_PLAYER') {
        humanWinner = { name: player2Name, maestro: opponentMaestro };
      }
    } else {
      headline = 'OVERTIME DRAW!';
      subline = `Deadlocked at ${player1Stats.score} – ${opponentStats.score}!`;
    }
  }

  return (
    <div className="mx-auto flex min-h-[88vh] max-w-4xl flex-col justify-center px-4 py-8">
      <div className="animate-pop-in rounded-2xl border border-slate-800 bg-[#111827] p-6 sm:p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-amber-500/20 text-amber-400 mb-3">
            {gameMode === 'PRACTICE' ? <Award className="h-8 w-8" /> : <Trophy className="h-8 w-8" />}
          </div>
          <h1 className="font-display text-5xl font-extrabold text-white tracking-tight">
            {headline}
          </h1>
          <p className="text-base text-slate-300 mt-1">{subline}</p>
        </div>

        {/* 3D Championship Trophy Lift & Coach Sachio $1 Payout Ceremony */}
        {humanWinner && (
          <div className="mt-6 space-y-3">
            <VictoryStage3D
              winnerName={humanWinner.name}
              winnerMaestro={humanWinner.maestro}
              ceremonyTrigger={ceremonyTrigger}
            />

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-emerald-500/50 bg-[#082218] px-4 py-3.5 shadow-md">
              <div className="flex items-center gap-3.5">
                {/* Crisp $1 Bill Badge */}
                <div className="flex h-12 w-24 shrink-0 flex-col items-center justify-center rounded-md border-2 border-emerald-400 bg-emerald-100 text-emerald-950 shadow-inner">
                  <span className="font-display text-xl font-black leading-none">$1</span>
                  <span className="text-[8px] font-extrabold tracking-wider uppercase">
                    SACHIO DOLLAR
                  </span>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Trophy Lifted · Paid +$1 Cash!</span>
                  </div>
                  <p className="text-sm font-bold text-white mt-0.5">
                    {humanWinner.name} lifts the Championship Trophy & Coach Sachio pays you $1!
                  </p>
                  <p className="text-xs text-emerald-200/80">
                    Total Earned from Coach Sachio: <span className="font-bold text-emerald-300">${coachDollars}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  sound.unlock();
                  sound.playVictoryCeremony();
                  setCeremonyTrigger((c) => c + 1);
                }}
                className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Lift Trophy & Pay $1</span>
              </button>
            </div>
          </div>
        )}

        {/* Final Score Cards */}
        <div
          className={`mt-6 grid gap-4 ${
            gameMode === 'PRACTICE' ? 'grid-cols-1' : 'grid-cols-2'
          }`}
        >
          <div className="rounded-xl border border-slate-800 bg-[#090E1A] p-4 text-center">
            <div className="text-xs font-semibold text-blue-400">
              {player1Name}
            </div>
            <div className="font-mono-score text-5xl font-bold text-white mt-1">
              {player1Stats.score}
            </div>
          </div>

          {gameMode !== 'PRACTICE' && (
            <div className="rounded-xl border border-slate-800 bg-[#090E1A] p-4 text-center">
              <div className="text-xs font-semibold text-red-400">
                {gameMode === 'TWO_PLAYER' ? player2Name : 'AI Opponent'}
              </div>
              <div className="font-mono-score text-5xl font-bold text-white mt-1">
                {opponentStats.score}
              </div>
            </div>
          )}
        </div>

        {/* Stats Breakdown */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-800 bg-[#090E1A] p-3 text-center">
            <div className="text-xs text-slate-400">Math Accuracy</div>
            <div className="font-mono-score text-2xl font-bold text-emerald-400 mt-0.5">
              {p1Accuracy}%
            </div>
            <div className="text-[11px] text-slate-500">
              {player1Stats.questionsCorrect}/{player1Stats.questionsAttempted} correct
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#090E1A] p-3 text-center">
            <div className="text-xs text-slate-400">Shots Made</div>
            <div className="font-mono-score text-2xl font-bold text-white mt-0.5">
              {player1Stats.shotsMade}
            </div>
            <div className="text-[11px] text-slate-500">
              {player1Stats.freeThrowsMade} free throws
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#090E1A] p-3 text-center">
            <div className="text-xs text-slate-400">3-Pts, Dunks & Super</div>
            <div className="font-mono-score text-2xl font-bold text-amber-400 mt-0.5">
              {player1Stats.threePointersMade + player1Stats.dunksMade + player1Stats.superShootsMade}
            </div>
            <div className="text-[11px] text-slate-500">
              {player1Stats.superShootsMade} Super · {player1Stats.dunksMade} Dunk
            </div>
          </div>

          <div className="rounded-lg border border-slate-800 bg-[#090E1A] p-3 text-center">
            <div className="text-xs text-slate-400">Blocks & Steals</div>
            <div className="font-mono-score text-2xl font-bold text-orange-400 mt-0.5">
              {player1Stats.blocksMade + player1Stats.stealsMade}
            </div>
            <div className="text-[11px] text-slate-500">
              {player1Stats.blocksMade} blocks · {player1Stats.stealsMade} steals
            </div>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onPlayAgain}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-orange-600 px-6 py-2.5 text-sm font-bold text-white hover:bg-orange-500 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>
          <button
            type="button"
            onClick={onMainMenu}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-6 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
