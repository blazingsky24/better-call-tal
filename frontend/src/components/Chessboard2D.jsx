import React, { useState, useEffect } from 'react';
import { Chess } from 'chess.js';
import { PieceSvg } from './PieceIcons';
import MoveClassificationBadge from './MoveClassificationBadge';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

const STARTING_COUNTS = { p: 8, n: 2, b: 2, r: 2, q: 1 };
const PIECE_VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9 };
const PIECE_GLYPHS = { p: '♟', n: '♞', b: '♝', r: '♜', q: '♛' };

export function computeCapturedMaterial(fen) {
  const current = {
    w: { p: 0, n: 0, b: 0, r: 0, q: 0 },
    b: { p: 0, n: 0, b: 0, r: 0, q: 0 },
  };
  try {
    const boardPart = (fen || '').split(' ')[0] || '';
    for (const ch of boardPart) {
      const lower = ch.toLowerCase();
      if (STARTING_COUNTS[lower] !== undefined) {
        const side = ch === lower ? 'b' : 'w';
        current[side][lower] += 1;
      }
    }
  } catch {}

  const capturedByWhite = [];
  const capturedByBlack = [];
  let whiteMat = 0;
  let blackMat = 0;

  for (const type of ['q', 'r', 'b', 'n', 'p']) {
    whiteMat += current.w[type] * PIECE_VALUES[type];
    blackMat += current.b[type] * PIECE_VALUES[type];

    const missingBlack = Math.max(0, STARTING_COUNTS[type] - current.b[type]);
    for (let i = 0; i < missingBlack; i++) capturedByWhite.push(PIECE_GLYPHS[type]);

    const missingWhite = Math.max(0, STARTING_COUNTS[type] - current.w[type]);
    for (let i = 0; i < missingWhite; i++) capturedByBlack.push(PIECE_GLYPHS[type]);
  }

  return {
    capturedByWhite,
    capturedByBlack,
    whiteAdvantage: Math.max(0, whiteMat - blackMat),
    blackAdvantage: Math.max(0, blackMat - whiteMat),
  };
}

