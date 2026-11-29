import Opening from '../models/Opening.js';
import { isMongoConnected, loadLocalStore, saveLocalStore } from '../config/db.js';

export function computeSm2Update(efOld, repetitions, intervalDays, qualityQ) {
  const q = Math.max(0, Math.min(5, Number(qualityQ)));
  const rawEf = Number(efOld) + (0.1 - (5.0 - q) * (0.08 + (5.0 - q) * 0.02));
  const efNew = Number(Math.max(1.3, rawEf).toFixed(4));

  let newReps = 0;
  let newInterval = 1.0;
  let status = 'Needs Review';

  if (q >= 3) {
    newReps = Number(repetitions || 0) + 1;
    if (newReps === 1) newInterval = 1.0;
    else if (newReps === 2) newInterval = 6.0;
    else newInterval = Number((Math.max(1.0, Number(intervalDays || 1)) * efNew).toFixed(1));
    status = q >= 4 && newReps >= 2 ? 'Mastered' : 'Learning';
  }

  const now = new Date();
  const nextReview = new Date(now.getTime() + newInterval * 24 * 60 * 60 * 1000).toISOString();

  return {
    ef_old: Number(Number(efOld).toFixed(4)),
    ef_new: efNew,
    ef_delta: Number((efNew - Number(efOld)).toFixed(4)),
    quality_q: q,
    repetitions: newReps,
    interval_days: newInterval,
    next_review_at: nextReview,
    last_reviewed_at: now.toISOString(),
    status,
    ready_for_ai_sparring: q >= 4,
  };
}

export async function listOpenings(req, res) {
  try {
    const store = loadLocalStore();
    if (store.openings_tree?.length > 0 && store.openings_tree[0]?.variations) {
      return res.json({
        openings: store.openings_tree,
        sm2_formula: 'EF_new = max(1.3, EF_old + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))',
      });
    }
    if (isMongoConnected) {
      const openings = await Opening.find({}, { _id: 0, __v: 0 }).lean();
      if (openings.length > 0) {
        return res.json({
          openings,
          sm2_formula: 'EF_new = max(1.3, EF_old + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))',
        });
      }
    }
    return res.json({
      openings: store.openings_tree || [],
      sm2_formula: 'EF_new = max(1.3, EF_old + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))',
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function gradeOpeningRecall(req, res) {
  try {
    const { openingId } = req.params;
    const { quality_q } = req.body;

    const store = loadLocalStore();
    const targetOp = (store.openings_tree || []).find((o) => o.opening_id === openingId);
    if (!targetOp) {
      return res.status(404).json({ error: `Opening '${openingId}' not found` });
    }

    const curSrs = targetOp.srs || { ef: 2.5, repetitions: 0, interval_days: 1.0 };
    const sm2 = computeSm2Update(curSrs.ef, curSrs.repetitions, curSrs.interval_days, quality_q);

    targetOp.srs = {
      ef: sm2.ef_new,
      repetitions: sm2.repetitions,
      interval_days: sm2.interval_days,
      last_q: sm2.quality_q,
      next_review_at: sm2.next_review_at,
      last_reviewed_at: sm2.last_reviewed_at,
      status: sm2.status,
    };

    saveLocalStore(store);

    if (isMongoConnected) {
      await Opening.findOneAndUpdate(
        { opening_id: openingId },
        { $set: { srs: targetOp.srs } },
        { upsert: true }
      );
    }

    return res.json({
      opening_id: openingId,
      name: targetOp.name,
      target_fen: targetOp.target_fen,
      player_color: targetOp.player_color,
      recommended_persona: targetOp.recommended_persona,
      sm2,
      opening: targetOp,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
