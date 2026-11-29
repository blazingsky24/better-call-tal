import React from 'react';
import MoveClassificationBadge, {
  CLASSIFICATION_META,
} from '../MoveClassificationBadge';
import { formatEvalDisplay } from './StockfishEvalBar';

export default function ReviewCoachCard({
  activePly,
  exploredState,
  rawCpWhite,
  onResetExplore,
}) {
  const evalBoxLabel = formatEvalDisplay(rawCpWhite, 2);
  const pillClass =
    CLASSIFICATION_META[activePly?.classification]?.pillClass ||
    CLASSIFICATION_META.Good.pillClass;

  return (
    <div
      className="p-4 rounded-xl border space-y-2"
      style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
    >
      {exploredState ? (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span
              className="text-xs font-bold px-2.5 py-0.5 rounded-full"
              style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            >
              Exploring Variation: {exploredState.moves.join(' ')}
            </span>
            <span className="text-xs font-mono font-bold">Eval: {evalBoxLabel}</span>
          </div>
          <p className="text-xs leading-relaxed">
            {exploredState.loading
              ? 'Calculating Stockfish 17 continuation...'
              : exploredState.bestMoveSan
              ? `Best reply from here is ${exploredState.bestMoveSan} (${exploredState.pv
                  .slice(0, 4)
                  .join(' ')}). Keep moving pieces on the board to test ideas.`
              : 'Move any piece on the board to keep exploring this variation.'}
          </p>
          <button
            onClick={onResetExplore}
            style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
            className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer"
          >
            ↩ Return to Game Move
          </button>
        </div>
      ) : activePly ? (
        <>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MoveClassificationBadge
                classification={activePly.classification}
                size="md"
              />
              <span className="font-bold text-sm">
                {activePly.move_number}
                {activePly.color === 'white' || activePly.color === 'w' ? '. ' : '... '}
                {activePly.san}
              </span>
              <span
                className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${pillClass}`}
              >
                {activePly.classification} ({activePly.accuracy}%)
              </span>
            </div>
            <span className="text-xs font-mono font-bold">Eval: {evalBoxLabel}</span>
          </div>

          <p className="text-xs leading-relaxed">{activePly.coach?.text}</p>

          {activePly.best_move_san &&
            activePly.best_move_san !== activePly.san &&
            activePly.classification !== 'Book' && (
              <div className="pt-1 flex items-center gap-2 text-xs font-semibold">
                <span>Best Move:</span>
                <span className="font-mono font-bold underline">
                  {activePly.best_move_san}
                </span>
              </div>
            )}
          <p className="text-[11px] opacity-65 pt-0.5">
            Tip: Drag or click any piece on the board to try out alternative moves from this
            position.
          </p>
        </>
      ) : (
        <p className="text-xs opacity-80">
          Use Next / Play to step through the game, or move any piece on the board to explore
          variations.
        </p>
      )}
    </div>
  );
}
