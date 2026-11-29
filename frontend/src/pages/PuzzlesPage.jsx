import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Chess } from 'chess.js';
import Chessboard2D from '../components/Chessboard2D';

export const PUZZLES = [
  {
    id: 'puz-1',
    title: "Philidor's Legacy",
    theme: 'Smothered Mate (4 Moves)',
    rating: 1550,
    fen: 'r4r1k/ppp3pp/8/4N3/8/1Q6/PPP3PP/5R1K w - - 0 1',
    playerColor: 'w',
    solution: ['e5f7', 'h8g8', 'f7h6', 'g8h8', 'b3g8', 'f8g8', 'h6f7'],
    hint: 'Start with a discovered check by jumping your knight to f7, then sacrifice your queen on g8!',
  },
  {
    id: 'puz-2',
    title: 'Opera House Finale (Morphy)',
    theme: 'Queen Sacrifice & Mate',
    rating: 1450,
    fen: '4kb1r/p2n1ppp/4q3/4p1B1/4P3/1Q6/PPP2PPP/2KR4 w k - 0 1',
    playerColor: 'w',
    solution: ['b3b8', 'd7b8', 'd1d8'],
    hint: 'Deflect the Black knight from d7 with a queen sacrifice on b8, opening d8 for your rook.',
  },
  {
    id: 'puz-3',
    title: 'Greek Gift Discovery',
    theme: 'Discovered Attack on Queen',
    rating: 1500,
    fen: 'r1b2rk1/ppp2ppp/2n5/3q4/2P5/3B1N2/PP3PPP/R2Q1RK1 w - - 0 1',
    playerColor: 'w',
    solution: ['d3h7', 'g8h7', 'f3g5', 'h7g8', 'd1d5'],
    hint: 'Sacrifice your bishop on h7 with check, follow up with Ng5+, and capture the undefended queen on d5.',
  },
  {
    id: 'puz-4',
    title: "Anastasia's Mate",
    theme: 'Queen Sacrifice & Rook Lift',
    rating: 1400,
    fen: '5r1k/4N1pp/8/8/8/4R2Q/5PKP/8 w - - 0 1',
    playerColor: 'w',
    solution: ['h3h7', 'h8h7', 'e3h3'],
    hint: 'Your knight on e7 controls g8 and g6. Sacrifice the queen on h7 to open the h-file for your rook!',
  },
  {
    id: 'puz-5',
    title: 'Royal Family Fork',
    theme: 'Knight Fork & Rook Win',
    rating: 1250,
    fen: 'r3k2r/ppp2ppp/2n5/3N4/2B5/8/PPP2PPP/R3K2R w KQkq - 0 1',
    playerColor: 'w',
    solution: ['d5c7', 'e8d7', 'c7a8'],
    hint: 'Jump your knight to c7 to fork Black’s king on e8 and rook on a8.',
  },
  {
    id: 'puz-6',
    title: "Legal's Mate Trap",
    theme: 'Minor Piece Checkmate',
    rating: 1350,
    fen: 'r2qkbnr/ppp2ppp/2np4/4N3/2B1P1b1/2N5/PPPP1PPP/R1BbK2R w KQkq - 0 6',
    playerColor: 'w',
    solution: ['c4f7', 'e8e7', 'c3d5'],
    hint: 'Give check on f7 with your bishop to force the king to e7, then deliver checkmate with Nd5#.',
  },
  {
    id: 'puz-7',
    title: 'Queenside Pin & Overloaded Queen',
    theme: 'Mating Net vs Back-Rank Counter',
    rating: 1300,
    fen: '3r2k1/5p1p/5qpB/8/8/2Q5/5PPP/4R1K1 w - - 0 1',
    playerColor: 'w',
    solution: ['c3f6', 'd8d1', 'f6g7'],
    hint: 'Capture the queen on f6 first, then finish with Qg7# alongside your bishop on h6.',
  },
  {
    id: 'puz-8',
    title: 'Arabian Corner Mate',
    theme: 'Rook & Knight Coordination',
    rating: 1200,
    fen: '7k/R4p1p/5Np1/8/8/8/6PP/6K1 w - - 0 1',
    playerColor: 'w',
    solution: ['a7h7'],
    hint: 'Your knight on f6 defends h7 and covers g8.',
  },
];

