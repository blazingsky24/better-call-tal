import React from 'react';
import MoveClassificationBadge from '../MoveClassificationBadge';

export default function ReviewMoveList({
  plies = [],
  plyIndex = -1,
  exploredState = null,
  onSelectPly,
}) {
  const moveRows = [];
  for (let i = 0; i < plies.length; i += 2) {
    moveRows.push({
      moveNum: Math.floor(i / 2) + 1,
      w: plies[i],
      wIdx: i,
      b: plies[i + 1] || null,
      bIdx: i + 1,
    });
  }

  return (
    <div
      className="flex-1 min-h-[340px] max-h-[440px] overflow-y-auto rounded-xl border p-2.5 space-y-1 text-xs"
      style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
    >
      {moveRows.map((row) => (
        <div
          key={row.moveNum}
          className="grid grid-cols-7 items-center px-2 py-1.5 rounded hover:bg-black/5 gap-1"
        >
          <span className="opacity-65 font-mono">{row.moveNum}.</span>
          <button
            onClick={() => onSelectPly(row.wIdx)}
            style={
              plyIndex === row.wIdx && !exploredState
                ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                : {}
            }
            className="col-span-3 flex items-center justify-between px-2.5 py-1 rounded text-left font-bold cursor-pointer gap-1.5"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <MoveClassificationBadge
                classification={row.w.classification}
                size="sm"
              />
              <span className="font-mono truncate">{row.w.san}</span>
            </div>
            <span className="text-[10px] opacity-80 truncate">
              {row.w.classification}
            </span>
          </button>
          {row.b ? (
            <button
              onClick={() => onSelectPly(row.bIdx)}
              style={
                plyIndex === row.bIdx && !exploredState
                  ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                  : {}
              }
              className="col-span-3 flex items-center justify-between px-2.5 py-1 rounded text-left font-bold cursor-pointer gap-1.5"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <MoveClassificationBadge
                  classification={row.b.classification}
                  size="sm"
                />
                <span className="font-mono truncate">{row.b.san}</span>
              </div>
              <span className="text-[10px] opacity-80 truncate">
                {row.b.classification}
              </span>
            </button>
          ) : (
            <span className="col-span-3" />
          )}
        </div>
      ))}
    </div>
  );
}
