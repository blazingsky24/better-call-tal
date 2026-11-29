import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chess } from 'chess.js';
import Chessboard2D from '../components/Chessboard2D';
import CountryFlag from '../components/CountryFlag';
import { PUZZLES } from './PuzzlesPage';

const QUICK_TIMES = [
  { id: '3+2', label: '3 + 2' },
  { id: '1+0', label: '1 min' },
  { id: '10+0', label: '10 min' },
  { id: 'unlimited', label: '∞' },
];

const OPENING_PREVIEW_FEN =
  'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6';

export default function DashboardPage({ user }) {
  const navigate = useNavigate();
  const [selectedTime, setSelectedTime] = useState('10+0');
  const [games, setGames] = useState([]);
  const [openings, setOpenings] = useState([]);
  const [pgnModalOpen, setPgnModalOpen] = useState(false);
  const [customPgn, setCustomPgn] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const dailyPuzzle = PUZZLES[1];
  const activeUserId = user?.user_id || 'guest';

  useEffect(() => {
    fetch(`/api/v1/reviews?limit=12&user_id=${encodeURIComponent(activeUserId)}`)
      .then((r) => r.json())
      .then((d) => setGames(d.games || []))
      .catch(() => {});

    fetch('/api/v1/openings')
      .then((r) => r.json())
      .then((d) => setOpenings(d.openings || []))
      .catch(() => {});
  }, [activeUserId]);

  async function handleAnalyzePgn() {
    if (!customPgn.trim()) return;
    setAnalyzing(true);
    setErrorMsg('');
    const reviewTab = window.open('about:blank', '_blank');
    try {
      const res = await fetch('/api/v1/reviews/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pgn: customPgn,
          white_player: user?.username || 'White',
          black_player: 'Opponent',
          user_id: activeUserId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (reviewTab) reviewTab.close();
        setErrorMsg(data.error || data.detail || 'Invalid PGN');
        return;
      }
      if (data?.game?.game_id) {
        setPgnModalOpen(false);
        setCustomPgn('');
        setGames((prev) => [data.game, ...prev]);
        const url = `${window.location.origin}/review?gameId=${encodeURIComponent(data.game.game_id)}`;
        if (reviewTab) {
          reviewTab.location.href = url;
        } else {
          window.open(url, '_blank');
        }
      }
    } catch (e) {
      if (reviewTab) reviewTab.close();
      setErrorMsg(e.message);
    } finally {
      setAnalyzing(false);
    }
  }

  function openReviewInNewTab(gameId) {
    window.open(`/review?gameId=${encodeURIComponent(gameId)}`, '_blank');
  }

  const latestGame = games[0] || null;
  const featuredOpening = openings[0] || {
    name: 'Sicilian Defense: Najdorf',
    target_fen: OPENING_PREVIEW_FEN,
  };

  let latestGameFen =
    'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
  if (latestGame?.pgn) {
    try {
      const c = new Chess();
      c.loadPgn(latestGame.pgn);
      latestGameFen = c.fen();
    } catch {}
  }

  return (
    <div className="max-w-[1440px] mx-auto space-y-6 pb-8">
      <div className="flex items-center justify-between">
        <div
          onClick={() => navigate('/profile')}
          className="flex items-center gap-3 cursor-pointer"
        >
          {user?.avatar ? (
            <img
              src={user.avatar}
              alt={user.username}
              className="w-10 h-10 rounded-xl object-cover border shadow-sm"
              style={{ borderColor: 'var(--theme-deep)' }}
            />
          ) : (
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shadow-sm"
              style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            >
              {(user?.username || 'G')[0].toUpperCase()}
            </div>
          )}
          <div className="flex items-center gap-2">
            <span className="font-grotesk font-bold text-lg">
              {user ? user.username : 'Guest Player'}
            </span>
            <CountryFlag country={user?.country || 'India'} className="w-5 h-3.5" />
            <span className="text-xs font-mono opacity-75">
              ({user?.rating || 1200})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setPgnModalOpen(true)}
            style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
            className="px-3.5 py-2 rounded-xl border text-xs font-bold shadow-sm hover:opacity-90 cursor-pointer"
          >
            + Import PGN
          </button>
        </div>
      </div>

      <div
        className="bg-white/70 border rounded-2xl p-5 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
        style={{ borderColor: 'var(--theme-mid)' }}
      >
        <div className="lg:col-span-3 flex flex-col gap-3">
          <span className="font-grotesk font-bold text-base block">
            Play Chess
          </span>

          <div className="grid grid-cols-4 gap-1.5">
            {QUICK_TIMES.map((tc) => {
              const active = selectedTime === tc.id;
              return (
                <button
                  key={tc.id}
                  onClick={() => setSelectedTime(tc.id)}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--theme-deep)',
                          color: 'var(--theme-light)',
                          borderColor: 'var(--theme-deep)',
                        }
                      : {
                          backgroundColor: 'var(--theme-light)',
                          borderColor: 'var(--theme-mid)',
                        }
                  }
                  className="py-2 rounded-xl border text-xs font-bold transition cursor-pointer"
                >
                  {tc.label}
                </button>
              );
            })}
          </div>

          <button
            onClick={() => navigate(`/play-bot?time=${encodeURIComponent(selectedTime)}`)}
            style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            className="w-full py-3.5 rounded-xl font-grotesk font-bold text-base shadow-md hover:opacity-95 transition cursor-pointer"
          >
            Start Game
          </button>

          <div className="flex flex-col gap-2 flex-1 justify-end">
            <button
              onClick={() => navigate(`/play-bot?time=${encodeURIComponent(selectedTime)}`)}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-between hover:opacity-90 transition cursor-pointer"
            >
              <span>Play Bots</span>
              <span>→</span>
            </button>
            <button
              onClick={() => navigate('/grandmasters')}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-between hover:opacity-90 transition cursor-pointer"
            >
              <span>Play Grandmasters</span>
              <span>→</span>
            </button>
            <button
              onClick={() => navigate('/puzzles')}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-between hover:opacity-90 transition cursor-pointer"
            >
              <span>Tactical Puzzles</span>
              <span>→</span>
            </button>
            <button
              onClick={() => navigate('/openings')}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-between hover:opacity-90 transition cursor-pointer"
            >
              <span>Learn Openings</span>
              <span>→</span>
            </button>
            <button
              onClick={() => setPgnModalOpen(true)}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="w-full py-2.5 px-4 rounded-xl border text-xs font-bold flex items-center justify-between hover:opacity-90 transition cursor-pointer"
            >
              <span>Import & Analyze PGN</span>
              <span>↗</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-9 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div
            onClick={() => navigate('/puzzles')}
            className="bg-white border rounded-2xl p-3.5 flex flex-col justify-between shadow-sm hover:shadow-md transition cursor-pointer"
            style={{ borderColor: 'var(--theme-mid)' }}
          >
            <div className="aspect-square w-full pointer-events-none">
              <Chessboard2D
                fen={PUZZLES[0].fen}
                interactive={false}
                framed={false}
              />
            </div>
            <div className="pt-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold truncate">{PUZZLES[0].title}</span>
                <span className="font-mono font-bold opacity-75">
                  {PUZZLES[0].rating}
                </span>
              </div>
              <button
                type="button"
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
                className="w-full py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
              >
                Solve Puzzles
              </button>
            </div>
          </div>

          <div
            onClick={() => navigate('/openings')}
            className="bg-white border rounded-2xl p-3.5 flex flex-col justify-between shadow-sm hover:shadow-md transition cursor-pointer"
            style={{ borderColor: 'var(--theme-mid)' }}
          >
            <div className="aspect-square w-full pointer-events-none">
              <Chessboard2D
                fen={featuredOpening.target_fen || OPENING_PREVIEW_FEN}
                interactive={false}
                framed={false}
              />
            </div>
            <div className="pt-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold truncate">
                  {featuredOpening.name}
                </span>
                <span className="font-mono font-bold opacity-75">
                  {featuredOpening.eco || 'B90'}
                </span>
              </div>
              <button
                type="button"
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
                className="w-full py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
              >
                Practice Openings
              </button>
            </div>
          </div>

          <div
            onClick={() =>
              latestGame
                ? openReviewInNewTab(latestGame.game_id)
                : setPgnModalOpen(true)
            }
            className="bg-white border rounded-2xl p-3.5 flex flex-col justify-between shadow-sm hover:shadow-md transition cursor-pointer"
            style={{ borderColor: 'var(--theme-mid)' }}
          >
            <div className="aspect-square w-full pointer-events-none">
              <Chessboard2D
                fen={latestGameFen}
                interactive={false}
                framed={false}
              />
            </div>
            <div className="pt-3 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold truncate">
                  {latestGame
                    ? `vs ${
                        latestGame.white_player === (user?.username || 'You')
                          ? latestGame.black_player
                          : latestGame.white_player
                      }`
                    : 'Analyze Any Match'}
                </span>
                {latestGame && (
                  <span className="font-mono font-bold opacity-75">
                    {latestGame.white_accuracy}%
                  </span>
                )}
              </div>
              <button
                type="button"
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
                className="w-full py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
              >
                Review Game
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className="lg:col-span-8 bg-white/80 border rounded-2xl p-5 shadow-sm"
          style={{ borderColor: 'var(--theme-mid)' }}
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-grotesk font-bold text-lg">Game History</h2>
            <span className="text-xs font-mono opacity-70">
              {games.length} {games.length === 1 ? 'game' : 'games'}
            </span>
          </div>

          {games.length === 0 ? (
            <div
              className="p-10 rounded-xl border text-center space-y-3"
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
            >
              <p className="font-bold text-sm">No games played yet</p>
              <p className="text-xs opacity-75">
                Start a game above or import a PGN to build your game history and review your accuracy.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr
                    className="border-b opacity-65 text-[11px] uppercase tracking-wider"
                    style={{ borderColor: 'var(--theme-mid)' }}
                  >
                    <th className="py-2.5 px-2">Players</th>
                    <th className="py-2.5 px-2 text-center">Result</th>
                    <th className="py-2.5 px-2 text-center">Accuracy</th>
                    <th className="py-2.5 px-2 text-center">Moves</th>
                    <th className="py-2.5 px-2 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: 'var(--theme-mid)' }}>
                  {games.map((g) => {
                    const whiteScore =
                      g.result === '1-0' ? '1' : g.result === '0-1' ? '0' : '½';
                    const blackScore =
                      g.result === '0-1' ? '1' : g.result === '1-0' ? '0' : '½';
                    const dateStr = g.created_at
                      ? new Date(g.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })
                      : 'Today';
                    return (
                      <tr
                        key={g.game_id}
                        onClick={() => openReviewInNewTab(g.game_id)}
                        className="hover:bg-black/5 transition cursor-pointer"
                      >
                        <td className="py-3 px-2">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 font-bold">
                              <span className="w-2.5 h-2.5 rounded-xs bg-white border border-black/40 inline-block" />
                              <span>{g.white_player}</span>
                            </div>
                            <div className="flex items-center gap-2 font-bold opacity-85">
                              <span
                                className="w-2.5 h-2.5 rounded-xs inline-block"
                                style={{ backgroundColor: 'var(--theme-deep)' }}
                              />
                              <span>{g.black_player}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-2 text-center font-mono font-bold">
                          <div className="inline-flex items-center gap-1.5">
                            <div className="leading-tight">
                              <div>{whiteScore}</div>
                              <div>{blackScore}</div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-2 text-center">
                          <div className="inline-flex items-center gap-2">
                            <div className="font-mono font-bold leading-tight text-[11px]">
                              <div>{g.white_accuracy}%</div>
                              <div className="opacity-75">{g.black_accuracy}%</div>
                            </div>
                            <span
                              className="px-2.5 py-1 rounded-lg font-bold text-[11px]"
                              style={{
                                backgroundColor: 'var(--theme-light)',
                                border: '1px solid var(--theme-mid)',
                              }}
                            >
                              Review
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-2 text-center font-mono opacity-80">
                          {Math.ceil((g.total_plies || 2) / 2)}
                        </td>

                        <td className="py-3 px-2 text-right opacity-75 whitespace-nowrap">
                          {dateStr}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div
          onClick={() => navigate(`/puzzles?puzzleId=${encodeURIComponent(dailyPuzzle.id)}`)}
          className="lg:col-span-4 bg-white/80 border rounded-2xl p-4 shadow-sm space-y-3 hover:shadow-md transition cursor-pointer"
          style={{ borderColor: 'var(--theme-mid)' }}
        >
          <div className="flex items-center justify-between">
            <span className="font-grotesk font-bold text-base">
              Daily Puzzle
            </span>
            <span className="text-xs font-bold opacity-75">
              {dailyPuzzle.title}
            </span>
          </div>

          <div className="aspect-square w-full pointer-events-none">
            <Chessboard2D
              fen={dailyPuzzle.fen}
              interactive={false}
              framed={false}
              playerColor="w"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-xs font-semibold">White to Move — Click to Solve on Full Board</span>
            <button
              type="button"
              style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
              className="px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
            >
              Solve →
            </button>
          </div>
        </div>
      </div>

      {pgnModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div
            className="bg-white border rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl"
            style={{ borderColor: 'var(--theme-mid)', color: 'var(--theme-deep)' }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-grotesk font-bold text-lg">Import PGN</h3>
              <button
                onClick={() => setPgnModalOpen(false)}
                className="text-sm font-bold opacity-60 hover:opacity-100 cursor-pointer"
              >
                ✕
              </button>
            </div>
            <textarea
              rows={6}
              value={customPgn}
              onChange={(e) => setCustomPgn(e.target.value)}
              placeholder="Paste PGN moves here (e.g. 1. e4 e5 2. Nf3 Nc6 ...)"
              className="w-full rounded-xl p-3 text-xs font-mono border outline-none"
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
            />
            {errorMsg && <p className="text-xs text-red-600 font-semibold">{errorMsg}</p>}
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setPgnModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                style={{ borderColor: 'var(--theme-mid)' }}
              >
                Cancel
              </button>
              <button
                onClick={handleAnalyzePgn}
                disabled={analyzing}
                style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
                className="px-5 py-2 rounded-xl font-bold text-xs cursor-pointer"
              >
                {analyzing ? 'Analyzing...' : 'Review Game ↗'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
