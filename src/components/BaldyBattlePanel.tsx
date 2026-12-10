import React, { useEffect } from 'react';
import { Flame, Swords, Zap } from 'lucide-react';

interface BaldyBattlePanelProps {
  fighterName: string;
  powerMeter: number; // 0 (Baldy wins) to 100 (Player KO wins)
  timeLeft: number;
  tapCount: number;
  cloneCount?: number;
  onMashStrike: () => void;
}

export const BaldyBattlePanel: React.FC<BaldyBattlePanelProps> = ({
  fighterName,
  powerMeter,
  timeLeft,
  tapCount,
  cloneCount = 0,
  onMashStrike,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (!e.repeat) {
          onMashStrike();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onMashStrike]);

  const clamped = Math.max(0, Math.min(100, powerMeter));
  const winning = clamped >= 55;
  const hasClones = cloneCount > 0;
  const enemyLabel = hasClones
    ? `MAD BALDY + ${cloneCount} ${cloneCount === 1 ? 'CLONE' : 'CLONES'}`
    : 'MAD BALDY';

  return (
    <section
      className="animate-pop-in rounded-xl border-2 border-red-500/80 bg-gradient-to-br from-[#3b070c] via-[#1c0910] to-[#0f0812] p-4 sm:p-5 shadow-2xl"
      aria-label="Chainsaw Dasher vs Mad Baldy Battle"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-red-300">
              <Flame className="h-4 w-4 text-red-400" />
              <span>
                {hasClones
                  ? `Too Many Time Outs · Baldy Summoned ${cloneCount === 1 ? 'a Clone' : `${cloneCount} Clones`}!`
                  : '50% Rage Clash · Baldy Is Furious!'}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs font-bold tabular-nums">
              <span className="text-amber-300">Strikes: {tapCount}</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className={timeLeft <= 1.8 ? 'text-red-300' : 'text-slate-200'}>
                Time: {timeLeft.toFixed(1)}s
              </span>
            </div>
          </div>

          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
            {hasClones
              ? `${fighterName} vs Baldy & ${cloneCount === 1 ? 'His Clone' : `${cloneCount} Clones`} — Click WAY Faster!`
              : `${fighterName} vs Mad Baldy — Press Fast to Win!`}
          </h2>

          {/* Clash Power Meter */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-amber-300">{fighterName.toUpperCase()} ({Math.round(clamped)}%)</span>
              <span className="text-red-300">{enemyLabel} ({Math.round(100 - clamped)}%)</span>
            </div>
            <div className="relative h-5 w-full overflow-hidden rounded-lg border border-red-500/50 bg-[#14070a]">
              <div
                className={`h-full transition-all duration-75 ${
                  winning
                    ? 'bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300'
                    : 'bg-gradient-to-r from-red-700 to-orange-500'
                }`}
                style={{ width: `${clamped}%` }}
              />
              {/* Win Threshold Line at 55% */}
              <div
                className="absolute inset-y-0 w-0.5 bg-white/80"
                style={{ left: '55%' }}
                aria-hidden="true"
              />
            </div>
            <p className="text-xs text-red-200/80">
              {hasClones
                ? 'Clone pushback is MUCH stronger! Tap super fast to reach 100% or stay past the white line!'
                : `Hit 100% for an instant KO or stay past the white line (${winning ? 'Winning!' : 'Push harder!'}) when time ends.`}
            </p>
          </div>
        </div>

        {/* Rapid Tap Strike Button */}
        <div className="flex flex-col items-stretch sm:items-end justify-center shrink-0">
          <button
            type="button"
            onClick={onMashStrike}
            className="inline-flex min-h-[84px] min-w-[235px] items-center justify-center gap-3 rounded-xl border-2 border-yellow-300 bg-gradient-to-r from-red-600 via-orange-500 to-amber-400 px-6 py-4 font-display text-2xl font-extrabold tracking-wide text-slate-950 shadow-lg hover:brightness-110 active:scale-95 transition-transform cursor-pointer select-none touch-manipulation"
          >
            <Swords className="h-7 w-7 shrink-0" />
            <div className="text-left leading-tight">
              <div>{hasClones ? 'MASH FASTER!' : 'TAP FAST!'}</div>
              <div className="font-sans text-[11px] font-extrabold uppercase tracking-wider text-slate-900">
                {hasClones ? `${cloneCount}x Clone Pressure · Spacebar` : 'Click or Spacebar'}
              </div>
            </div>
            <Zap className="h-6 w-6 shrink-0" />
          </button>
        </div>
      </div>
    </section>
  );
};
