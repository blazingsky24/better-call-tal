from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
import chess

from backend.services.engine_service import engine_service, PERSONA_METADATA
from backend.services.stockfish_service import stockfish_service
from backend.services.review_service import cp_to_win_probability

router = APIRouter(prefix="/api/v1/engine", tags=["Chess Engine"])


class MoveRequest(BaseModel):
    fen: str = Field(...)
    persona: str = Field(default="tal")
    time_budget: float = Field(default=1.8, ge=0.2, le=5.0)


class BotMoveRequest(BaseModel):
    fen: str = Field(...)
    skill_elo: int = Field(default=1500, ge=600, le=3200)


class EvaluateRequest(BaseModel):
    fen: str


@router.get("/personas")
def list_personas():
    return {
        "personas": [p for p in PERSONA_METADATA.values() if p["key"] != "generic"],
    }


@router.post("/bot-move")
def compute_stockfish_bot_move(req: BotMoveRequest):
    try:
        board = chess.Board(req.fen)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid FEN string")

    if board.is_game_over():
        raise HTTPException(status_code=400, detail="Game is already over")

    try:
        return stockfish_service.get_bot_move(req.fen, skill_elo=req.skill_elo)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/move")
def compute_grandmaster_move(req: MoveRequest):
    try:
        chess.Board(req.fen)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid FEN string")

    try:
        return engine_service.get_best_move_with_telemetry(
            fen=req.fen,
            persona=req.persona,
            time_budget=req.time_budget,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/evaluate")
def evaluate_position(req: EvaluateRequest):
    try:
        board = chess.Board(req.fen)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid FEN string")

    cp_white, best_move, pv_san = stockfish_service.analyze_position(board, depth=12)
    win_prob_white = cp_to_win_probability(cp_white)

    return {
        "fen": req.fen,
        "turn": "w" if board.turn == chess.WHITE else "b",
        "cp_white": round(cp_white, 1),
        "eval_pawns": round(cp_white / 100.0, 2),
        "win_prob_white": round(win_prob_white, 4),
        "best_move_uci": best_move.uci() if best_move else None,
        "best_move_san": board.san(best_move) if best_move else None,
        "optimal_pv": pv_san,
    }
