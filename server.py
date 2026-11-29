from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from backend.routers import engine, reviews, openings, users
from backend.services.engine_service import engine_service

app = FastAPI(
    title="Desperado — Chess Platform Engine Server",
    description="Stockfish 17 Game Review & Bot Engine + FiLM ResNet Grandmaster Imitation",
    version="2.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(engine.router)
app.include_router(reviews.router)
app.include_router(openings.router)
app.include_router(users.router)


class GameState(BaseModel):
    fen: str
    persona: str = "tal"


@app.post("/get_move")
def get_best_move(state: GameState):
    try:
        return engine_service.get_best_move_with_telemetry(
            fen=state.fen,
            persona=state.persona,
            time_budget=2.0,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/")
def root_status():
    return {
        "service": "Desperado Chess Engine API",
        "stockfish": "Stockfish 17 (UCI)",
        "grandmaster_model": "ChessFiLMNet (chess_film_final)",
        "status": "online",
    }