export default function PuzzlesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [puzzleIdx, setPuzzleIdx] = useState(() => {
    const reqId = searchParams.get('puzzleId');
    const found = PUZZLES.findIndex((p) => p.id === reqId);
    return found >= 0 ? found : 0;
  });
  const currentPuzzle = PUZZLES[puzzleIdx];

  const chessRef = useRef(new Chess(currentPuzzle.fen));
  const [fen, setFen] = useState(currentPuzzle.fen);
  const [stepIdx, setStepIdx] = useState(0);
  const [status, setStatus] = useState('solving');
  const [message, setMessage] = useState('Find the best tactical move.');
  const [streak, setStreak] = useState(0);
  const [rating, setRating] = useState(1250);
  const [lastMove, setLastMove] = useState(null);

  useEffect(() => {
    const reqId = searchParams.get('puzzleId');
    if (reqId) {
      const idx = PUZZLES.findIndex((p) => p.id === reqId);
      if (idx >= 0 && idx !== puzzleIdx) {
        loadPuzzle(idx, false);
      }
    }
  }, [searchParams]);

  function loadPuzzle(idx, updateUrl = true) {
    const p = PUZZLES[idx];
    setPuzzleIdx(idx);
    if (updateUrl) {
      setSearchParams({ puzzleId: p.id });
    }
    chessRef.current = new Chess(p.fen);
    setFen(p.fen);
    setStepIdx(0);
    setStatus('solving');
    setLastMove(null);
    setMessage(`${p.playerColor === 'w' ? 'White' : 'Black'} to move — ${p.theme}`);
  }

  function handleMove(from, to, promotion) {
    if (status === 'solved') return;
    const expectedUci = currentPuzzle.solution[stepIdx];
    const playedUci = `${from}${to}`;

    if (expectedUci && expectedUci.startsWith(playedUci)) {
      const mv = chessRef.current.move({ from, to, promotion: promotion || 'q' });
      if (!mv) return;
      setFen(chessRef.current.fen());
      setLastMove({ from, to });

      if (stepIdx + 1 >= currentPuzzle.solution.length) {
        setStatus('solved');
        setStreak((s) => s + 1);
        setRating((r) => r + 15);
        setMessage('Puzzle Solved! Great calculation.');
      } else {
        setMessage('Best move! Opponent responds...');
        const oppUci = currentPuzzle.solution[stepIdx + 1];
        setTimeout(() => {
          const oppMv = chessRef.current.move({
            from: oppUci.slice(0, 2),
            to: oppUci.slice(2, 4),
            promotion: 'q',
          });
          if (oppMv) {
            setFen(chessRef.current.fen());
            setLastMove({ from: oppMv.from, to: oppMv.to });
          }
          setStepIdx((s) => s + 2);
          setMessage('Continue the combination!');
        }, 650);
      }
    } else {
      setStatus('wrong');
      setStreak(0);
      setMessage('Not the strongest continuation — try again or use Hint.');
    }
  }

  function showSolution() {
    const expectedUci = currentPuzzle.solution[stepIdx];
    if (!expectedUci) return;
    const from = expectedUci.slice(0, 2);
    const to = expectedUci.slice(2, 4);
    handleMove(from, to, 'q');
  }

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-7 flex flex-col items-center justify-between space-y-2.5">
        <div
          className="w-full max-w-[780px] flex items-center justify-between rounded-2xl border px-4 py-2.5 shadow-sm"
          style={{
            backgroundColor: 'rgba(255,255,255,0.65)',
            borderColor: 'var(--theme-mid)',
          }}
        >
          <div>
            <span className="font-bold text-base block">{currentPuzzle.title}</span>
            <span className="text-xs opacity-75">
              {currentPuzzle.theme} • Rating: {currentPuzzle.rating}
            </span>
          </div>
          <span
            className="px-3 py-1 rounded-full text-xs font-bold"
            style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
          >
            {currentPuzzle.playerColor === 'w' ? 'White to Move' : 'Black to Move'}
          </span>
        </div>

        <div className="w-full max-w-[780px] aspect-square">
          <Chessboard2D
            fen={fen}
            orientation={currentPuzzle.playerColor}
            playerColor={currentPuzzle.playerColor}
            framed={true}
            lastMove={lastMove}
            onMove={handleMove}
          />
        </div>

        <div
          className="w-full max-w-[780px] flex items-center justify-between rounded-2xl border px-4 py-2.5 shadow-sm"
          style={{
            backgroundColor: 'rgba(255,255,255,0.65)',
            borderColor: 'var(--theme-mid)',
          }}
        >
          <span className="text-xs font-semibold">
            Puzzle Rating: <strong>{rating}</strong>
          </span>
          <span className="text-xs font-bold">
            Streak: {streak} 🔥
          </span>
        </div>
      </div>

      <div
        className="lg:col-span-5 w-full bg-white border rounded-2xl p-6 shadow-md flex flex-col justify-between space-y-5"
        style={{ borderColor: 'var(--theme-mid)' }}
      >
        <div className="space-y-4">
          <div>
            <h2 className="font-grotesk font-bold text-xl">Tactical Puzzles</h2>
            <p className="text-xs opacity-75">
              Multi-move tactical combinations and checkmate patterns
            </p>
          </div>

          <div
            className="p-4 rounded-xl border text-sm font-semibold"
            style={{
              backgroundColor:
                status === 'solved'
                  ? '#dcfce7'
                  : status === 'wrong'
                  ? '#fee2e2'
                  : 'var(--theme-light)',
              borderColor: 'var(--theme-mid)',
            }}
          >
            {message}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              onClick={() => setMessage(`Hint: ${currentPuzzle.hint}`)}
              className="py-2.5 rounded-xl font-bold text-xs border transition cursor-pointer"
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
            >
              Hint
            </button>
            <button
              onClick={showSolution}
              className="py-2.5 rounded-xl font-bold text-xs border transition cursor-pointer"
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
            >
              Solution
            </button>
            <button
              onClick={() => loadPuzzle((puzzleIdx + 1) % PUZZLES.length)}
              style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
              className="py-2.5 rounded-xl font-bold text-xs shadow transition cursor-pointer"
            >
              Next →
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col min-h-[280px]">
          <span className="text-xs font-bold uppercase tracking-wider opacity-70 block mb-2">
            All Puzzles ({PUZZLES.length})
          </span>
          <div className="flex-1 overflow-y-auto space-y-2 pr-1">
            {PUZZLES.map((p, idx) => {
              const active = idx === puzzleIdx;
              return (
                <button
                  key={p.id}
                  onClick={() => loadPuzzle(idx)}
                  style={
                    active
                      ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                      : { backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }
                  }
                  className="w-full p-3.5 rounded-xl border text-left flex items-center justify-between transition cursor-pointer"
                >
                  <div>
                    <span className="text-xs font-bold block">
                      #{idx + 1} • {p.title}
                    </span>
                    <span className="text-[11px] opacity-80">{p.theme}</span>
                  </div>
                  <span className="text-xs font-mono font-bold">{p.rating}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
