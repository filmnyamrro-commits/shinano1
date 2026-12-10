import React from 'react';
import {
  ArrowRight,
  Crosshair,
  Crown,
  Eye,
  Flame,
  FlaskConical,
  Footprints,
  Hand,
  HandMetal,
  HeartPulse,
  Megaphone,
  Navigation,
  Orbit,
  Radar,
  Radio,
  ShieldAlert,
  Sparkles,
  Swords,
  Target,
  Utensils,
  Wind,
  Zap,
} from 'lucide-react';
import {
  ALIEN_CARO_KANN_MOVE,
  ALIEN_MAD_BALDY_MOVE,
  CHAINSAW_TIME_OUT_MOVE,
  CLASS_CHEMICAL_REACTIONS,
  CoachDirective,
  FOODIE_TOWER_MOVE,
  GameMode,
  InjuryState,
  MAESTRO_CLASSES,
  MAESTRO_LIST,
  MAESTRO_SPECIAL_MOVES,
  MaestroClass,
  MoveDefinition,
  MOVES,
  MoveType,
  PlayerTeam,
  RECOVER_MOVE,
} from '../types/game';

interface MoveSelectorProps {
  gameMode: GameMode;
  possession: PlayerTeam;
  currentTurnPlayer: PlayerTeam;
  player1Name: string;
  player2Name: string;
  player1Maestro: MaestroClass;
  opponentMaestro: MaestroClass;
  teammateMaestro: MaestroClass;
  onChangeTeammateMaestro: (maestro: MaestroClass) => void;
  player1Injury: InjuryState | null;
  opponentInjury: InjuryState | null;
  coachDirective: CoachDirective | null;
  courtAdvantage: number;
  freeThrowPending: boolean;
  disabled: boolean;
  onSelectMove: (move: MoveType) => void;
  onDefendOpponentPlay: () => void;
}

const MOVE_ICONS: Record<MoveType, React.ReactNode> = {
  SUPER_SHOOT: <Sparkles className="h-5 w-5" />,
  HUSS_HUSS_HUSS: <Footprints className="h-5 w-5" />,
  SHADOW_PHANTOM: <Eye className="h-5 w-5" />,
  BULL_METEOR_DUNK: <Flame className="h-5 w-5" />,
  SNIPE_LASER_THREE: <Radar className="h-5 w-5" />,
  FOODIE_EAT_BALL: <Utensils className="h-5 w-5" />,
  FOODIE_FOOD_TOWER: <Wind className="h-5 w-5" />,
  SAMURAI_SLICE_BALL: <Swords className="h-5 w-5" />,
  ALIEN_BACKUP_UFO: <Orbit className="h-5 w-5" />,
  ALIEN_BALDY_DUNK: <Radio className="h-5 w-5" />,
  ALIEN_CARO_KANN_DESTROYER: <Crown className="h-5 w-5" />,
  CHAINSAW_DASH_SAW: <Zap className="h-5 w-5" />,
  CHAINSAW_TIME_OUT: <Flame className="h-5 w-5" />,
  GOAT_CHEM_CROSS: <FlaskConical className="h-5 w-5" />,
  SHOOT: <Target className="h-5 w-5" />,
  THREE_POINT: <Flame className="h-5 w-5" />,
  LAYUP: <Navigation className="h-5 w-5" />,
  DUNK: <Zap className="h-5 w-5" />,
  DRIBBLE: <ArrowRight className="h-5 w-5" />,
  PASS: <HandMetal className="h-5 w-5" />,
  STEAL: <ShieldAlert className="h-5 w-5" />,
  BLOCK: <Hand className="h-5 w-5" />,
  FREE_THROW: <Crosshair className="h-5 w-5" />,
  RECOVER: <HeartPulse className="h-5 w-5" />,
};

