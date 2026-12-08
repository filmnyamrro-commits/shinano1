import React, { useEffect } from 'react';
import { CheckCircle2, Clock, XCircle } from 'lucide-react';
import { getMoveDefinition, MathQuestion, MoveType, PlayerTeam } from '../types/game';

interface MathModalPanelProps {
  question: MathQuestion;
  questionProgress: { current: number; total: number };
  selectedMove: MoveType;
  currentTurnPlayer: PlayerTeam;
  player1Name: string;
  player2Name: string;
  timeRemaining: number;
  totalTime: number;
  feedbackState: {
    answered: boolean;
    chosenAnswer: number | null;
    isCorrect: boolean;
    message: string;
  } | null;
  onSelectAnswer: (choice: number) => void;
}

const CHOICE_KEYS = ['A', 'B', 'C', 'D'];

export const MathModalPanel: React.FC<MathModalPanelProps> = ({
  question,
  questionProgress,
  selectedMove,
  currentTurnPlayer,
  player1Name,
  player2Name,
  timeRemaining,
  totalTime,
  feedbackState,
  onSelectAnswer,
}) => {
  const moveLabel =
    selectedMove === 'FREE_THROW'
      ? 'Free Throw (1 PT)'
      : getMoveDefinition(selectedMove)?.label ?? selectedMove;

  const playerLabel =
    currentTurnPlayer === 'PLAYER_1'
      ? player1Name
      : currentTurnPlayer === 'PLAYER_2'
        ? player2Name
        : 'AI';

  const pct = Math.max(0, Math.min(100, (timeRemaining / totalTime) * 100));
  const urgent = timeRemaining <= 3.5;
  const isBlitz = questionProgress.total > 1;

  // Allow keyboard shortcuts 1-4 for fast arcade answering
  useEffect(() => {
    if (feedbackState?.answered) return;
    const handleKey = (e: KeyboardEvent) => {
      const idx = ['1', '2', '3', '4'].indexOf(e.key);
      if (idx !== -1 && question.choices[idx] !== undefined) {
        onSelectAnswer(question.choices[idx]);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [question, feedbackState, onSelectAnswer]);

  return (
    <section
      className="animate-pop-in rounded-xl border border-slate-700 bg-[#111827] p-5 sm:p-6 shadow-2xl"
      aria-live="polite"
    >
      {/* Top Info & Countdown Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-2 text-sm text-slate-300">
          <span className="font-semibold text-white">{playerLabel}</span>
          <span aria-hidden="true">·</span>
          <span>Selected Move:</span>
          <span className={`font-bold ${isBlitz ? 'text-lime-400' : 'text-orange-400'}`}>
            {moveLabel}
          </span>
          {isBlitz && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-score font-bold text-lime-300">
                Question {questionProgress.current} of {questionProgress.total} (17s Total)
              </span>
            </>
          )}
        </div>

        <div
          className={`flex items-center gap-1.5 font-mono-score text-base font-bold ${
            urgent ? 'text-red-400' : 'text-amber-400'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>{Math.ceil(timeRemaining)}s left</span>
        </div>
      </div>

      {/* Multi-Question Blitz Step Indicators */}
      {isBlitz && (
        <div className="grid grid-cols-3 gap-2 mb-3">
          {Array.from({ length: questionProgress.total }).map((_, idx) => {
            const stepNum = idx + 1;
            const done = stepNum < questionProgress.current;
            const active = stepNum === questionProgress.current;
            return (
              <div
                key={stepNum}
                className={`h-2 rounded-full transition-colors ${
                  done
                    ? 'bg-lime-400'
                    : active
                      ? 'bg-amber-400'
                      : 'bg-slate-800'
                }`}
              />
            );
          })}
        </div>
      )}

      {/* Smooth Countdown Bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800 mb-5">
        <div
          className={`h-full transition-all duration-150 ${
            urgent ? 'bg-red-500' : pct < 50 ? 'bg-amber-500' : 'bg-emerald-500'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Question + Choices Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-5 flex flex-col justify-center rounded-lg border border-slate-800 bg-[#090E1A] px-5 py-6 text-center">
          <span className="text-xs font-medium text-slate-400 mb-1">
            {isBlitz
              ? `Ankle-Breaker Blitz (${questionProgress.current}/${questionProgress.total})`
              : 'Solve to unlock move'}
          </span>
          <div className="font-mono-score text-4xl sm:text-5xl font-bold tracking-tight text-white">
            {question.prompt}
          </div>
        </div>

        <div className="lg:col-span-7 grid grid-cols-2 gap-3">
          {question.choices.map((choice, idx) => {
            const isSelected = feedbackState?.chosenAnswer === choice;
            const isCorrectChoice = choice === question.correctAnswer;

            let btnStyle =
              'border-slate-700 bg-slate-800/90 text-white hover:border-orange-500 hover:bg-slate-700/90';

            if (feedbackState?.answered) {
              if (isCorrectChoice) {
                btnStyle = 'border-emerald-500 bg-emerald-600/25 text-emerald-200';
              } else if (isSelected && !feedbackState.isCorrect) {
                btnStyle = 'border-red-500 bg-red-600/25 text-red-200';
              } else {
                btnStyle = 'border-slate-800 bg-slate-900/60 text-slate-500';
              }
            }

            return (
              <button
                key={`${question.id}-${choice}`}
                type="button"
                disabled={Boolean(feedbackState?.answered)}
                onClick={() => onSelectAnswer(choice)}
                className={`flex min-h-[60px] items-center justify-between rounded-lg border px-4 py-3 text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:cursor-default ${btnStyle}`}
              >
                <span className="text-xs font-bold text-slate-400 mr-2">
                  {CHOICE_KEYS[idx]}
                </span>
                <span className="font-mono-score text-2xl sm:text-3xl font-bold flex-1 text-center">
                  {choice}
                </span>
                <span className="text-[11px] text-slate-500 hidden sm:inline">
                  [{idx + 1}]
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Explicit Feedback Banner */}
      {feedbackState?.answered && (
        <div
          className={`mt-4 flex items-center justify-center gap-2.5 rounded-lg border px-4 py-3 text-base font-bold ${
            feedbackState.isCorrect
              ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
              : 'border-red-500/50 bg-red-500/15 text-red-300'
          }`}
        >
          {feedbackState.isCorrect ? (
            <CheckCircle2 className="h-5 w-5 shrink-0" />
          ) : (
            <XCircle className="h-5 w-5 shrink-0" />
          )}
          <span>{feedbackState.message}</span>
        </div>
      )}
    </section>
  );
};
