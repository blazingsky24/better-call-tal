import React from 'react';
import MoveClassificationBadge from './MoveClassificationBadge';

export default function GameOverModal({
  open,
  onClose,
  playerWon,
  isDraw,
  winnerLabel,
  reasonLabel,
  userRating = 1200,
  ratingDelta = 0,
  opponentName = 'Opponent',
  moveCounts = null,
  timeLabel = '10 min',
  analyzingReview = false,
  onReviewGame,
  onNewGame,
  onRematch,
}) {
  if (!open) return null;

  const greatCount = moveCounts?.Great ?? (playerWon ? 2 : 1);
  const bestCount = moveCounts?.Best ?? (playerWon ? 5 : 3);
  const excellentCount = moveCounts?.Excellent ?? (moveCounts?.Good ?? (playerWon ? 9 : 6));

  const titleText = isDraw
    ? 'Game Drawn'
    : playerWon
    ? 'You Won!'
    : `${winnerLabel} Won`;

  const coachText = isDraw
    ? `A hard-fought draw against ${opponentName}! Let's inspect the critical moments in Game Review.`
    : playerWon
    ? `Impressive knockout victory! Let's review what led to this win over ${opponentName}.`
    : `Tough battle against ${opponentName}. Let's review the key turning points with Stockfish 17.`;

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[2px] rounded-2xl animate-fadeIn">
      <div
        className="relative w-full max-w-[330px] rounded-2xl p-5 shadow-2xl border text-center space-y-4"
        style={{
          backgroundColor: 'var(--theme-deep)',
          color: 'var(--theme-light)',
          borderColor: 'rgba(255,255,255,0.18)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3.5 right-3.5 w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold opacity-70 hover:opacity-100 hover:bg-white/10 cursor-pointer"
          title="Close overlay"
        >
          ✕
        </button>

        <div className="pt-1 space-y-1">
          <div className="flex items-center justify-center gap-2">
            <span className="text-2xl">
              {isDraw ? '🤝' : playerWon ? '🏆' : '♚'}
            </span>
            <h3 className="font-grotesk font-bold text-2xl tracking-tight text-white">
              {titleText}
            </h3>
          </div>
          <p className="text-xs font-semibold opacity-80">{reasonLabel}</p>
        </div>

        <div className="inline-flex flex-col items-center px-4 py-1.5 rounded-xl bg-black/20">
          <div className="flex items-center gap-1.5">
            <span className="text-amber-400 text-base">⚡</span>
            <span className="font-grotesk font-bold text-2xl text-white">
              {userRating + ratingDelta}
            </span>
            <span
              className={`text-xs font-mono font-bold ${
                ratingDelta > 0
                  ? 'text-emerald-400'
                  : ratingDelta < 0
                  ? 'text-rose-400'
                  : 'text-white/70'
              }`}
            >
              {ratingDelta > 0 ? `+${ratingDelta}` : ratingDelta}
            </span>
          </div>
          <span className="text-[10px] uppercase tracking-wider opacity-65">
            Rating
          </span>
        </div>

        <div className="flex items-center gap-2.5 text-left bg-white text-slate-900 rounded-xl p-3 shadow-inner">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 shadow-sm"
            style={{
              backgroundColor: 'var(--theme-mid)',
              color: 'var(--theme-deep)',
            }}
          >
            ★
          </div>
          <p className="text-xs font-medium leading-snug">{coachText}</p>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl py-2 px-1 bg-white/10 border border-white/10">
            <div className="flex items-center justify-center gap-1.5 font-mono font-bold text-sm text-white">
              <MoveClassificationBadge classification="Great" size="sm" />
              <span>{greatCount}</span>
            </div>
            <span className="text-[10px] text-sky-300 font-semibold block mt-0.5">
              Great
            </span>
          </div>

          <div className="rounded-xl py-2 px-1 bg-white/10 border border-white/10">
            <div className="flex items-center justify-center gap-1.5 font-mono font-bold text-sm text-white">
              <MoveClassificationBadge classification="Best" size="sm" />
              <span>{bestCount}</span>
            </div>
            <span className="text-[10px] text-lime-300 font-semibold block mt-0.5">
              Best
            </span>
          </div>

          <div className="rounded-xl py-2 px-1 bg-white/10 border border-white/10">
            <div className="flex items-center justify-center gap-1.5 font-mono font-bold text-sm text-white">
              <MoveClassificationBadge classification="Excellent" size="sm" />
              <span>{excellentCount}</span>
            </div>
            <span className="text-[10px] text-emerald-300 font-semibold block mt-0.5">
              Excellent
            </span>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={onReviewGame}
            disabled={analyzingReview}
            className="w-full py-3 rounded-xl font-grotesk font-bold text-sm text-white shadow-lg transition hover:brightness-105 cursor-pointer flex items-center justify-center gap-2"
            style={{ backgroundColor: '#69923e' }}
          >
            <span>★</span>
            <span>{analyzingReview ? 'Analyzing...' : 'Game Review'}</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onNewGame}
              className="py-2.5 rounded-xl font-bold text-xs bg-white/15 hover:bg-white/25 text-white border border-white/15 transition cursor-pointer"
            >
              New {timeLabel}
            </button>
            <button
              type="button"
              onClick={onRematch}
              className="py-2.5 rounded-xl font-bold text-xs bg-white/15 hover:bg-white/25 text-white border border-white/15 transition cursor-pointer"
            >
              Rematch
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
