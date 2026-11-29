import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Chess } from 'chess.js';
import Chessboard2D, { computeCapturedMaterial } from '../components/Chessboard2D';
import CountryFlag from '../components/CountryFlag';
import GameOverModal from '../components/GameOverModal';

export const TIME_CONTROLS = [
  { id: '1+0', label: '1 min', seconds: 60, inc: 0 },
  { id: '3+2', label: '3 + 2', seconds: 180, inc: 2 },
  { id: '5+0', label: '5 min', seconds: 300, inc: 0 },
  { id: '10+0', label: '10 min', seconds: 600, inc: 0 },
  { id: '15+10', label: '15 | 10', seconds: 900, inc: 10 },
  { id: 'unlimited', label: '∞', seconds: null, inc: 0 },
];

const AI_BOT_LEVELS = [
  { id: 'club', label: 'Casual', name: 'Desperado Casual', elo: 1250, budget: 0.7, persona: 'generic' },
  { id: 'tactical', label: 'Tactical', name: 'Desperado Tactical', elo: 1750, budget: 1.4, persona: 'generic' },
  { id: 'master', label: 'Master', name: 'Desperado Master', elo: 2250, budget: 2.3, persona: 'generic' },
];

function formatClock(seconds) {
  if (seconds === null || seconds === undefined) return '∞';
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function PlayBotPage({ user }) {
  const [searchParams] = useSearchParams();

  const gameRef = useRef(new Chess());
  const [fen, setFen] = useState(gameRef.current.fen());
  const [botLevel, setBotLevel] = useState(AI_BOT_LEVELS[1]);
  const [timeControl, setTimeControl] = useState(() => {
    const reqTime = searchParams.get('time');
    return TIME_CONTROLS.find((t) => t.id === reqTime) || TIME_CONTROLS[3];
  });
  const [playerColor, setPlayerColor] = useState('w');
  const [orientation, setOrientation] = useState('w');
  const [lastMove, setLastMove] = useState(null);
  const [moveHistory, setMoveHistory] = useState([]);
  const [viewPly, setViewPly] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [analyzingReview, setAnalyzingReview] = useState(false);
  const [savedGameId, setSavedGameId] = useState(null);
  const [savedMoveCounts, setSavedMoveCounts] = useState(null);

  const [gameOverState, setGameOverState] = useState(null);
  const [showGameOverModal, setShowGameOverModal] = useState(false);

  const [playerTime, setPlayerTime] = useState(timeControl.seconds);
  const [botTime, setBotTime] = useState(timeControl.seconds);

  useEffect(() => {
    const startFen = searchParams.get('fen');
    if (startFen) {
      try {
        gameRef.current.load(startFen);
        setFen(gameRef.current.fen());
        setMoveHistory([]);
        setViewPly(null);
        setSavedGameId(null);
        setSavedMoveCounts(null);
        setGameOverState(null);
        setShowGameOverModal(false);
      } catch {}
    }
    const reqTime = searchParams.get('time');
    if (reqTime) {
      const tc = TIME_CONTROLS.find((t) => t.id === reqTime);
      if (tc) {
        setTimeControl(tc);
        setPlayerTime(tc.seconds);
        setBotTime(tc.seconds);
      }
    }
  }, [searchParams]);

  useEffect(() => {
    if (
      timeControl.seconds === null ||
      moveHistory.length === 0 ||
      gameOverState !== null ||
      gameRef.current.isGameOver()
    ) {
      return;
    }
    const timer = setInterval(() => {
      if (thinking) {
        setBotTime((t) => {
          if (t === null) return null;
          if (t <= 1) {
            finalizeGameEnd(playerColor === 'w' ? '1-0' : '0-1', 'By Timeout');
            return 0;
          }
          return t - 1;
        });
      } else {
        setPlayerTime((t) => {
          if (t === null) return null;
          if (t <= 1) {
            finalizeGameEnd(playerColor === 'w' ? '0-1' : '1-0', 'By Timeout');
            return 0;
          }
          return t - 1;
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [thinking, moveHistory.length, timeControl, gameOverState, playerColor]);

  function selectTimeControl(tc) {
    setTimeControl(tc);
    setPlayerTime(tc.seconds);
    setBotTime(tc.seconds);
  }

  function finalizeGameEnd(resultStr, reasonLabel) {
    const isDraw = resultStr === '1/2-1/2';
    const whiteWon = resultStr === '1-0';
    const playerWon =
      !isDraw &&
      ((playerColor === 'w' && whiteWon) || (playerColor === 'b' && !whiteWon));
    const winnerLabel = whiteWon ? 'White' : 'Black';
    const ratingDelta = isDraw ? 0 : playerWon ? 10 : -8;

    setGameOverState({
      resultStr,
      reasonLabel,
      isDraw,
      playerWon,
      winnerLabel,
      ratingDelta,
    });
    setShowGameOverModal(true);
    saveGameToDatabase(resultStr);
  }

  function checkAndTriggerBoardGameOver() {
    if (!gameRef.current.isGameOver()) return false;
    if (gameRef.current.isCheckmate()) {
      const res = gameRef.current.turn() === 'w' ? '0-1' : '1-0';
      finalizeGameEnd(res, 'By Checkmate');
    } else {
      finalizeGameEnd('1/2-1/2', 'By Draw / Stalemate');
    }
    return true;
  }

  function handleResign() {
    if (moveHistory.length === 0 || gameOverState) return;
    setThinking(false);
    const res = playerColor === 'w' ? '0-1' : '1-0';
    finalizeGameEnd(res, 'By Resignation');
  }

  function startNewGame(colorChoice = playerColor, levelChoice = botLevel, tcChoice = timeControl) {
    gameRef.current.reset();
    setFen(gameRef.current.fen());
    setPlayerColor(colorChoice);
    setOrientation(colorChoice);
    setLastMove(null);
    setMoveHistory([]);
    setViewPly(null);
    setSavedGameId(null);
    setSavedMoveCounts(null);
    setGameOverState(null);
    setShowGameOverModal(false);
    setPlayerTime(tcChoice.seconds);
    setBotTime(tcChoice.seconds);
    if (colorChoice === 'b') {
      setThinking(true);
      setTimeout(() => requestAiBotMove(levelChoice, tcChoice), 1000);
    }
  }

  async function saveGameToDatabase(overrideResult = null) {
    if (savedGameId || gameRef.current.history().length === 0) return savedGameId;
    const playerName = user?.username || 'You';
    let resultStr = overrideResult || '*';
    if (resultStr === '*') {
      if (gameRef.current.isCheckmate()) {
        resultStr = gameRef.current.turn() === 'w' ? '0-1' : '1-0';
      } else if (gameRef.current.isDraw()) {
        resultStr = '1/2-1/2';
      }
    }
    try {
      const res = await fetch('/api/v1/reviews/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pgn: gameRef.current.pgn(),
          white_player: playerColor === 'w' ? playerName : botLevel.name,
          black_player: playerColor === 'b' ? playerName : botLevel.name,
          persona: 'generic',
          result: resultStr,
          opening_name: `Match vs ${botLevel.name}`,
          user_id: user?.user_id || 'guest',
        }),
      });
      if (!res.ok) return null;
      const data = await res.json();
      const sideKey = playerColor === 'w' ? 'white' : 'black';
      if (data?.review?.classification_counts?.[sideKey]) {
        setSavedMoveCounts(data.review.classification_counts[sideKey]);
      }
      if (data?.game?.game_id) {
        setSavedGameId(data.game.game_id);
        return data.game.game_id;
      }
    } catch {}
    return null;
  }

  async function requestAiBotMove(activeLevel = botLevel, activeTc = timeControl) {
    if (gameRef.current.isGameOver()) {
      setThinking(false);
      checkAndTriggerBoardGameOver();
      return;
    }
    setThinking(true);
    const startTime = Date.now();
    try {
      const res = await fetch('/api/v1/engine/move', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fen: gameRef.current.fen(),
          persona: activeLevel.persona,
          time_budget: activeLevel.budget,
        }),
      });
      if (!res.ok) throw new Error('Engine error');
      const data = await res.json();

      const elapsed = Date.now() - startTime;
      if (elapsed < 1000) {
        await new Promise((r) => setTimeout(r, 1000 - elapsed));
      }

      const mv = gameRef.current.move({
        from: data.from_square,
        to: data.to_square,
        promotion: data.promotion || 'q',
      });
      if (mv) {
        setFen(gameRef.current.fen());
        setLastMove({ from: mv.from, to: mv.to });
        setMoveHistory([...gameRef.current.history({ verbose: true })]);
        setViewPly(null);
        if (activeTc.seconds !== null && activeTc.inc > 0) {
          setBotTime((t) => (t !== null ? t + activeTc.inc : null));
        }
        checkAndTriggerBoardGameOver();
      }
    } catch {
      await new Promise((r) => setTimeout(r, 900));
      const legal = gameRef.current.moves({ verbose: true });
      if (legal.length > 0) {
        const mv = gameRef.current.move(legal[0]);
        setFen(gameRef.current.fen());
        setLastMove({ from: mv.from, to: mv.to });
        setMoveHistory([...gameRef.current.history({ verbose: true })]);
        setViewPly(null);
        checkAndTriggerBoardGameOver();
      }
    } finally {
      setThinking(false);
    }
  }

  function handleUserMove(from, to, promotion) {
    if (thinking || gameOverState || gameRef.current.isGameOver()) return;
    if (viewPly !== null) {
      setViewPly(null);
      return;
    }
    try {
      const mv = gameRef.current.move({ from, to, promotion: promotion || 'q' });
      if (!mv) return;
      setFen(gameRef.current.fen());
      setLastMove({ from: mv.from, to: mv.to });
      setMoveHistory([...gameRef.current.history({ verbose: true })]);
      setViewPly(null);
      if (timeControl.seconds !== null && timeControl.inc > 0) {
        setPlayerTime((t) => (t !== null ? t + timeControl.inc : null));
      }
      if (!checkAndTriggerBoardGameOver()) {
        setThinking(true);
        requestAiBotMove();
      }
    } catch {}
  }

  function undoLastTurn() {
    if (thinking || moveHistory.length === 0) return;
    gameRef.current.undo();
    if (gameRef.current.turn() !== playerColor && gameRef.current.history().length > 0) {
      gameRef.current.undo();
    }
    setFen(gameRef.current.fen());
    setMoveHistory([...gameRef.current.history({ verbose: true })]);
    setViewPly(null);
    setLastMove(null);
    setGameOverState(null);
    setShowGameOverModal(false);
  }

  async function handleReviewInNewTab() {
    if (moveHistory.length === 0 || analyzingReview) return;
    setAnalyzingReview(true);
    const reviewTab = window.open('about:blank', '_blank');
    try {
      let gid = savedGameId;
      if (!gid) {
        gid = await saveGameToDatabase(gameOverState?.resultStr);
      }
      if (gid) {
        const url = `${window.location.origin}/review?gameId=${encodeURIComponent(gid)}`;
        if (reviewTab) {
          reviewTab.location.href = url;
        } else {
          window.open(url, '_blank');
        }
      } else if (reviewTab) {
        reviewTab.close();
      }
    } finally {
      setAnalyzingReview(false);
    }
  }

  let displayedFen = fen;
  let displayedLastMove = lastMove;
  if (viewPly !== null) {
    if (viewPly === -1) {
      displayedFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
      displayedLastMove = null;
    } else if (moveHistory[viewPly]) {
      displayedFen = moveHistory[viewPly].after;
      displayedLastMove = {
        from: moveHistory[viewPly].from,
        to: moveHistory[viewPly].to,
      };
    }
  }

  const material = computeCapturedMaterial(displayedFen);
  const botCaptured =
    playerColor === 'w' ? material.capturedByBlack : material.capturedByWhite;
  const botAdvantage =
    playerColor === 'w' ? material.blackAdvantage : material.whiteAdvantage;
  const playerCaptured =
    playerColor === 'w' ? material.capturedByWhite : material.capturedByBlack;
  const playerAdvantage =
    playerColor === 'w' ? material.whiteAdvantage : material.blackAdvantage;

  const movePairs = [];
  for (let i = 0; i < moveHistory.length; i += 2) {
    movePairs.push({
      num: Math.floor(i / 2) + 1,
      w: moveHistory[i],
      wIdx: i,
      b: moveHistory[i + 1] || null,
      bIdx: i + 1,
    });
  }

  let statusLabel = thinking ? 'Opponent Turn' : 'Your Turn';
  if (gameOverState) {
    statusLabel = gameOverState.isDraw
      ? 'Draw'
      : `${gameOverState.winnerLabel} Won`;
  } else if (viewPly !== null) {
    statusLabel = 'Viewing Move';
  }

  return (
    <div className="w-full max-w-[1480px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
      <div className="lg:col-span-7 flex flex-col items-center justify-between space-y-2.5">
        <div
          className="w-full max-w-[780px] flex items-center justify-between rounded-2xl border px-4 py-2.5 shadow-sm"
          style={{
            backgroundColor: 'rgba(255,255,255,0.65)',
            borderColor: 'var(--theme-mid)',
          }}
        >
          <div className="flex items-center gap-3.5">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shadow-sm shrink-0"
              style={{
                backgroundColor: 'var(--theme-deep)',
                color: 'var(--theme-light)',
              }}
            >
              AI
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base leading-tight">
                  {botLevel.name}
                </span>
                <span
                  className="text-[10px] font-bold px-2 py-0.5 rounded uppercase"
                  style={{
                    backgroundColor: 'var(--theme-mid)',
                    color: 'var(--theme-deep)',
                  }}
                >
                  BOT
                </span>
                <span className="text-xs font-mono opacity-70">
                  ({botLevel.elo})
                </span>
              </div>
              {(botCaptured.length > 0 || botAdvantage > 0) && (
                <div className="flex items-center gap-1.5 text-sm leading-none mt-1">
                  <span className="tracking-tight">
                    {botCaptured.join(' ')}
                  </span>
                  {botAdvantage > 0 && (
                    <span className="font-mono font-bold text-xs opacity-80">
                      +{botAdvantage}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div
            className="px-4 py-2 rounded-xl font-mono font-bold text-base flex items-center gap-2 border"
            style={
              thinking
                ? {
                    backgroundColor: 'var(--theme-deep)',
                    color: 'var(--theme-light)',
                    borderColor: 'var(--theme-deep)',
                  }
                : {
                    backgroundColor: 'var(--theme-light)',
                    color: 'var(--theme-deep)',
                    borderColor: 'var(--theme-mid)',
                  }
            }
          >
            <span
              className={`w-2 h-2 rounded-full ${
                thinking ? 'bg-amber-400 animate-pulse' : 'bg-current opacity-40'
              }`}
            />
            <span>{formatClock(botTime)}</span>
          </div>
        </div>

        <div className="relative w-full max-w-[780px] aspect-square">
          <Chessboard2D
            fen={displayedFen}
            orientation={orientation}
            interactive={viewPly === null && !gameOverState}
            canPremove={true}
            framed={true}
            playerColor={playerColor}
            lastMove={displayedLastMove}
            onMove={handleUserMove}
          />

          <GameOverModal
            open={showGameOverModal && !!gameOverState}
            onClose={() => setShowGameOverModal(false)}
            playerWon={gameOverState?.playerWon}
            isDraw={gameOverState?.isDraw}
            winnerLabel={gameOverState?.winnerLabel}
            reasonLabel={gameOverState?.reasonLabel}
            userRating={user?.rating || 1200}
            ratingDelta={gameOverState?.ratingDelta || 0}
            opponentName={botLevel.name}
            moveCounts={savedMoveCounts}
            timeLabel={timeControl.label}
            analyzingReview={analyzingReview}
            onReviewGame={handleReviewInNewTab}
            onNewGame={() => startNewGame(playerColor)}
            onRematch={() => startNewGame(playerColor === 'w' ? 'b' : 'w')}
          />
        </div>

        <div
          className="w-full max-w-[780px] flex items-center justify-between rounded-2xl border px-4 py-2.5 shadow-sm"
          style={{
            backgroundColor: 'rgba(255,255,255,0.65)',
            borderColor: 'var(--theme-mid)',
          }}
        >
          <div className="flex items-center gap-3.5">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.username}
                className="w-11 h-11 rounded-xl object-cover border shrink-0"
                style={{ borderColor: 'var(--theme-deep)' }}
              />
            ) : (
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm border shrink-0"
                style={{
                  backgroundColor: 'var(--theme-mid)',
                  color: 'var(--theme-deep)',
                  borderColor: 'var(--theme-deep)',
                }}
              >
                {(user?.username || 'Y')[0].toUpperCase()}
              </div>
            )}

            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base leading-tight">
                  {user?.username || 'You'} ({playerColor === 'w' ? 'White' : 'Black'})
                </span>
                <CountryFlag country={user?.country || 'India'} className="w-5 h-3.5" />
                <span
                  className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--theme-deep)',
                    color: 'var(--theme-light)',
                  }}
                >
                  {statusLabel}
                </span>
                <span className="text-xs font-mono opacity-70">
                  ({user?.rating || 1200})
                </span>
              </div>
              {(playerCaptured.length > 0 || playerAdvantage > 0) && (
                <div className="flex items-center gap-1.5 text-sm leading-none mt-1">
                  <span className="tracking-tight">
                    {playerCaptured.join(' ')}
                  </span>
                  {playerAdvantage > 0 && (
                    <span className="font-mono font-bold text-xs opacity-80">
                      +{playerAdvantage}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          <div
            className="px-4 py-2 rounded-xl font-mono font-bold text-base flex items-center gap-2 border"
            style={
              !thinking
                ? {
                    backgroundColor: 'var(--theme-deep)',
                    color: 'var(--theme-light)',
                    borderColor: 'var(--theme-deep)',
                  }
                : {
                    backgroundColor: 'var(--theme-light)',
                    color: 'var(--theme-deep)',
                    borderColor: 'var(--theme-mid)',
                  }
            }
          >
            <span
              className={`w-2 h-2 rounded-full ${
                !thinking ? 'bg-emerald-400' : 'bg-current opacity-40'
              }`}
            />
            <span>{formatClock(playerTime)}</span>
          </div>
        </div>
      </div>

      <div
        className="lg:col-span-5 bg-white border rounded-2xl p-6 shadow-md flex flex-col justify-between space-y-4"
        style={{ borderColor: 'var(--theme-mid)' }}
      >
        <div className="space-y-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider opacity-70 block mb-2">
              Difficulty
            </span>
            <div className="grid grid-cols-3 gap-2">
              {AI_BOT_LEVELS.map((lvl) => {
                const active = botLevel.id === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    onClick={() => setBotLevel(lvl)}
                    style={
                      active
                        ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                        : { backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }
                    }
                    className="py-2.5 px-3 rounded-xl border text-center transition cursor-pointer"
                  >
                    <span className="text-xs font-bold block">{lvl.label}</span>
                    <span className="text-[11px] font-mono opacity-75">{lvl.elo}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider opacity-70 block mb-2">
              Time Control
            </span>
            <div className="grid grid-cols-6 gap-1.5">
              {TIME_CONTROLS.map((tc) => {
                const active = timeControl.id === tc.id;
                return (
                  <button
                    key={tc.id}
                    onClick={() => selectTimeControl(tc)}
                    style={
                      active
                        ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                        : { backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }
                    }
                    className="py-2 rounded-xl border text-xs font-bold transition cursor-pointer"
                  >
                    {tc.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="flex items-center justify-between p-3 rounded-xl border"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          >
            <span className="text-xs font-bold">Play As</span>
            <div className="flex gap-2">
              <button
                onClick={() => startNewGame('w')}
                style={
                  playerColor === 'w'
                    ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                    : {}
                }
                className="px-4 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer"
              >
                White
              </button>
              <button
                onClick={() => startNewGame('b')}
                style={
                  playerColor === 'b'
                    ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                    : {}
                }
                className="px-4 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer"
              >
                Black
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 flex flex-col min-h-[260px]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider opacity-75">
              Moves
            </span>
            {viewPly !== null ? (
              <button
                onClick={() => setViewPly(null)}
                className="text-xs font-bold underline cursor-pointer"
              >
                Return to Live Game
              </button>
            ) : (
              <span className="text-xs font-mono opacity-70">
                {Math.ceil(moveHistory.length / 2)} moves
              </span>
            )}
          </div>

          <div
            className="flex-1 min-h-[240px] max-h-[360px] overflow-y-auto rounded-xl border p-3 space-y-1 text-xs font-mono"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          >
            {movePairs.length === 0 ? (
              <p className="opacity-60 text-center py-20 font-sans">
                Make a move on the board to begin.
              </p>
            ) : (
              movePairs.map((pair) => {
                const activePly = viewPly === null ? moveHistory.length - 1 : viewPly;
                return (
                  <div
                    key={pair.num}
                    className="grid grid-cols-7 items-center px-2.5 py-1.5 rounded"
                  >
                    <span className="opacity-60">{pair.num}.</span>
                    <button
                      type="button"
                      onClick={() =>
                        setViewPly(
                          pair.wIdx === moveHistory.length - 1 ? null : pair.wIdx
                        )
                      }
                      style={
                        activePly === pair.wIdx
                          ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                          : {}
                      }
                      className="col-span-3 text-left px-2.5 py-1 rounded font-bold hover:bg-black/5 cursor-pointer"
                    >
                      {pair.w?.san}
                    </button>
                    {pair.b ? (
                      <button
                        type="button"
                        onClick={() =>
                          setViewPly(
                            pair.bIdx === moveHistory.length - 1 ? null : pair.bIdx
                          )
                        }
                        style={
                          activePly === pair.bIdx
                            ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                            : {}
                        }
                        className="col-span-3 text-left px-2.5 py-1 rounded font-bold hover:bg-black/5 cursor-pointer"
                      >
                        {pair.b.san}
                      </button>
                    ) : (
                      <span className="col-span-3" />
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="grid grid-cols-4 gap-2 mt-2">
            <button
              type="button"
              disabled={moveHistory.length === 0}
              onClick={() => setViewPly(-1)}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              ⏮
            </button>
            <button
              type="button"
              disabled={moveHistory.length === 0}
              onClick={() => {
                const cur = viewPly === null ? moveHistory.length - 1 : viewPly;
                setViewPly(Math.max(-1, cur - 1));
              }}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              ◀
            </button>
            <button
              type="button"
              disabled={moveHistory.length === 0 || viewPly === null}
              onClick={() => {
                if (viewPly === null) return;
                const next = viewPly + 1;
                setViewPly(next >= moveHistory.length - 1 ? null : next);
              }}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              ▶
            </button>
            <button
              type="button"
              disabled={moveHistory.length === 0 || viewPly === null}
              onClick={() => setViewPly(null)}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="py-2 rounded-xl border text-xs font-bold disabled:opacity-40 cursor-pointer"
            >
              ⏭
            </button>
          </div>
        </div>

        <div className="space-y-2.5 pt-1">
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => startNewGame(playerColor)}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="py-2.5 rounded-xl border font-bold text-xs transition cursor-pointer"
            >
              New Game
            </button>
            <button
              onClick={undoLastTurn}
              disabled={moveHistory.length === 0}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="py-2.5 rounded-xl border disabled:opacity-40 font-bold text-xs transition cursor-pointer"
            >
              Undo
            </button>
            <button
              onClick={() => setOrientation(orientation === 'w' ? 'b' : 'w')}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="py-2.5 rounded-xl border font-bold text-xs transition cursor-pointer"
            >
              Flip
            </button>
            {gameOverState ? (
              <button
                onClick={() => setShowGameOverModal(true)}
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
                className="py-2.5 rounded-xl border font-bold text-xs transition cursor-pointer"
              >
                Result
              </button>
            ) : (
              <button
                onClick={handleResign}
                disabled={moveHistory.length === 0}
                style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
                className="py-2.5 rounded-xl border disabled:opacity-40 font-bold text-xs text-rose-700 transition cursor-pointer"
              >
                Resign
              </button>
            )}
          </div>

          <button
            onClick={handleReviewInNewTab}
            disabled={moveHistory.length === 0 || analyzingReview}
            style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            className="w-full py-3 rounded-xl disabled:opacity-40 font-bold text-sm shadow transition cursor-pointer"
          >
            {analyzingReview ? 'Analyzing Game...' : '★ Game Review ↗'}
          </button>
        </div>
      </div>
    </div>
  );
}
