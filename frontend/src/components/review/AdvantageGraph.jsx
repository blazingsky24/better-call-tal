import React from 'react';

export default function AdvantageGraph({
  plies = [],
  plyIndex = -1,
  openingName = '',
  onSelectPly,
}) {
  return (
    <div
      className="p-3.5 rounded-xl border"
      style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
    >
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
          Advantage Graph
        </span>
        <span className="text-[11px] font-bold truncate max-w-[220px]">
          {openingName}
        </span>
      </div>
      <svg viewBox="0 0 400 64" className="w-full h-14 overflow-visible">
        <line
          x1="0"
          y1="32"
          x2="400"
          y2="32"
          stroke="currentColor"
          strokeOpacity="0.25"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        {plies.length > 1 && (
          <polyline
            fill="none"
            stroke="var(--theme-deep)"
            strokeWidth="2.4"
            points={plies
              .map((p, i) => {
                const wp = Math.max(
                  0,
                  Math.min(1, p.w_white_after ?? p.win_prob_white ?? 0.5)
                );
                const x = (i / (plies.length - 1)) * 390 + 5;
                const y = 58 - wp * 52;
                return `${x},${y}`;
              })
              .join(' ')}
          />
        )}
        {plies.map((p, i) => {
          const wp = Math.max(
            0,
            Math.min(1, p.w_white_after ?? p.win_prob_white ?? 0.5)
          );
          const x = plies.length > 1 ? (i / (plies.length - 1)) * 390 + 5 : 200;
          const y = 58 - wp * 52;
          const isSelected = i === plyIndex;
          return (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={isSelected ? 5 : 2.6}
              className="cursor-pointer"
              fill={
                p.classification === 'Blunder'
                  ? '#dc2626'
                  : p.classification === 'Mistake'
                  ? '#ea580c'
                  : 'var(--theme-deep)'
              }
              onClick={() => onSelectPly(i)}
            />
          );
        })}
      </svg>
    </div>
  );
}
