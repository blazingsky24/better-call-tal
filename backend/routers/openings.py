from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from backend.database import db_manager
from backend.services.srs_service import compute_sm2_update

router = APIRouter(prefix="/api/v1/openings", tags=["Opening Repertoire & SRS"])


class SRSGradeRequest(BaseModel):
    quality_q: int = Field(..., ge=0, le=5)
    mistakes_made: int = Field(default=0, ge=0)


@router.get("")
def list_openings_repertoire():
    openings = db_manager.list_openings()
    return {
        "openings": openings,
        "sm2_formula": "EF_new = max(1.3, EF_old + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))",
    }


@router.get("/{opening_id}")
def get_opening_detail(opening_id: str):
    op = db_manager.get_opening(opening_id)
    if not op:
        raise HTTPException(status_code=404, detail=f"Opening '{opening_id}' not found")
    return op


@router.post("/{opening_id}/grade")
def grade_opening_recall(opening_id: str, req: SRSGradeRequest):
    op = db_manager.get_opening(opening_id)
    if not op:
        raise HTTPException(status_code=404, detail=f"Opening '{opening_id}' not found")

    current_srs = op.get("srs", {"ef": 2.5, "repetitions": 0, "interval_days": 1.0})
    sm2_result = compute_sm2_update(
        ef_old=current_srs.get("ef", 2.5),
        repetitions=current_srs.get("repetitions", 0),
        interval_days=current_srs.get("interval_days", 1.0),
        quality_q=req.quality_q,
    )

    updated = db_manager.update_opening_srs(opening_id, sm2_result)
    return {
        "opening_id": opening_id,
        "name": op["name"],
        "target_fen": op["target_fen"],
        "player_color": op["player_color"],
        "recommended_persona": op["recommended_persona"],
        "sm2": sm2_result,
        "opening": updated,
    }
