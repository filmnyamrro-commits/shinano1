import React from 'react';
import { HeartPulse, Music, Pause, Volume2, VolumeX } from 'lucide-react';
import {
  Difficulty,
  DIFFICULTY_CONFIG,
  GameMode,
  InjuryState,
  MAESTRO_CLASSES,
  MaestroClass,
  PlayerTeam,
} from '../types/game';

interface ScoreboardHUDProps {
  gameMode: GameMode;
  difficulty: Difficulty;
  player1Name: string;
  player2Name: string;
  player1Maestro: MaestroClass;
  player1Score: number;
  opponentScore: number;
  timeLeftSeconds: number;
  possession: PlayerTeam;
  currentTurnPlayer: PlayerTeam;
  player1Injury: InjuryState | null;
  opponentInjury: InjuryState | null;
  muted: boolean;
  musicMuted: boolean;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onPause: () => void;
}

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const ScoreboardHUD: React.FC<ScoreboardHUDProps> = ({
  gameMode,
  difficulty,
  player1Name,
  player2Name,
  player1Maestro,
  player1Score,
  opponentScore,
  timeLeftSeconds,
  possession,
  currentTurnPlayer,
  player1Injury,
  opponentInjury,
  muted,
  musicMuted,
  onToggleMute,
  onToggleMusic,
  onPause,
}) => {
  const modeLabel =
    gameMode === 'PRACTICE'
      ? 'Practice Mode'
      : gameMode === 'CHALLENGE'
        ? 'Challenge vs AI'
        : 'Two Player';

  const opponentName = gameMode === 'TWO_PLAYER' ? player2Name : 'AI Rival';
  const activePlayerLabel =
    currentTurnPlayer === 'PLAYER_1'
      ? player1Name
      : currentTurnPlayer === 'AI'
        ? 'AI Rival'
        : player2Name;

  const lowTime = timeLeftSeconds <= 15;
  const maestroName = MAESTRO_CLASSES[player1Maestro].name;

  return (
    <header className="w-full rounded-xl border border-slate-800 bg-[#111827] px-4 py-3 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Left: Game Identity & Context */}
        <div className="flex items-center gap-4 min-w-0">
          <div className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white whitespace-nowrap">
            SHINANO
          </div>
          <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-slate-400 whitespace-nowrap">
            <span>{modeLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{DIFFICULTY_CONFIG[difficulty].label}</span>
            <span aria-hidden="true">·</span>
            <span className="text-sky-400 font-semibold">{maestroName}</span>
            <span aria-hidden="true">·</span>
            <span className="text-orange-400 font-semibold">Turn: {activePlayerLabel}</span>
          </div>
        </div>

        {/* Center: Broadcast Scorebug */}
        <div className="flex items-center gap-3 sm:gap-5 bg-[#090E1A] border border-slate-800 rounded-lg px-4 py-1.5">
          {/* Team 1 */}
          <div className="flex items-center gap-2.5">
            <div
              className={`h-2.5 w-2.5 rounded-sm ${
                possession === 'PLAYER_1' ? 'bg-blue-500' : 'bg-blue-900'
              }`}
              title={`${player1Name} Possession`}
            />
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-semibold text-blue-300 whitespace-nowrap max-w-[96px] truncate">
                {player1Name}
              </span>
              {player1Injury && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400 whitespace-nowrap">
                  <HeartPulse className="h-3 w-3 shrink-0" />
                  <span>{player1Injury.label}</span>
                </span>
              )}
            </div>
            <span className="font-mono-score text-2xl sm:text-3xl font-bold text-white leading-none">
              {player1Score}
            </span>
          </div>

          {/* Clock */}
          <div className="flex flex-col items-center px-2 sm:px-3 border-x border-slate-800">
            <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Clock
            </span>
            <span
              className={`font-mono-score text-lg sm:text-2xl font-bold leading-none ${
                lowTime ? 'text-red-400' : 'text-amber-400'
              }`}
            >
              {formatClock(timeLeftSeconds)}
            </span>
          </div>

          {/* Team 2 / AI */}
          {gameMode !== 'PRACTICE' ? (
            <div className="flex items-center gap-2.5">
              <span className="font-mono-score text-2xl sm:text-3xl font-bold text-white leading-none">
                {opponentScore}
              </span>
              <div className="flex flex-col items-end">
                <span className="text-xs sm:text-sm font-semibold text-red-300 whitespace-nowrap max-w-[96px] truncate">
                  {opponentName}
                </span>
                {opponentInjury && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-400 whitespace-nowrap">
                    <HeartPulse className="h-3 w-3 shrink-0" />
                    <span>{opponentInjury.label}</span>
                  </span>
                )}
              </div>
              <div
                className={`h-2.5 w-2.5 rounded-sm ${
                  possession !== 'PLAYER_1' ? 'bg-red-500' : 'bg-red-950'
                }`}
                title={`${opponentName} Possession`}
              />
            </div>
          ) : (
            <div className="flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap">
              <span>Solo Drill</span>
            </div>
          )}
        </div>

        {/* Right: Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMusic}
            aria-label={musicMuted ? 'Unmute background music' : 'Mute background music'}
            title={musicMuted ? 'Music Off' : 'Music On'}
            className={`relative inline-flex h-10 w-10 items-center justify-center rounded-lg border transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 ${
              musicMuted || muted
                ? 'border-slate-700 bg-slate-800/60 text-slate-500 hover:bg-slate-700'
                : 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
            }`}
          >
            <Music className="h-4 w-4" />
            {(musicMuted || muted) && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute h-[2px] w-5 rotate-45 bg-slate-400"
              />
            )}
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={muted ? 'Sound Off' : 'Sound On'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onPause}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/80 px-4 text-sm font-semibold text-slate-100 hover:bg-slate-700 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            <Pause className="h-4 w-4" />
            <span>Pause</span>
          </button>
        </div>
      </div>
    </header>
  );
};