export default function Chessboard2D({
  fen,
  orientation = 'w',
  interactive = true,
  playerColor = 'w',
  canPremove = false,
  framed = true,
  lastMove = null,
  moveBadge = null,
  onMove = null,
}) {
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [legalMoves, setLegalMoves] = useState([]);
  const [pendingPromotion, setPendingPromotion] = useState(null);
  const [draggedFrom, setDraggedFrom] = useState(null);
  const [premove, setPremove] = useState(null);

  const chess = new Chess();
  try {
    chess.load(fen);
  } catch (e) {}

  const displayRanks = orientation === 'w' ? RANKS : [...RANKS].reverse();
  const displayFiles = orientation === 'w' ? FILES : [...FILES].reverse();
  const inCheck = chess.inCheck();
  const turnColor = chess.turn();

  useEffect(() => {
    if (!premove || !interactive || !onMove || !playerColor) return;
    const checkChess = new Chess();
    try {
      checkChess.load(fen);
    } catch {
      return;
    }
    if (checkChess.turn() === playerColor) {
      const { from, to } = premove;
      setPremove(null);
      setSelectedSquare(null);
      setLegalMoves([]);
      try {
        const legal = checkChess.moves({ square: from, verbose: true });
        const valid = legal.find((m) => m.to === to);
        if (valid) {
          onMove(from, to, 'q');
        }
      } catch {}
    }
  }, [fen, premove, interactive, onMove, playerColor]);

  function selectSq(sq) {
    setSelectedSquare(sq);
    try {
      if (!playerColor || turnColor === playerColor) {
        const moves = chess.moves({ square: sq, verbose: true });
        setLegalMoves(moves);
      } else {
        setLegalMoves([]);
      }
    } catch {
      setLegalMoves([]);
    }
  }

  function handleSquareClick(sq) {
    if (!interactive || !onMove) return;

    const isPlayerTurn = !playerColor || turnColor === playerColor;

    if (!isPlayerTurn && canPremove) {
      if (selectedSquare && selectedSquare !== sq) {
        setPremove({ from: selectedSquare, to: sq });
        setSelectedSquare(null);
        return;
      }
      const piece = chess.get(sq);
      if (piece && piece.color === playerColor) {
        setPremove(null);
        setSelectedSquare(sq);
      } else {
        setPremove(null);
        setSelectedSquare(null);
      }
      return;
    }

    if (selectedSquare) {
      const match = legalMoves.find((m) => m.to === sq);
      if (match) {
        if (match.promotion || match.flags?.includes('p')) {
          setPendingPromotion({ from: selectedSquare, to: sq });
        } else {
          onMove(selectedSquare, sq, null);
        }
        setSelectedSquare(null);
        setLegalMoves([]);
        return;
      }
    }

    const piece = chess.get(sq);
    if (piece && piece.color === turnColor && (!playerColor || piece.color === playerColor)) {
      selectSq(sq);
    } else {
      setSelectedSquare(null);
      setLegalMoves([]);
    }
  }

  function handleDrop(targetSq) {
    if (!interactive || !onMove || !draggedFrom || draggedFrom === targetSq) return;

    const isPlayerTurn = !playerColor || turnColor === playerColor;
    if (!isPlayerTurn && canPremove) {
      setPremove({ from: draggedFrom, to: targetSq });
      setDraggedFrom(null);
      setSelectedSquare(null);
      return;
    }

    let movesFromDrag = [];
    try {
      movesFromDrag = chess.moves({ square: draggedFrom, verbose: true });
    } catch {
      movesFromDrag = [];
    }
    const match = movesFromDrag.find((m) => m.to === targetSq);
    if (match) {
      if (match.promotion || match.flags?.includes('p')) {
        setPendingPromotion({ from: draggedFrom, to: targetSq });
      } else {
        onMove(draggedFrom, targetSq, null);
      }
    }
    setDraggedFrom(null);
    setSelectedSquare(null);
    setLegalMoves([]);
  }

  return (
    <div
      className={`relative w-full h-full aspect-square select-none ${
        framed ? 'p-3 rounded-2xl shadow-xl' : ''
      }`}
      style={framed ? { backgroundColor: 'var(--theme-deep)' } : undefined}
    >
      <div className="w-full h-full grid grid-cols-8 grid-rows-8 rounded-lg overflow-hidden">
        {displayRanks.map((rank, rIdx) =>
          displayFiles.map((file, fIdx) => {
            const squareName = file + rank;
            const fileIndex = FILES.indexOf(file);
            const rankIndex = RANKS.indexOf(rank);
            const isLight = (fileIndex + rankIndex) % 2 === 0;
            const piece = chess.get(squareName);

            const isLastMove =
              lastMove && (lastMove.from === squareName || lastMove.to === squareName);
            const isSelected = selectedSquare === squareName;
            const isPremoveSq =
              premove && (premove.from === squareName || premove.to === squareName);
            const isKingCheck =
              inCheck && piece && piece.type === 'k' && piece.color === turnColor;
            const targetMove = legalMoves.find((m) => m.to === squareName);
            const hasMoveBadge =
              moveBadge &&
              moveBadge.square === squareName &&
              moveBadge.classification;

            return (
              <div
                key={squareName}
                onClick={() => handleSquareClick(squareName)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDrop(squareName)}
                style={{
                  backgroundColor: isPremoveSq
                    ? '#e09f67'
                    : isLight
                    ? 'var(--theme-light)'
                    : 'var(--theme-mid)',
                  color: 'var(--theme-deep)',
                }}
                className={`relative flex items-center justify-center cursor-pointer ${
                  isLastMove && !isPremoveSq ? 'square-highlight-last' : ''
                } ${isSelected ? 'square-highlight-selected' : ''} ${
                  isKingCheck ? 'square-highlight-check' : ''
                }`}
              >
                {fIdx === 0 && (
                  <span className="absolute top-1 left-1.5 text-[11px] font-bold opacity-80 pointer-events-none leading-none">
                    {rank}
                  </span>
                )}
                {rIdx === 7 && (
                  <span className="absolute bottom-1 right-1.5 text-[11px] font-bold opacity-80 pointer-events-none leading-none">
                    {file}
                  </span>
                )}

                {hasMoveBadge && (
                  <div className="absolute top-0.5 right-0.5 z-20 pointer-events-none flex items-center justify-center w-full h-full">
                    <div className="w-full h-full flex items-start justify-end p-0.5">
                      <MoveClassificationBadge
                        classification={moveBadge.classification}
                        size="board"
                      />
                    </div>
                  </div>
                )}

                {piece && (
                  <div
                    draggable={
                      interactive &&
                      ((!playerColor && piece.color === turnColor) ||
                        piece.color === playerColor)
                    }
                    onDragStart={() => {
                      setDraggedFrom(squareName);
                      selectSq(squareName);
                    }}
                    className="chess-piece w-full h-full flex items-center justify-center z-10"
                  >
                    <PieceSvg pieceKey={piece.color + piece.type.toUpperCase()} />
                  </div>
                )}

                {targetMove && (
                  <div
                    className={
                      piece
                        ? 'absolute inset-1 rounded-full border-[4px] pointer-events-none z-20'
                        : 'w-4 h-4 rounded-full pointer-events-none z-20'
                    }
                    style={{
                      borderColor: piece ? 'var(--theme-deep)' : 'transparent',
                      backgroundColor: piece ? 'transparent' : 'var(--theme-deep)',
                      opacity: 0.45,
                    }}
                  />
                )}
              </div>
            );
          })
        )}
      </div>

      {premove && (
        <button
          type="button"
          onClick={() => setPremove(null)}
          className="absolute top-5 right-5 z-30 px-2.5 py-1 rounded-lg text-[11px] font-bold shadow-md cursor-pointer"
          style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
        >
          Premove: {premove.from}→{premove.to} (✕)
        </button>
      )}

      {pendingPromotion && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm rounded-2xl z-30 flex flex-col items-center justify-center p-4">
          <div className="bg-white p-4 rounded-2xl shadow-2xl border border-black/10 text-center">
            <p className="text-sm font-bold mb-3" style={{ color: 'var(--theme-deep)' }}>
              Choose Promotion Piece
            </p>
            <div className="flex gap-3">
              {['q', 'r', 'b', 'n'].map((p) => (
                <button
                  key={p}
                  onClick={() => {
                    onMove(pendingPromotion.from, pendingPromotion.to, p);
                    setPendingPromotion(null);
                  }}
                  className="w-16 h-16 rounded-xl flex items-center justify-center border hover:scale-105 transition cursor-pointer"
                  style={{
                    backgroundColor: 'var(--theme-light)',
                    borderColor: 'var(--theme-mid)',
                  }}
                >
                  <PieceSvg pieceKey={(playerColor || 'w') + p.toUpperCase()} />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
