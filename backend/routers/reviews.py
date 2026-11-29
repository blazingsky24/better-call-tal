from typing import Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
import chess

from backend.database import db_manager
from backend.services.coach_service import coach_service
from backend.services.stockfish_service import stockfish_service

router = APIRouter(prefix="/api/v1/reviews", tags=["Game Review"])


class AnalyzePGNRequest(BaseModel):
    pgn: str = Field(...)
    white_player: str = Field(default="White")
    black_player: str = Field(default="Black")
    persona: str = Field(default="tal")
    result: str = Field(default="*")
    opening_name: Optional[str] = None
    user_id: str = Field(default="guest")


class CoachExplainRequest(BaseModel):
    fen_before: str
    move_played_uci: str
    classification: str = "Blunder"
    delta_w: float = 0.22


@router.get("")
def list_saved_games(limit: int = 30, user_id: Optional[str] = None):
    return {
        "games": db_manager.list_games(limit=limit, user_id=user_id),
        "db_status": db_manager.get_db_status(),
    }


@router.get("/{game_id}")
def get_game_review(game_id: str):
    doc = db_manager.get_review(game_id)
    if not doc:
        raise HTTPException(status_code=404, detail=f"Review for game_id '{game_id}' not found")
    return doc


@router.post("/analyze")
def analyze_and_save_game(req: AnalyzePGNRequest):
    try:
        saved = db_manager.save_game_and_review(
            pgn_text=req.pgn,
            white_player=req.white_player,
            black_player=req.black_player,
            persona=req.persona,
            result=req.result,
            opening_name=req.opening_name,
            user_id=req.user_id,
        )
        return saved
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to analyze PGN: {e}")


@router.post("/coach-explain")
def explain_move_on_demand(req: CoachExplainRequest):
    try:
        board = chess.Board(req.fen_before)
        _, best_move, pv_san = stockfish_service.analyze_position(board, depth=12)
        best_uci = best_move.uci() if best_move else req.move_played_uci
        return coach_service.generate_coach_explanation(
            fen_before=req.fen_before,
            move_played_uci=req.move_played_uci,
            best_move_uci=best_uci,
            pv_san=pv_san,
            classification=req.classification,
            delta_w=req.delta_w,
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
