const FASTAPI_URL = process.env.FASTAPI_URL || 'http://127.0.0.1:8000';

export async function getPersonas(req, res) {
  try {
    const response = await fetch(`${FASTAPI_URL}/api/v1/engine/personas`);
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (err) {
    return res.status(502).json({ error: 'FastAPI Engine Server unreachable', detail: err.message });
  }
}

export async function getBotMove(req, res) {
  try {
    const response = await fetch(`${FASTAPI_URL}/api/v1/engine/bot-move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (err) {
    return res.status(502).json({ error: 'FastAPI Stockfish Bot unreachable', detail: err.message });
  }
}

export async function getBestMove(req, res) {
  try {
    const response = await fetch(`${FASTAPI_URL}/api/v1/engine/move`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (err) {
    return res.status(502).json({ error: 'FastAPI Grandmaster Engine unreachable', detail: err.message });
  }
}

export async function evaluatePosition(req, res) {
  try {
    const response = await fetch(`${FASTAPI_URL}/api/v1/engine/evaluate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req.body),
    });
    const data = await response.json();
    return res.status(response.status).json(data);
  } catch (err) {
    return res.status(502).json({ error: 'FastAPI Stockfish Evaluator unreachable', detail: err.message });
  }
}