export const MoveSelector: React.FC<MoveSelectorProps> = ({
  gameMode,
  possession,
  currentTurnPlayer,
  player1Name,
  player2Name,
  player1Maestro,
  opponentMaestro,
  teammateMaestro,
  onChangeTeammateMaestro,
  player1Injury,
  opponentInjury,
  coachDirective,
  courtAdvantage,
  freeThrowPending,
  disabled,
  onSelectMove,
  onDefendOpponentPlay,
}) => {
  // When AI holds possession in Challenge Mode, offer Block, Steal, or Contest Shot
  if (gameMode === 'CHALLENGE' && possession === 'AI') {
    const oppMaestroDef = MAESTRO_CLASSES[opponentMaestro];
    return (
      <section className="rounded-xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-red-400">
              Opponent Maestro: {oppMaestroDef.name} ({oppMaestroDef.role})
              {opponentInjury ? ` · Injured: ${opponentInjury.label}` : ''}
            </p>
            <h2 className="font-display text-2xl font-bold text-white tracking-tight mt-0.5">
              {oppMaestroDef.name} Has the Ball
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Solve a math question to Block the shot mid-air or Steal the ball, or contest cleanly.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {player1Maestro === 'TALL_ALIEN' && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onSelectMove('ALIEN_BACKUP_UFO')}
                className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-lime-400/70 bg-violet-700 px-4 py-2.5 text-sm font-bold text-lime-200 hover:bg-violet-600 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Orbit className="h-4 w-4 text-lime-300" />
                <span>Back Up: Pilot UFO (Math)</span>
              </button>
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelectMove('BLOCK')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-sky-500 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Hand className="h-4 w-4" />
              <span>Block Shot (Math)</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSelectMove('STEAL')}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg bg-orange-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-500 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Steal Ball (Math)</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onDefendOpponentPlay}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <span>Contest Shot</span>
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Free Throw Bonus Prompt (1 Point)
  if (freeThrowPending) {
    return (
      <section className="rounded-xl border border-amber-500/40 bg-[#111827] p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-amber-400">Defensive Foul Called</p>
            <h2 className="font-display text-2xl font-bold text-white mt-0.5">
              Bonus Free Throw Shot (1 Point)
            </h2>
            <p className="text-sm text-slate-300 mt-1">
              Solve the math challenge to sink the 1-point free throw.
            </p>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onSelectMove('FREE_THROW')}
            className="inline-flex min-h-[48px] items-center gap-2.5 rounded-lg bg-amber-500 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
          >
            <Crosshair className="h-5 w-5" />
            <span>Take Free Throw (1 PT)</span>
          </button>
        </div>
      </section>
    );
  }

  const activeName =
    currentTurnPlayer === 'PLAYER_1'
      ? `${player1Name}'s Move`
      : `${player2Name}'s Move`;

  const positionLabel =
    courtAdvantage === 0
      ? 'Outside Three-Point Arc'
      : courtAdvantage === 1
        ? 'Mid-Range Zone'
        : 'Inside the Paint (Open Lane)';

  const activeMaestroId: MaestroClass =
    currentTurnPlayer === 'PLAYER_1' ? player1Maestro : opponentMaestro;
  const activeMaestro = MAESTRO_CLASSES[activeMaestroId];
  const classSpecialMove = MAESTRO_SPECIAL_MOVES[activeMaestroId];
  const activeInjury = currentTurnPlayer === 'PLAYER_1' ? player1Injury : opponentInjury;

  const classSpecials: MoveDefinition[] =
    activeMaestroId === 'FOODIE'
      ? [classSpecialMove, FOODIE_TOWER_MOVE]
      : activeMaestroId === 'TALL_ALIEN'
        ? [classSpecialMove, ALIEN_MAD_BALDY_MOVE, ALIEN_CARO_KANN_MOVE]
        : activeMaestroId === 'CHAINSAW_DASHER'
          ? [classSpecialMove, CHAINSAW_TIME_OUT_MOVE]
          : [classSpecialMove];

  const displayedMoves: MoveDefinition[] = activeInjury
    ? [RECOVER_MOVE, ...classSpecials, ...MOVES]
    : [...classSpecials, ...MOVES];

  const isDefenseHighlight = (move: MoveDefinition): boolean => {
    if (move.category !== 'DEFENSE') return false;
    return gameMode === 'TWO_PLAYER';
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-[#111827] p-4 sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div className="flex flex-wrap items-baseline gap-3">
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">
            {activeName} — Choose Basketball Move
          </h2>
          <span className="text-xs font-semibold text-sky-400">
            {activeMaestro.name} ({activeMaestro.role})
          </span>
          <span className="text-xs text-slate-400 hidden sm:inline">
            · {positionLabel}
          </span>
        </div>
        <span className="text-xs font-medium text-orange-400">
          Solve the math question to execute your move
        </span>
      </div>

      {/* Coach Sachio Sideline Callout + Baldy Warning */}
      {coachDirective && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2.5 text-amber-100">
            <Megaphone className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              <strong className="text-amber-300">Coach Sachio:</strong> {coachDirective.quote}
            </span>
          </div>
          <span
            className={`font-semibold ${
              activeMaestroId === 'FOODIE' ? 'text-emerald-300' : 'text-red-300'
            }`}
          >
            {activeMaestroId === 'FOODIE'
              ? 'Foodie Perk: Too fat for Baldy to kick — 4 Baldys will bounce right off your belly!'
              : 'Warning: Obeying Coach Sachio summons 4 Baldys to kick you 10x like a ball!'}
          </span>
        </div>
      )}

      {activeInjury && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-500/40 bg-red-950/35 px-3.5 py-2 text-xs text-red-200">
          <div className="flex items-center gap-2 font-semibold">
            <HeartPulse className="h-4 w-4 text-red-400 shrink-0" />
            <span>
              Injury Alert: {activeInjury.label} ({activeInjury.turnsRemaining}{' '}
              {activeInjury.turnsRemaining === 1 ? 'turn' : 'turns'} left) ·{' '}
              {activeInjury.effectSummary}
            </span>
          </div>
          <span className="text-emerald-300 font-semibold">
            Use Trainer Recovery to heal immediately
          </span>
        </div>
      )}

      {activeMaestroId === 'THE_GOAT' && (
        <div className="mb-3 rounded-lg border border-amber-400/50 bg-[#17130a] px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
              <FlaskConical className="h-4 w-4 shrink-0" />
              <span>
                Teammate Receiver: {MAESTRO_CLASSES[teammateMaestro].name} —{' '}
                {CLASS_CHEMICAL_REACTIONS[teammateMaestro].reactionName} (
                {CLASS_CHEMICAL_REACTIONS[teammateMaestro].formula})
              </span>
            </div>
            <span className="text-[11px] text-slate-300">
              {CLASS_CHEMICAL_REACTIONS[teammateMaestro].description}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {MAESTRO_LIST.map((mate) => {
              const rxn = CLASS_CHEMICAL_REACTIONS[mate.id];
              const isSelected = teammateMaestro === mate.id;
              return (
                <button
                  key={mate.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onChangeTeammateMaestro(mate.id)}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-amber-300 bg-amber-500 text-slate-950'
                      : 'border-slate-700 bg-[#0b1222] text-slate-200 hover:border-amber-400/70'
                  }`}
                >
                  {mate.name} · {rxn.reactionName}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {displayedMoves.map((move) => {
          const isRecover = move.id === 'RECOVER';
          const isHuss = move.id === 'HUSS_HUSS_HUSS';
          const isCoachPick = coachDirective?.moveId === move.id;
          const isDunkLocked =
            Boolean(activeInjury) &&
            (move.id === 'DUNK' || move.id === 'BULL_METEOR_DUNK');
          const isClassSpecial = move.category === 'CLASS_SPECIAL';
          const isSuper = move.category === 'SUPER';
          const isScoring = move.category === 'SCORING';
          const isDefense = move.category === 'DEFENSE';
          const defenseGlow = isDefenseHighlight(move);

          const whiteSnipeBoost =
            activeMaestroId === 'WHITE_SNIPE' &&
            (move.id === 'THREE_POINT' ||
              move.id === 'SUPER_SHOOT' ||
              move.id === 'HUSS_HUSS_HUSS' ||
              move.id === 'SNIPE_LASER_THREE');

          const ptsText = isDunkLocked
            ? 'LOCKED'
            : whiteSnipeBoost
              ? `${move.points + 1} PTS${isHuss ? ' · 3Q/17s' : ''}`
              : move.pointsLabel;

          let cardTheme = 'border-slate-700 bg-[#151E2E] hover:border-blue-400 hover:bg-[#1A263C]';
          let iconColor = 'text-blue-400';

          if (isDunkLocked) {
            cardTheme = 'border-red-900/50 bg-[#140e13] opacity-55 cursor-not-allowed';
            iconColor = 'text-red-400';
          } else if (isRecover) {
            cardTheme =
              'border-emerald-500/80 bg-gradient-to-br from-[#0d2e22] to-[#091c15] hover:border-emerald-400 hover:from-[#124030]';
            iconColor = 'text-emerald-400';
          } else if (isHuss) {
            cardTheme =
              'border-lime-500/80 bg-gradient-to-br from-[#1f3311] to-[#111c0a] hover:border-lime-300 hover:from-[#2c4718]';
            iconColor = 'text-lime-400';
          } else if (isClassSpecial) {
            if (activeMaestroId === 'BEHIND_SHADOW') {
              cardTheme =
                'border-indigo-500/80 bg-gradient-to-br from-[#1e1b4b] to-[#11142d] hover:border-indigo-400 hover:from-[#292466]';
              iconColor = 'text-indigo-400';
            } else if (activeMaestroId === 'CHARGING_BULL') {
              cardTheme =
                'border-red-500/80 bg-gradient-to-br from-[#3b1212] to-[#1d0c0c] hover:border-amber-400 hover:from-[#4f1919]';
              iconColor = 'text-red-400';
            } else if (move.id === 'FOODIE_FOOD_TOWER') {
              cardTheme =
                'border-lime-400/85 bg-gradient-to-br from-[#2b380f] via-[#2b1022] to-[#17121b] hover:border-lime-300 hover:from-[#394b14]';
              iconColor = 'text-lime-400';
            } else if (activeMaestroId === 'FOODIE') {
              cardTheme =
                'border-pink-500/85 bg-gradient-to-br from-[#3e102c] to-[#1f0a19] hover:border-amber-300 hover:from-[#54163c]';
              iconColor = 'text-pink-400';
            } else if (activeMaestroId === 'RETIRED_SAMURAI') {
              cardTheme =
                'border-teal-400/85 bg-gradient-to-br from-[#0f3834] to-[#081c1a] hover:border-amber-300 hover:from-[#154d47]';
              iconColor = 'text-teal-300';
            } else if (move.id === 'ALIEN_BALDY_DUNK') {
              cardTheme =
                'border-red-400/85 bg-gradient-to-br from-[#3b0764] via-[#450a0a] to-[#1a0918] hover:border-lime-300 hover:from-[#581c87]';
              iconColor = 'text-red-400';
            } else if (move.id === 'ALIEN_CARO_KANN_DESTROYER') {
              cardTheme =
                'border-emerald-400/90 bg-gradient-to-br from-[#064e3b] via-[#3b0764] to-[#0f172a] hover:border-amber-300 hover:from-[#047857]';
              iconColor = 'text-amber-300';
            } else if (activeMaestroId === 'TALL_ALIEN') {
              cardTheme =
                'border-lime-400/85 bg-gradient-to-br from-[#2e1065] to-[#13092b] hover:border-lime-300 hover:from-[#3b1582]';
              iconColor = 'text-lime-400';
            } else if (move.id === 'CHAINSAW_TIME_OUT') {
              cardTheme =
                'border-red-500/90 bg-gradient-to-br from-[#450a0a] via-[#7f1d1d] to-[#1c0606] hover:border-amber-400 hover:from-[#5e0d0d]';
              iconColor = 'text-red-400';
            } else if (activeMaestroId === 'CHAINSAW_DASHER') {
              cardTheme =
                'border-amber-400/85 bg-gradient-to-br from-[#431407] to-[#1c0a04] hover:border-yellow-300 hover:from-[#5c1c09]';
              iconColor = 'text-amber-400';
            } else if (activeMaestroId === 'THE_GOAT') {
              cardTheme =
                'border-amber-400/90 bg-gradient-to-br from-[#2b2009] via-[#18181b] to-[#0f172a] hover:border-yellow-300 hover:from-[#3d2d0c]';
              iconColor = 'text-amber-300';
            } else {
              cardTheme =
                'border-sky-500/80 bg-gradient-to-br from-[#0c2d48] to-[#091b2c] hover:border-sky-300 hover:from-[#123f63]';
              iconColor = 'text-sky-400';
            }
          } else if (isSuper) {
            cardTheme =
              'border-amber-500/70 bg-gradient-to-br from-[#2B1B0E] to-[#1A120B] hover:border-amber-400 hover:from-[#3A2411]';
            iconColor = 'text-amber-400';
          } else if (isScoring) {
            cardTheme =
              'border-slate-700 bg-[#162033] hover:border-orange-500 hover:bg-[#1D2A42]';
            iconColor = 'text-orange-400';
          } else if (isDefense) {
            cardTheme = defenseGlow
              ? 'border-sky-600/60 bg-[#131F33] hover:border-sky-400 hover:bg-[#192A45]'
              : 'border-slate-700 bg-[#151E2E] hover:border-sky-500 hover:bg-[#19283B]';
            iconColor = 'text-sky-400';
          }

          return (
            <button
              key={move.id}
              type="button"
              disabled={disabled || isDunkLocked}
              onClick={() => onSelectMove(move.id)}
              className={`group flex flex-col justify-between rounded-lg border p-3 text-left transition-all duration-150 min-h-[88px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:opacity-50 ${cardTheme} ${
                isCoachPick && !isDunkLocked ? 'ring-1 ring-amber-400/70' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span className={iconColor}>{MOVE_ICONS[move.id]}</span>
                <span
                  className={`font-mono-score text-[11px] font-bold ${
                    isDunkLocked
                      ? 'text-red-400'
                      : isRecover
                        ? 'text-emerald-300'
                        : isHuss
                          ? 'text-lime-300'
                          : whiteSnipeBoost
                            ? 'text-sky-300'
                            : isClassSpecial || isSuper
                              ? 'text-amber-300'
                              : 'text-slate-300'
                  }`}
                >
                  {ptsText}
                </span>
              </div>

              <div className="mt-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-bold text-white leading-tight group-hover:text-orange-200">
                    {move.label}
                  </span>
                  {isCoachPick && !isDunkLocked && (
                    <span className="text-[10px] font-bold text-amber-300 uppercase">
                      Sachio
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 leading-snug mt-0.5 line-clamp-2">
                  {isDunkLocked ? 'Resting injury — heal or wait' : move.shortDesc}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};


