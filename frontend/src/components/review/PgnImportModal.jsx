import React from 'react';

export default function PgnImportModal({
  open,
  customPgn,
  onChangePgn,
  errorMsg,
  analyzing,
  onClose,
  onAnalyze,
}) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div
        className="bg-white border rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl"
        style={{ borderColor: 'var(--theme-mid)', color: 'var(--theme-deep)' }}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-grotesk font-bold text-lg">Import PGN</h3>
          <button
            onClick={onClose}
            className="text-sm font-bold opacity-60 hover:opacity-100 cursor-pointer"
          >
            ✕
          </button>
        </div>
        <textarea
          rows={6}
          value={customPgn}
          onChange={(e) => onChangePgn(e.target.value)}
          placeholder="Paste any length PGN here (e.g. 70+ move tournament games, Chess.com / Lichess PGNs...)"
          className="w-full rounded-xl border p-3 text-xs font-mono outline-none"
          style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
        />
        {errorMsg && <p className="text-xs text-red-600 font-semibold">{errorMsg}</p>}
        <div className="flex justify-end gap-2">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ borderColor: 'var(--theme-mid)' }}
          >
            Cancel
          </button>
          <button
            onClick={onAnalyze}
            disabled={analyzing}
            style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            className="px-5 py-2 rounded-xl font-bold text-xs cursor-pointer"
          >
            {analyzing ? 'Analyzing with Stockfish 17...' : 'Review Game'}
          </button>
        </div>
      </div>
    </div>
  );
}
