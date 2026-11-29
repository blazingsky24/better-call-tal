import React from 'react';

export function formatEvalDisplay(cpWhite, decimals = 1) {
  const cp = Number.isFinite(cpWhite) ? cpWhite : 0;
  if (Math.abs(cp) >= 9000) {
    if (Math.abs(cp) >= 9985) {
      return cp > 0 ? '1-0' : '0-1';
    }
    const mateSteps = Math.max(1, Math.round((10000 - Math.abs(cp)) / 50));
    return cp > 0 ? `M${mateSteps}` : `-M${mateSteps}`;
  }
  const pawns = cp / 100;
  return pawns >= 0 ? `+${pawns.toFixed(decimals)}` : pawns.toFixed(decimals);
}

export default function StockfishEvalBar({
  cpWhite = 20,
  winProbWhite = 0.52,
  orientation = 'w',
}) {
  let whiteFillPct = 50;
  if (cpWhite >= 9000) {
    whiteFillPct = 100;
  } else if (cpWhite <= -9000) {
    whiteFillPct = 0;
  } else {
    const wp = Number.isFinite(winProbWhite)
      ? winProbWhite
      : 1 / (1 + Math.exp(-0.00368208 * Math.max(-4000, Math.min(4000, cpWhite))));
    whiteFillPct = Math.max(4, Math.min(96, wp * 100));
  }

  const evalBarLabel = formatEvalDisplay(cpWhite, 1);
  const whiteIsAhead = cpWhite >= 0;
  const labelAtBottom =
    (orientation === 'w' && whiteIsAhead) || (orientation === 'b' && !whiteIsAhead);

  return (
    <div
      className="w-8 rounded-2xl overflow-hidden border relative shrink-0 shadow-sm select-none"
      style={{
        borderColor: 'var(--theme-deep)',
        backgroundColor: 'var(--theme-deep)',
      }}
    >
      <div
        className="w-full absolute inset-x-0 transition-all duration-300 ease-out"
        style={{
          height: `${whiteFillPct.toFixed(2)}%`,
          backgroundColor: 'var(--theme-light)',
          bottom: orientation === 'w' ? 0 : 'auto',
          top: orientation === 'b' ? 0 : 'auto',
        }}
      />
      <div
        className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] z-10 pointer-events-none opacity-45"
        style={{ backgroundColor: 'var(--theme-mid)' }}
      />
      <span
        className={`absolute inset-x-0 text-center text-[10px] font-mono font-bold z-20 px-0.5 leading-tight tracking-tighter ${
          labelAtBottom ? 'bottom-1.5' : 'top-1.5'
        }`}
        style={{
          color: whiteIsAhead ? 'var(--theme-deep)' : 'var(--theme-light)',
        }}
      >
        {evalBarLabel}
      </span>
    </div>
  );
}
