import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ChevronsDown,
  ChevronsUp,
  Crosshair,
  Orbit,
  Radio,
} from 'lucide-react';
import { UfoFlightStatus, UfoInputState } from './Court3D';

interface UfoControlPanelProps {
  pilotName: string;
  status: UfoFlightStatus;
  inputRef: React.MutableRefObject<UfoInputState>;
  onTriggerAction: () => void;
}

type DirectionKey = 'forward' | 'backward' | 'left' | 'right' | 'ascend' | 'descend';

export const UfoControlPanel: React.FC<UfoControlPanelProps> = ({
  pilotName,
  status,
  inputRef,
  onTriggerAction,
}) => {
  const setDir = (key: DirectionKey, pressed: boolean) => {
    inputRef.current[key] = pressed;
  };

  const holdProps = (key: DirectionKey) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      setDir(key, true);
    },
    onPointerUp: () => setDir(key, false),
    onPointerLeave: () => setDir(key, false),
    onPointerCancel: () => setDir(key, false),
  });

  const stepOneReady = !status.hasBall && status.inStealRange;
  const stepTwoReady = status.hasBall && status.inShootRange && !status.shotFlying;

  const statusHeadline = status.shotFlying
    ? 'Plasma Ball Fired! Locking onto the Net...'
    : !status.hasBall
      ? stepOneReady
        ? 'Target Locked! Activate Tractor Beam to Steal the Ball!'
        : 'Step 1: Fly the Spaceship over the Ball to Tractor-Steal It'
      : stepTwoReady
        ? 'Ball Stolen! Fire the Plasma Shot into the Net!'
        : 'Step 2: Fly Toward the Target Hoop to Shoot';

  return (
    <section className="animate-pop-in rounded-xl border border-lime-400/60 bg-gradient-to-br from-[#190c38] to-[#0b1021] p-4 sm:p-5 shadow-2xl">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left Flight Telemetry */}
        <div className="space-y-2 max-w-xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-lime-300">
            <Orbit className="h-4 w-4 text-lime-400" />
            <span>Back Up · {pilotName} Piloting Alien Spaceship</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
            {statusHeadline}
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
            <span
              className={`rounded border px-2.5 py-1 font-semibold ${
                status.hasBall
                  ? 'border-lime-400/70 bg-lime-950/60 text-lime-300'
                  : stepOneReady
                    ? 'border-amber-400/70 bg-amber-950/60 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              1. Steal Ball: {status.hasBall ? 'CAPTURED' : stepOneReady ? 'IN BEAM RANGE' : 'FLY TO BALL'}
            </span>
            <span
              className={`rounded border px-2.5 py-1 font-semibold ${
                status.shotFlying
                  ? 'border-lime-400/70 bg-lime-950/60 text-lime-300'
                  : stepTwoReady
                    ? 'border-violet-400/80 bg-violet-950/70 text-lime-300'
                    : 'border-slate-700 bg-slate-900 text-slate-400'
              }`}
            >
              2. Shoot in Net: {status.shotFlying ? 'FIRING!' : stepTwoReady ? 'READY TO FIRE' : 'LOCKED'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            Keyboard: <strong className="text-slate-200">WASD / Arrow Keys</strong> to fly ·{' '}
            <strong className="text-slate-200">Q / E</strong> altitude ·{' '}
            <strong className="text-lime-300">Space / Enter</strong> to Steal &amp; Shoot
          </p>
        </div>

        {/* Right Flight Deck: Directional Pad + Altitude + Primary Steal/Shoot Trigger */}
        <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 shrink-0">
          {/* Hold-to-Fly D-Pad */}
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-violet-500/40 bg-[#0c081d] p-2">
            <div />
            <button
              type="button"
              {...holdProps('forward')}
              aria-label="Fly Forward"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-violet-500/50 bg-violet-950/70 text-lime-300 hover:bg-violet-800 active:bg-lime-500 active:text-slate-950 cursor-pointer select-none touch-none"
            >
              <ArrowUp className="h-5 w-5" />
            </button>
            <div />
            <button
              type="button"
              {...holdProps('left')}
              aria-label="Fly Left"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-violet-500/50 bg-violet-950/70 text-lime-300 hover:bg-violet-800 active:bg-lime-500 active:text-slate-950 cursor-pointer select-none touch-none"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              {...holdProps('backward')}
              aria-label="Fly Backward"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-violet-500/50 bg-violet-950/70 text-lime-300 hover:bg-violet-800 active:bg-lime-500 active:text-slate-950 cursor-pointer select-none touch-none"
            >
              <ArrowDown className="h-5 w-5" />
            </button>
            <button
              type="button"
              {...holdProps('right')}
              aria-label="Fly Right"
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-violet-500/50 bg-violet-950/70 text-lime-300 hover:bg-violet-800 active:bg-lime-500 active:text-slate-950 cursor-pointer select-none touch-none"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>

          {/* Altitude Controls */}
          <div className="flex flex-col gap-1.5 rounded-xl border border-violet-500/40 bg-[#0c081d] p-2">
            <button
              type="button"
              {...holdProps('ascend')}
              aria-label="Fly Higher"
              className="flex h-11 w-12 items-center justify-center gap-0.5 rounded-lg border border-violet-500/50 bg-violet-950/70 text-[11px] font-bold text-sky-300 hover:bg-violet-800 active:bg-sky-400 active:text-slate-950 cursor-pointer select-none touch-none"
            >
              <ChevronsUp className="h-4 w-4" />
              <span>UP</span>
            </button>
            <button
              type="button"
              {...holdProps('descend')}
              aria-label="Fly Lower"
              className="flex h-11 w-12 items-center justify-center gap-0.5 rounded-lg border border-violet-500/50 bg-violet-950/70 text-[11px] font-bold text-sky-300 hover:bg-violet-800 active:bg-sky-400 active:text-slate-950 cursor-pointer select-none touch-none"
            >
              <ChevronsDown className="h-4 w-4" />
              <span>DN</span>
            </button>
          </div>

          {/* Primary Beam Steal / Shoot Button */}
          <button
            type="button"
            disabled={status.shotFlying || (!status.hasBall ? !status.inStealRange : !status.inShootRange)}
            onClick={onTriggerAction}
            className={`inline-flex min-h-[76px] min-w-[190px] flex-col items-center justify-center gap-1 rounded-xl border-2 px-5 py-3 text-center font-display text-xl font-extrabold tracking-wide transition-all cursor-pointer ${
              status.shotFlying
                ? 'border-lime-400/50 bg-lime-950/50 text-lime-300 opacity-75 cursor-default'
                : !status.hasBall
                  ? stepOneReady
                    ? 'border-lime-300 bg-lime-400 text-slate-950 hover:bg-lime-300 shadow-lg'
                    : 'border-slate-700 bg-slate-900 text-slate-400 cursor-not-allowed'
                  : stepTwoReady
                    ? 'border-lime-300 bg-gradient-to-r from-violet-600 to-lime-500 text-white hover:brightness-110 shadow-lg'
                    : 'border-slate-700 bg-slate-900 text-slate-400 cursor-not-allowed'
            }`}
          >
            {!status.hasBall ? (
              <>
                <Radio className="h-6 w-6" />
                <span>{stepOneReady ? 'TRACTOR BEAM STEAL' : 'FLY CLOSER TO BALL'}</span>
              </>
            ) : (
              <>
                <Crosshair className="h-6 w-6" />
                <span>{status.shotFlying ? 'FIRING SHOT...' : stepTwoReady ? 'SHOOT INTO NET (+3)' : 'FLY TOWARD HOOP'}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
};
