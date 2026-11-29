import Game from '../models/Game.js';
import Review from '../models/Review.js';
import { isMongoConnected, loadLocalStore, MONGO_URI } from '../config/db.js';

const FASTAPI_URL = process.env.FASTAPI_URL || 'http://127.0.0.1:8000';

export async function listGames(req, res) {
  try {
    const limit = Number(req.query.limit) || 30;
    const userId = req.query.user_id;

    if (isMongoConnected) {
      const filter = userId ? { user_id: userId } : {};
      const games = await Game.find(filter, { _id: 0, __v: 0 })
        .sort({ created_at: -1 })
        .limit(limit)
        .lean();
      return res.json({
        games,
        db_status: {
          engine: 'MongoDB (desperado_chess)',
          mongo_connected: true,
          mongo_uri: MONGO_URI,
        },
      });
    }

    const store = loadLocalStore();
    let games = store.games || [];
    if (userId) {
      games = games.filter((g) => g.user_id === userId);
    }
    return res.json({
      games: games.slice(0, limit),
      db_status: {
        engine: 'Local Store',
        mongo_connected: false,
        mongo_uri: MONGO_URI,
      },
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function getReviewById(req, res) {
  try {
    const { gameId } = req.params;
    const store = loadLocalStore();
    const localDoc = store.reviews?.[gameId];
    if (localDoc && localDoc.phase_stats && localDoc.review_version === 2) {
      return res.json(localDoc);
    }
    try {
      const fastRes = await fetch(`${FASTAPI_URL}/api/v1/reviews/${encodeURIComponent(gameId)}`);
      if (fastRes.ok) {
        const refreshed = await fastRes.json();
        if (isMongoConnected && refreshed?.game_id) {
          await Review.findOneAndUpdate(
            { game_id: refreshed.game_id },
            { $set: refreshed },
            { upsert: true }
          );
        }
        return res.json(refreshed);
      }
    } catch {}
    if (isMongoConnected) {
      const doc = await Review.findOne({ game_id: gameId }, { _id: 0, __v: 0 }).lean();
      if (doc) return res.json(doc);
    }
    if (!localDoc) {
      return res.status(404).json({ error: `Review '${gameId}' not found` });
    }
    return res.json(localDoc);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function analyzePgnGame(req, res) {
  try {
    const { pgn, white_player, black_player, persona, result, opening_name, user_id } = req.body;
    if (!pgn || typeof pgn !== 'string' || !pgn.trim()) {
      return res.status(400).json({ error: 'PGN string is required' });
    }

    const response = await fetch(`${FASTAPI_URL}/api/v1/reviews/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pgn,
        white_player: white_player || 'White',
        black_player: black_player || 'Black',
        persona: persona || 'tal',
        result: result || '*',
        opening_name,
        user_id: user_id || 'guest',
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: errText });
    }

    const savedData = await response.json();

    if (isMongoConnected && savedData.game && savedData.review) {
      await Game.findOneAndUpdate(
        { game_id: savedData.game.game_id },
        { $set: savedData.game },
        { upsert: true }
      );
      await Review.findOneAndUpdate(
        { game_id: savedData.review.game_id },
        { $set: savedData.review },
        { upsert: true }
      );
    }

    return res.json(savedData);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function explainMoveWithCoach(req, res) {
  try {
    const response = await fetch(`${FASTAPI_URL}/api/v1/reviews/coach-explain`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (err) {
    return res.status(502).json({ error: err.message });
  }
}
