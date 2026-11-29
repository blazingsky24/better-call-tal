import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Chess } from 'chess.js';
import Chessboard2D from '../components/Chessboard2D';

export default function OpeningsPage() {
  const navigate = useNavigate();
  const [openings, setOpenings] = useState([]);
  const [selectedOpening, setSelectedOpening] = useState(null);
  const [activeVariationIdx, setActiveVariationIdx] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [practiceMode, setPracticeMode] = useState(false);
  const [practiceMsg, setPracticeMsg] = useState('');
  const [practicedIds, setPracticedIds] = useState(() => {
    try {
      const saved = localStorage.getItem('desperado_practiced_openings');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    fetch('/api/v1/openings')
      .then((r) => r.json())
      .then((d) => {
        const list = d.openings || [];
        setOpenings(list);
        if (list.length > 0) {
          const first = list[0];
          const vars = first.variations || [];
          const mvs = vars[0]?.nodes || first.moves || first.nodes || [];
          setSelectedOpening(first);
          setActiveVariationIdx(0);
          setStepIdx(mvs.length - 1);
        }
      })
      .catch(() => {});
  }, []);

  function getActiveMoves(op = selectedOpening, varIdx = activeVariationIdx) {
    if (!op) return [];
    if (op.variations && op.variations[varIdx]?.nodes) {
      return op.variations[varIdx].nodes;
    }
    return op.moves || op.nodes || [];
  }

  function selectOpening(op) {
    const mvs = getActiveMoves(op, 0);
    setSelectedOpening(op);
    setActiveVariationIdx(0);
    setPracticeMode(false);
    setPracticeMsg('');
    setStepIdx(mvs.length - 1);
    setDrawerOpen(false);
  }

  function selectSubVariation(idx) {
    const mvs = getActiveMoves(selectedOpening, idx);
    setActiveVariationIdx(idx);
    setPracticeMode(false);
    setPracticeMsg('');
    setStepIdx(mvs.length - 1);
  }

  function startPracticeDrill() {
    if (!selectedOpening) return;
    const mvs = getActiveMoves();
    setPracticeMode(true);
    setStepIdx(0);
    setPracticeMsg(`Play move 1 (${mvs[0]?.san || ''}) on the board.`);
  }

  function markOpeningPracticed(openingId) {
    if (!practicedIds.includes(openingId)) {
      const updated = [...practicedIds, openingId];
      setPracticedIds(updated);
      try {
        localStorage.setItem('desperado_practiced_openings', JSON.stringify(updated));
      } catch {}
    }
  }

  function handleBoardMove(from, to) {
    if (!practiceMode || !selectedOpening) return;
    const moves = getActiveMoves();
    const expected = moves[stepIdx];
    if (!expected) return;

    const uciAttempt = `${from}${to}`;
    if (expected.uci.startsWith(uciAttempt)) {
      if (stepIdx + 1 < moves.length) {
        const nextIdx = stepIdx + 1;
        setStepIdx(nextIdx);
        setPracticeMsg(`Correct! Next move: ${moves[nextIdx].san}`);
      } else {
        setPracticeMode(false);
        markOpeningPracticed(selectedOpening.opening_id);
        setPracticeMsg('Line completed! You have practiced all book moves in this variation.');
      }
    } else {
      setPracticeMsg(`Book move is ${expected.san}. Try playing ${expected.san} on the board.`);
    }
  }

  const moves = getActiveMoves();
  const currentStep = moves[stepIdx] || null;
  const variationsList = selectedOpening?.variations || [
    {
      id: 'main',
      title: 'Main Line Theory',
      subtitle: selectedOpening?.category || 'Classical Continuation',
      nodes: moves,
    },
  ];
  const plans = selectedOpening?.strategic_plans || {
    white_plan: 'Control the center, develop minor pieces rapidly, and connect rooks before launching an attack.',
    black_plan: 'Contest central space with timely pawn breaks and coordinate pieces for active counterplay.',
    key_squares: 'd4, e4, d5, e5',
    pawn_breaks: 'd4-d5, e4-e5, ...c5, ...d5',
  };

  let boardFen =
    selectedOpening?.target_fen ||
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  let lastMove = null;

  if (practiceMode && currentStep) {
    const temp = new Chess();
    for (let i = 0; i < stepIdx; i++) {
      try {
        temp.move(moves[i].san);
      } catch {}
    }
    boardFen = temp.fen();
    if (stepIdx > 0 && moves[stepIdx - 1]) {
      lastMove = { from: moves[stepIdx - 1].from, to: moves[stepIdx - 1].to };
    }
  } else if (currentStep) {
    boardFen = currentStep.fen || currentStep.fen_after || boardFen;
    if (currentStep.from && currentStep.to) {
      lastMove = { from: currentStep.from, to: currentStep.to };
    }
  } else if (stepIdx === -1) {
    boardFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  }

  return (
    <div className="w-full max-w-[1520px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch relative">
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[2px] flex justify-end"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white h-full p-6 shadow-2xl border-l flex flex-col justify-between overflow-y-auto"
            style={{ borderColor: 'var(--theme-mid)', color: 'var(--theme-deep)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--theme-mid)' }}>
                <div>
                  <h3 className="font-grotesk font-bold text-lg">
                    Select Opening ({openings.length})
                  </h3>
                  <p className="text-xs opacity-70">
                    Choose an opening repertoire to study its lines and plans
                  </p>
                </div>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="w-8 h-8 rounded-xl border flex items-center justify-center font-bold text-sm cursor-pointer"
                  style={{ borderColor: 'var(--theme-mid)' }}
                >
                  ✕
                </button>
              </div>

              <div className="space-y-2">
                {openings.map((op) => {
                  const active = selectedOpening?.opening_id === op.opening_id;
                  const isPracticed = practicedIds.includes(op.opening_id);
                  return (
                    <button
                      key={op.opening_id}
                      onClick={() => selectOpening(op)}
                      style={
                        active
                          ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                          : { backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }
                      }
                      className="w-full p-3.5 rounded-xl text-left border transition cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs">{op.name}</span>
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-black/10">
                          {op.eco}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] opacity-80 mt-1">
                        <span>{op.category}</span>
                        {isPracticed && <span className="font-semibold">✓ Practiced</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="lg:col-span-7 flex flex-col items-center justify-between space-y-2.5">
        <div
          className="w-full max-w-[780px] flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 shadow-sm"
          style={{
            backgroundColor: 'rgba(255,255,255,0.65)',
            borderColor: 'var(--theme-mid)',
          }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen((o) => !o)}
              style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
              className="px-3.5 py-2 rounded-xl font-bold text-xs shadow flex items-center gap-2 cursor-pointer"
            >
              <span>☰</span>
              <span>Openings ({openings.length})</span>
            </button>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base">
                  {selectedOpening?.name || 'Opening Explorer'}
                </span>
                {selectedOpening?.eco && (
                  <span
                    className="text-xs font-mono font-bold px-2 py-0.5 rounded"
                    style={{
                      backgroundColor: 'var(--theme-mid)',
                      color: 'var(--theme-deep)',
                    }}
                  >
                    {selectedOpening.eco}
                  </span>
                )}
              </div>
              <span className="text-xs opacity-75 block">
                {selectedOpening?.category}
              </span>
            </div>
          </div>

          <button
            onClick={() =>
              navigate(`/play-bot?fen=${encodeURIComponent(boardFen)}`)
            }
            style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
            className="px-3.5 py-2 rounded-xl border font-bold text-xs shadow-xs cursor-pointer"
          >
            Spar Position vs Bot →
          </button>
        </div>

        <div className="w-full max-w-[780px] aspect-square">
          <Chessboard2D
            fen={boardFen}
            interactive={practiceMode}
            framed={true}
            playerColor={null}
            lastMove={lastMove}
            onMove={handleBoardMove}
          />
        </div>

        <div
          className="w-full max-w-[780px] flex items-center justify-between rounded-2xl border px-4 py-2.5 shadow-sm"
          style={{
            backgroundColor: 'rgba(255,255,255,0.65)',
            borderColor: 'var(--theme-mid)',
          }}
        >
          <div className="flex gap-2">
            <button
              onClick={() => {
                setPracticeMode(false);
                setStepIdx(-1);
              }}
              style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            >
              ⏮
            </button>
            <button
              onClick={() => {
                setPracticeMode(false);
                setStepIdx((s) => Math.max(-1, s - 1));
              }}
              style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            >
              ◀
            </button>
            <button
              onClick={() => {
                setPracticeMode(false);
                setStepIdx((s) => Math.min(moves.length - 1, s + 1));
              }}
              style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            >
              ▶
            </button>
            <button
              onClick={() => {
                setPracticeMode(false);
                setStepIdx(moves.length - 1);
              }}
              style={{ backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }}
              className="px-3.5 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            >
              ⏭
            </button>
          </div>

          <button
            onClick={startPracticeDrill}
            style={{ backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }}
            className="px-5 py-2 rounded-xl font-bold text-xs shadow cursor-pointer"
          >
            {practiceMode ? 'Restart Drill' : 'Practice Line on Board'}
          </button>
        </div>
      </div>

      <div
        className="lg:col-span-5 bg-white border rounded-2xl p-6 shadow-md flex flex-col justify-between space-y-4"
        style={{ borderColor: 'var(--theme-mid)' }}
      >
        <div className="space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-grotesk font-bold text-xl">
                  {selectedOpening?.name || 'Opening Theory'}
                </h2>
                {selectedOpening?.eco && (
                  <span
                    className="text-xs font-mono font-bold px-2 py-0.5 rounded"
                    style={{ backgroundColor: 'var(--theme-light)', border: '1px solid var(--theme-mid)' }}
                  >
                    {selectedOpening.eco}
                  </span>
                )}
              </div>
              <p className="text-xs opacity-80 mt-1 leading-relaxed">
                {selectedOpening?.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
              className="px-3 py-1.5 rounded-xl border text-xs font-bold shrink-0 cursor-pointer"
            >
              Change ▾
            </button>
          </div>

          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-70 block mb-2">
              Multiple Lines & Variations ({variationsList.length})
            </span>
            <div className="grid grid-cols-1 gap-2">
              {variationsList.map((v, idx) => {
                const active = idx === activeVariationIdx;
                return (
                  <button
                    key={v.id || idx}
                    type="button"
                    onClick={() => selectSubVariation(idx)}
                    style={
                      active
                        ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                        : { backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }
                    }
                    className="w-full p-3 rounded-xl border text-left transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs">{v.title}</span>
                      <span className="text-[10px] font-mono opacity-80">
                        {Math.ceil((v.nodes?.length || 12) / 2)} moves
                      </span>
                    </div>
                    <p className="text-[11px] opacity-80 mt-0.5">{v.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="p-4 rounded-xl border space-y-2.5 text-xs"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          >
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-75 block">
              Strategic Master Plans
            </span>
            <div>
              <span className="font-bold">White&apos;s Plan: </span>
              <span className="opacity-85">{plans.white_plan}</span>
            </div>
            <div>
              <span className="font-bold">Black&apos;s Plan: </span>
              <span className="opacity-85">{plans.black_plan}</span>
            </div>
            <div className="flex flex-wrap gap-4 pt-1 text-[11px] font-mono opacity-80">
              <span>Key Squares: {plans.key_squares}</span>
              <span>Breaks: {plans.pawn_breaks}</span>
            </div>
          </div>
        </div>

        {practiceMsg && (
          <div
            className="p-3 rounded-xl border text-xs font-bold"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          >
            {practiceMsg}
          </div>
        )}

        <div className="flex-1 flex flex-col min-h-[220px]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider opacity-75">
              Move-by-Move Line Explanation
            </span>
            <span className="text-xs font-mono opacity-70">
              Ply {Math.max(0, stepIdx + 1)} / {moves.length}
            </span>
          </div>

          <div
            className="flex-1 min-h-[210px] max-h-[290px] overflow-y-auto rounded-xl border p-3 space-y-1.5 text-xs"
            style={{ backgroundColor: 'var(--theme-light)', borderColor: 'var(--theme-mid)' }}
          >
            {moves.map((m, idx) => {
              const active = stepIdx === idx;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setPracticeMode(false);
                    setStepIdx(idx);
                  }}
                  style={
                    active
                      ? { backgroundColor: 'var(--theme-deep)', color: 'var(--theme-light)' }
                      : { backgroundColor: '#ffffff', borderColor: 'var(--theme-mid)' }
                  }
                  className="w-full p-2.5 rounded-xl border text-left flex items-start gap-3 transition cursor-pointer"
                >
                  <span className="font-mono font-bold shrink-0 w-14">
                    {Math.floor(idx / 2) + 1}
                    {idx % 2 === 0 ? '.' : '...'} {m.san}
                  </span>
                  <span className="text-[11px] leading-snug opacity-90">
                    {m.comment}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
