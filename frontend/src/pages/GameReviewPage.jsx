import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Chess } from 'chess.js';
import Chessboard2D, { computeCapturedMaterial } from '../components/Chessboard2D';
import StockfishEvalBar from '../components/review/StockfishEvalBar';
import ReviewCoachCard from '../components/review/ReviewCoachCard';
import AdvantageGraph from '../components/review/AdvantageGraph';
import ReviewReportCard from '../components/review/ReviewReportCard';
import ReviewMoveList from '../components/review/ReviewMoveList';
import PgnImportModal from '../components/review/PgnImportModal';

export default function GameReviewPage({ user }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [gamesList, setGamesList] = useState([]);
  const [currentReview, setCurrentReview] = useState(null);
  const [plyIndex, setPlyIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [orientation, setOrientation] = useState('w');
  const [activeTab, setActiveTab] = useState('report');
  const [pgnModalOpen, setPgnModalOpen] = useState(false);
  const [customPgn, setCustomPgn] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [exploredState, setExploredState] = useState(null);

  const activeUserId = user?.user_id || 'guest';

  useEffect(() => {
    const requestedId = searchParams.get('gameId');
    if (requestedId) {
      loadReview(requestedId);
    }

    fetch(`/api/v1/reviews?limit=25&user_id=${encodeURIComponent(activeUserId)}`)
      .then((r) => r.json())
      .then((d) => {
        const list = d.games || [];
        setGamesList(list);
        if (!requestedId && list[0]?.game_id) {
          loadReview(list[0].game_id);
        }
      })
      .catch(() => {});
  }, [activeUserId]);

  useEffect(() => {
    const gid = searchParams.get('gameId');
    if (gid && gid !== currentReview?.game_id) {
      loadReview(gid);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!playing || !currentReview) return;
    const timer = setInterval(() => {
      setExploredState(null);
      setPlyIndex((prev) => {
        if (prev < currentReview.plies.length - 1) return prev + 1;
        setPlaying(false);
        return prev;
      });
    }, 900);
    return () => clearInterval(timer);
  }, [playing, currentReview]);

  useEffect(() => {
    function onKeyDown(e) {
      if (pgnModalOpen || !currentReview) return;
      const tag = (e.target?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const len = currentReview.plies?.length || 0;
      if (e.key === 'ArrowRight') {
        setPlaying(false);
        setExploredState(null);
        setPlyIndex((p) => Math.min(len - 1, p + 1));
      } else if (e.key === 'ArrowLeft') {
        setPlaying(false);
        setExploredState(null);
        setPlyIndex((p) => Math.max(-1, p - 1));
      } else if (e.key === 'f' || e.key === 'F') {
        setOrientation((prev) => (prev === 'w' ? 'b' : 'w'));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pgnModalOpen, currentReview]);

  async function loadReview(gameId) {
    try {
      const res = await fetch(`/api/v1/reviews/${gameId}`);
      if (!res.ok) return;
      const doc = await res.json();
      setCurrentReview(doc);
      setExploredState(null);
      setPlyIndex(doc.plies?.length > 0 ? 0 : -1);
      setPlaying(false);
      if (
        user?.username &&
        doc.black_player &&
        doc.black_player.toLowerCase() === user.username.toLowerCase() &&
        (!doc.white_player || doc.white_player.toLowerCase() !== user.username.toLowerCase())
      ) {
        setOrientation('b');
      } else {
        setOrientation('w');
      }
    } catch {}
  }

  function jumpToPly(idx) {
    setPlaying(false);
    setExploredState(null);
    setPlyIndex(idx);
  }

  function toggleFlipBoard() {
    setOrientation((prev) => (prev === 'w' ? 'b' : 'w'));
  }

  async function handleExploreMove(from, to, promotion) {
    setPlaying(false);
    const plies = currentReview?.plies || [];
    const activePly = plyIndex >= 0 && plyIndex < plies.length ? plies[plyIndex] : null;
    const baseFen =
      exploredState?.fen ||
      (activePly
        ? activePly.fen_after
        : currentReview?.starting_fen ||
          plies[0]?.fen_before ||
          'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');

    const prevCpWhite = exploredState
      ? exploredState.cpWhite
      : activePly
      ? activePly.cp_white_after ?? activePly.cp_after_white ?? 0
      : 20;
    const prevWinProbWhite = exploredState
      ? exploredState.winProbWhite
      : activePly
      ? activePly.w_white_after ?? activePly.win_prob_white ?? 0.5
      : 0.52;

    const temp = new Chess();
    try {
      temp.load(baseFen);
      const mv = temp.move({ from, to, promotion: promotion || 'q' });
      if (!mv) return;
      const newFen = temp.fen();
      const historySans = [...(exploredState?.moves || []), mv.san];

      let immediateCp = prevCpWhite;
      let immediateWp = prevWinProbWhite;
      if (temp.isCheckmate()) {
        immediateCp = temp.turn() === 'w' ? -10000 : 10000;
        immediateWp = temp.turn() === 'w' ? 0.0 : 1.0;
      } else if (temp.isDraw() || temp.isStalemate() || temp.isThreefoldRepetition()) {
        immediateCp = 0;
        immediateWp = 0.5;
      }

      setExploredState({
        fen: newFen,
        lastMove: { from: mv.from, to: mv.to },
        moves: historySans,
        cpWhite: immediateCp,
        winProbWhite: immediateWp,
        bestMoveSan: null,
        pv: [],
        loading: true,
      });

      const res = await fetch('/api/v1/engine/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fen: newFen }),
      });
      if (res.ok) {
        const evalData = await res.json();
        const cp = Number.isFinite(evalData.cp_white) ? evalData.cp_white : immediateCp;
        const wp = Number.isFinite(evalData.win_prob_white)
          ? evalData.win_prob_white
          : immediateWp;
        let bestReplySan = evalData.optimal_pv?.[0] || evalData.best_move_san || null;
        if (!bestReplySan && evalData.best_move_uci) {
          try {
            const b2 = new Chess(newFen);
            const bm = b2.move({
              from: evalData.best_move_uci.slice(0, 2),
              to: evalData.best_move_uci.slice(2, 4),
              promotion: 'q',
            });
            if (bm) bestReplySan = bm.san;
          } catch {}
        }
        setExploredState((prev) =>
          prev && prev.fen === newFen
            ? {
                ...prev,
                cpWhite: cp,
                winProbWhite: wp,
                bestMoveSan: bestReplySan,
                pv: evalData.optimal_pv || [],
                loading: false,
              }
            : prev
        );
      } else {
        setExploredState((prev) =>
          prev && prev.fen === newFen ? { ...prev, loading: false } : prev
        );
      }
    } catch {}
  }

  async function handleAnalyzeCustomPgn() {
    if (!customPgn.trim()) return;
    setAnalyzing(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/v1/reviews/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pgn: customPgn,
          white_player: user?.username || 'White',
          black_player: 'Opponent',
          persona: 'generic',
          user_id: activeUserId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || data.detail || 'Invalid PGN');
        return;
      }
      if (data.review) {
        setCurrentReview(data.review);
        setExploredState(null);
        setPlyIndex(0);
        setPgnModalOpen(false);
        setCustomPgn('');
        if (data.game) {
          setGamesList((prev) => [data.game, ...prev]);
          setSearchParams({ gameId: data.game.game_id });
        }
      }
    } catch (e) {
      setErrorMsg(e.message);
    } finally {
      setAnalyzing(false);
    }
  }

  const plies = currentReview?.plies || [];
  const totalFullMoves = Math.ceil(plies.length / 2);
  const activePly = plyIndex >= 0 && plyIndex < plies.length ? plies[plyIndex] : null;
  const boardFen = exploredState
    ? exploredState.fen
    : activePly
    ? activePly.fen_after
    : currentReview?.starting_fen ||
      plies[0]?.fen_before ||
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const lastMove = exploredState
    ? exploredState.lastMove
    : activePly
    ? { from: activePly.uci.slice(0, 2), to: activePly.uci.slice(2, 4) }
    : null;

  const boardMoveBadge =
    !exploredState && activePly
      ? {
          square: activePly.to_square || activePly.uci?.slice(2, 4),
          classification: activePly.classification,
        }
      : null;

  const rawCpWhite = exploredState
    ? exploredState.cpWhite ?? 0
    : activePly
    ? activePly.cp_white_after ?? activePly.cp_after_white ?? 0
    : plies[0]?.cp_white_before ?? 20;

  const rawWinProbWhite = exploredState
    ? exploredState.winProbWhite
    : activePly
    ? activePly.w_white_after ?? activePly.win_prob_white
    : 0.52;

  const material = computeCapturedMaterial(boardFen);

  const topIsBlack = orientation === 'w';
  const topPlayerName = topIsBlack
    ? currentReview?.black_player || 'Black'
    : currentReview?.white_player || 'White';
  const topCaptured = topIsBlack ? material.capturedByBlack : material.capturedByWhite;
  const topMaterialAdv = topIsBlack ? material.blackAdvantage : material.whiteAdvantage;
  const topAccuracy = topIsBlack
    ? currentReview?.black_accuracy ?? '--'
    : currentReview?.white_accuracy ?? '--';

  const bottomPlayerName = topIsBlack
    ? currentReview?.white_player || 'White'
    : currentReview?.black_player || 'Black';
  const bottomCaptured = topIsBlack ? material.capturedByWhite : material.capturedByBlack;
  const bottomMaterialAdv = topIsBlack ? material.whiteAdvantage : material.blackAdvantage;
  const bottomAccuracy = topIsBlack
    ? currentReview?.white_accuracy ?? '--'
    : currentReview?.black_accuracy ?? '--';

  return (
    <div className="w-full max-w-[1480px] mx-auto space-y-4">
      <div
        className="flex flex-wrap items-center justify-between gap-3 bg-white border rounded-2xl px-5 py-3 shadow-sm"
        style={{ borderColor: 'var(--theme-mid)' }}
      >
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => navigate('/')}
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
            className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer"
          >
            ← Back
          </button>
          <span className="text-sm font-bold">Stockfish 17 Game Review</span>
          {gamesList.length > 0 && (
            <select
              value={currentReview?.game_id || ''}
              onChange={(e) => setSearchParams({ gameId: e.target.value })}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="text-xs font-semibold border rounded-xl px-3 py-2 outline-none"
            >
              {gamesList.map((g) => (
                <option key={g.game_id} value={g.game_id}>
                  {g.white_player} vs {g.black_player} — {g.opening_name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleFlipBoard}
            title="Flip Board (Shortcut: F)"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
            className="px-3.5 py-2 rounded-xl border font-bold text-xs shadow-xs cursor-pointer flex items-center gap-1.5"
          >
            <span>⇅</span>
            <span>Flip Board</span>
          </button>
          <button
            onClick={() => setPgnModalOpen(true)}
            style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            className="px-4 py-2 rounded-xl font-bold text-xs shadow cursor-pointer"
          >
            + Paste PGN
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col items-center justify-between space-y-2.5">
          <div
            className="w-full max-w-[780px] flex items-center justify-between rounded-2xl border px-5 py-2.5 shadow-sm"
            style={{
              backgroundColor: 'rgba(255,255,255,0.65)',
              borderColor: 'var(--theme-mid)',
            }}
          >
            <div className="flex items-center gap-3">
              <span
                className="w-3.5 h-3.5 rounded-full border shrink-0"
                style={
                  topIsBlack
                    ? { backgroundColor: 'var(--theme-deep)', borderColor: 'var(--theme-deep)' }
                    : { backgroundColor: '#ffffff', borderColor: 'var(--theme-deep)' }
                }
              />
              <span className="font-bold text-sm">{topPlayerName}</span>
              {topCaptured.length > 0 && (
                <span className="text-sm tracking-tight opacity-85">
                  {topCaptured.join(' ')}
                  {topMaterialAdv > 0 ? ` +${topMaterialAdv}` : ''}
                </span>
              )}
            </div>
            <span
              className="text-xs font-mono font-bold px-2.5 py-1 rounded border"
              style={
                topIsBlack
                  ? {
                      backgroundColor: 'var(--theme-deep)',
                      color: 'var(--theme-light)',
                      borderColor: 'var(--theme-deep)',
                    }
                  : { backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }
              }
            >
              {topAccuracy}% Accuracy
            </span>
          </div>

          <div className="w-full max-w-[780px] flex gap-3 items-stretch">
            <StockfishEvalBar
              cpWhite={rawCpWhite}
              winProbWhite={rawWinProbWhite}
              orientation={orientation}
            />

            <div className="flex-1 aspect-square">
              <Chessboard2D
                fen={boardFen}
                orientation={orientation}
                interactive={true}
                framed={true}
                playerColor={null}
                lastMove={lastMove}
                moveBadge={boardMoveBadge}
                onMove={handleExploreMove}
              />
            </div>
          </div>

          <div
            className="w-full max-w-[780px] rounded-2xl border px-5 py-3 shadow-sm space-y-2.5"
            style={{
              backgroundColor: 'rgba(255,255,255,0.65)',
              borderColor: 'var(--theme-mid)',
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span
                  className="w-3.5 h-3.5 rounded-full border shrink-0"
                  style={
                    !topIsBlack
                      ? { backgroundColor: 'var(--theme-deep)', borderColor: 'var(--theme-deep)' }
                      : { backgroundColor: '#ffffff', borderColor: 'var(--theme-deep)' }
                  }
                />
                <span className="font-bold text-sm">{bottomPlayerName}</span>
                {bottomCaptured.length > 0 && (
                  <span className="text-sm tracking-tight opacity-85">
                    {bottomCaptured.join(' ')}
                    {bottomMaterialAdv > 0 ? ` +${bottomMaterialAdv}` : ''}
                  </span>
                )}
              </div>
              <span
                className="text-xs font-mono font-bold px-2.5 py-1 rounded border"
                style={
                  !topIsBlack
                    ? {
                        backgroundColor: 'var(--theme-deep)',
                        color: 'var(--theme-light)',
                        borderColor: 'var(--theme-deep)',
                      }
                    : { backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }
                }
              >
                {bottomAccuracy}% Accuracy
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2">
              <button
                onClick={() => jumpToPly(-1)}
                style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
                className="py-2 rounded-xl border text-xs font-bold cursor-pointer"
              >
                ⏮ Start
              </button>
              <button
                onClick={() => jumpToPly(Math.max(-1, plyIndex - 1))}
                style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
                className="py-2 rounded-xl border text-xs font-bold cursor-pointer"
              >
                ◀ Prev
              </button>
              <button
                onClick={() => {
                  setExploredState(null);
                  setPlaying((p) => !p);
                }}
                style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
                className="py-2 rounded-xl text-xs font-bold shadow cursor-pointer"
              >
                {playing ? '⏸ Pause' : '▶ Play'}
              </button>
              <button
                onClick={() => jumpToPly(Math.min(plies.length - 1, plyIndex + 1))}
                style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
                className="py-2 rounded-xl border text-xs font-bold cursor-pointer"
              >
                Next ▶
              </button>
              <button
                onClick={() => jumpToPly(plies.length - 1)}
                style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
                className="py-2 rounded-xl border text-xs font-bold cursor-pointer"
              >
                End ⏭
              </button>
              <button
                onClick={toggleFlipBoard}
                title="Flip Board (F)"
                style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
                className="py-2 rounded-xl border text-xs font-bold cursor-pointer"
              >
                ⇅ Flip
              </button>
            </div>
          </div>
        </div>

        <div
          className="lg:col-span-5 bg-white border rounded-2xl p-5 shadow-md flex flex-col justify-between space-y-4"
          style={{ borderColor: 'var(--theme-mid)' }}
        >
          <ReviewCoachCard
            activePly={activePly}
            exploredState={exploredState}
            rawCpWhite={rawCpWhite}
            onResetExplore={() => setExploredState(null)}
          />

          <AdvantageGraph
            plies={plies}
            plyIndex={plyIndex}
            openingName={currentReview?.opening_name}
            onSelectPly={jumpToPly}
          />

          <div
            className="grid grid-cols-2 gap-2 p-1 rounded-xl border"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          >
            <button
              onClick={() => setActiveTab('report')}
              style={
                activeTab === 'report'
                  ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                  : {}
              }
              className="py-2 rounded-lg text-xs font-bold transition cursor-pointer"
            >
              Report Card
            </button>
            <button
              onClick={() => setActiveTab('moves')}
              style={
                activeTab === 'moves'
                  ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                  : {}
              }
              className="py-2 rounded-lg text-xs font-bold transition cursor-pointer"
            >
              Moves ({totalFullMoves})
            </button>
          </div>

          {activeTab === 'report' ? (
            <ReviewReportCard currentReview={currentReview} />
          ) : (
            <ReviewMoveList
              plies={plies}
              plyIndex={plyIndex}
              exploredState={exploredState}
              onSelectPly={jumpToPly}
            />
          )}
        </div>
      </div>

      <PgnImportModal
        open={pgnModalOpen}
        customPgn={customPgn}
        onChangePgn={setCustomPgn}
        errorMsg={errorMsg}
        analyzing={analyzing}
        onClose={() => setPgnModalOpen(false)}
        onAnalyze={handleAnalyzeCustomPgn}
      />
    </div>
  );
}
