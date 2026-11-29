import React from 'react';
import MoveClassificationBadge from '../MoveClassificationBadge';

const COUNT_ROWS = [
  { key: 'Great', label: 'Great', textColor: 'text-sky-700' },
  { key: 'Book', label: 'Book', textColor: 'text-amber-800' },
  { key: 'Best', label: 'Best', textColor: 'text-lime-800' },
  { key: 'Excellent', label: 'Excellent', textColor: 'text-emerald-700' },
  { key: 'Good', label: 'Good', textColor: 'text-slate-700' },
  { key: 'Inaccuracy', label: 'Inaccuracy', textColor: 'text-yellow-700' },
  { key: 'Mistake', label: 'Mistake', textColor: 'text-orange-700' },
  { key: 'Miss', label: 'Miss', textColor: 'text-rose-700' },
  { key: 'Blunder', label: 'Blunder', textColor: 'text-red-700' },
];

export function computeFallbackRating(acc) {
  if (!acc || acc <= 0) return 1200;
  const est = Math.round((1450 + (acc - 68) * 18.5) / 50) * 50;
  return Math.max(600, Math.min(2850, est));
}

function renderPhaseBadge(phaseObj) {
  if (!phaseObj || phaseObj.accuracy === null || phaseObj.accuracy === undefined) {
    return <span className="text-xs font-mono opacity-45">—</span>;
  }
  const b = phaseObj.badge || 'Good';
  return (
    <div className="inline-flex items-center gap-1.5">
      <MoveClassificationBadge classification={b} size="md" />
      <span className="font-mono font-bold text-xs">{phaseObj.accuracy}%</span>
    </div>
  );
}

export default function ReviewReportCard({ currentReview }) {
  const countsW = currentReview?.classification_counts?.white || {};
  const countsB = currentReview?.classification_counts?.black || {};

  const whiteGameRating =
    currentReview?.white_game_rating ||
    computeFallbackRating(currentReview?.white_accuracy);
  const blackGameRating =
    currentReview?.black_game_rating ||
    computeFallbackRating(currentReview?.black_accuracy);

  const phaseW = currentReview?.phase_stats?.white || {
    opening: { accuracy: currentReview?.white_accuracy, badge: 'Good' },
    middlegame: { accuracy: currentReview?.white_accuracy, badge: 'Good' },
    tactics: { accuracy: currentReview?.white_accuracy, badge: 'Good' },
    endgame: { accuracy: null, badge: '—' },
  };
  const phaseB = currentReview?.phase_stats?.black || {
    opening: { accuracy: currentReview?.black_accuracy, badge: 'Good' },
    middlegame: { accuracy: currentReview?.black_accuracy, badge: 'Good' },
    tactics: { accuracy: currentReview?.black_accuracy, badge: 'Good' },
    endgame: { accuracy: null, badge: '—' },
  };

  return (
    <div className="space-y-3 flex-1 flex flex-col justify-between">
      <div
        className="grid grid-cols-3 items-center text-center p-3.5 rounded-xl border"
        style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
      >
        <div>
          <span className="text-xs font-bold opacity-80 block truncate mb-1">
            {currentReview?.white_player || 'White'}
          </span>
          <span
            className="inline-block px-3 py-1 rounded-lg bg-white border font-grotesk font-bold text-xl shadow-xs"
            style={{ borderColor: 'var(--theme-mid)' }}
          >
            {currentReview?.white_accuracy ?? '--'}%
          </span>
        </div>
        <span className="text-xs font-bold uppercase tracking-wider opacity-65">
          Accuracy
        </span>
        <div>
          <span className="text-xs font-bold opacity-80 block truncate mb-1">
            {currentReview?.black_player || 'Black'}
          </span>
          <span
            className="inline-block px-3 py-1 rounded-lg font-grotesk font-bold text-xl shadow-xs"
            style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
          >
            {currentReview?.black_accuracy ?? '--'}%
          </span>
        </div>
      </div>

      <div
        className="rounded-xl border divide-y text-xs"
        style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
      >
        {COUNT_ROWS.map((row) => {
          const wCount = countsW[row.key] || 0;
          const bCount = countsB[row.key] || 0;
          return (
            <div
              key={row.key}
              className="grid grid-cols-3 items-center px-4 py-1.5"
              style={{ borderColor: 'var(--theme-mid)' }}
            >
              <span className="font-mono font-bold text-left text-sm">{wCount}</span>
              <div className="flex items-center justify-center gap-2">
                <MoveClassificationBadge classification={row.key} size="md" />
                <span className={`font-bold ${row.textColor} w-20 text-left`}>
                  {row.label}
                </span>
              </div>
              <span className="font-mono font-bold text-right text-sm">{bCount}</span>
            </div>
          );
        })}
      </div>

      <div
        className="rounded-xl border divide-y text-xs"
        style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
      >
        <div
          className="grid grid-cols-3 items-center px-4 py-2.5"
          style={{ borderColor: 'var(--theme-mid)' }}
        >
          <div className="text-left">
            <span
              className="inline-block px-2.5 py-1 rounded-lg font-mono font-bold text-xs"
              style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            >
              {whiteGameRating}
            </span>
          </div>
          <span className="font-bold text-center opacity-80">Game Rating</span>
          <div className="text-right">
            <span
              className="inline-block px-2.5 py-1 rounded-lg font-mono font-bold text-xs"
              style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            >
              {blackGameRating}
            </span>
          </div>
        </div>

        <div
          className="grid grid-cols-3 items-center px-4 py-2"
          style={{ borderColor: 'var(--theme-mid)' }}
        >
          <div className="text-left">{renderPhaseBadge(phaseW.opening)}</div>
          <span className="font-bold text-center opacity-75">Opening</span>
          <div className="text-right">{renderPhaseBadge(phaseB.opening)}</div>
        </div>

        <div
          className="grid grid-cols-3 items-center px-4 py-2"
          style={{ borderColor: 'var(--theme-mid)' }}
        >
          <div className="text-left">{renderPhaseBadge(phaseW.middlegame)}</div>
          <span className="font-bold text-center opacity-75">Middlegame</span>
          <div className="text-right">{renderPhaseBadge(phaseB.middlegame)}</div>
        </div>

        <div
          className="grid grid-cols-3 items-center px-4 py-2"
          style={{ borderColor: 'var(--theme-mid)' }}
        >
          <div className="text-left">{renderPhaseBadge(phaseW.tactics)}</div>
          <span className="font-bold text-center opacity-75">Tactics</span>
          <div className="text-right">{renderPhaseBadge(phaseB.tactics)}</div>
        </div>

        <div
          className="grid grid-cols-3 items-center px-4 py-2"
          style={{ borderColor: 'var(--theme-mid)' }}
        >
          <div className="text-left">{renderPhaseBadge(phaseW.endgame)}</div>
          <span className="font-bold text-center opacity-75">Endgame</span>
          <div className="text-right">{renderPhaseBadge(phaseB.endgame)}</div>
        </div>
      </div>
    </div>
  );
}
