from pathlib import Path
import subprocess
import threading
from typing import Dict, Any, List, Optional, Tuple
import chess

STOCKFISH_PATH = Path(__file__).resolve().parents[2] / "engine" / "stockfish.exe"


class StockfishService:
    def __init__(self):
        self._lock = threading.Lock()
        self._proc: Optional[subprocess.Popen] = None
        self._current_multipv: int = 1

    def _ensure_process(self) -> Optional[subprocess.Popen]:
        if self._proc is not None and self._proc.poll() is None:
            return self._proc
        if not STOCKFISH_PATH.exists():
            return None
        try:
            startupinfo = None
            if hasattr(subprocess, "STARTUPINFO"):
                startupinfo = subprocess.STARTUPINFO()
                startupinfo.dwFlags |= subprocess.STARTF_USESHOWWINDOW
            self._proc = subprocess.Popen(
                [str(STOCKFISH_PATH)],
                stdin=subprocess.PIPE,
                stdout=subprocess.PIPE,
                stderr=subprocess.DEVNULL,
                universal_newlines=True,
                bufsize=1,
                startupinfo=startupinfo,
            )
            self._send("uci")
            self._wait_for("uciok")
            self._send("setoption name Threads value 2")
            self._send("setoption name Hash value 64")
            self._send("isready")
            self._wait_for("readyok")
            self._current_multipv = 1
            return self._proc
        except Exception as e:
            print(f"Stockfish process warning: {e}")
            self._proc = None
            return None

    def new_game(self):
        with self._lock:
            proc = self._ensure_process()
            if proc is not None:
                try:
                    self._send("ucinewgame")
                    self._send("isready")
                    self._wait_for("readyok")
                except Exception:
                    pass

    def _send(self, cmd: str):
        if self._proc and self._proc.stdin:
            self._proc.stdin.write(cmd + "\n")
            self._proc.stdin.flush()

    def _wait_for(self, token: str) -> List[str]:
        lines: List[str] = []
        if not self._proc or not self._proc.stdout:
            return lines
        while True:
            line = self._proc.stdout.readline()
            if not line:
                break
            s = line.strip()
            lines.append(s)
            if s.startswith(token):
                break
        return lines

    def analyze_position(
        self,
        board: chess.Board,
        depth: int = 10,
        time_limit: float = 0.05,
    ) -> Tuple[float, Optional[chess.Move], List[str]]:
        if board.is_game_over():
            if board.is_checkmate():
                return (-10000.0 if board.turn == chess.WHITE else 10000.0), None, []
            return 0.0, None, []

        fen = board.fen()
        with self._lock:
            proc = self._ensure_process()
            if proc is not None:
                try:
                    if self._current_multipv != 1:
                        self._send("setoption name MultiPV value 1")
                        self._send("isready")
                        self._wait_for("readyok")
                        self._current_multipv = 1
                    self._send(f"position fen {fen}")
                    self._send(f"go depth {max(1, int(depth))}")
                    lines = self._wait_for("bestmove")

                    cp_side = 0.0
                    has_pv_score = False
                    pv_uci: List[str] = []
                    best_uci: Optional[str] = None

                    for line in lines:
                        if line.startswith("info ") and " score " in line:
                            parts = line.split()
                            is_bound = "upperbound" in parts or "lowerbound" in parts
                            has_pv = "pv" in parts
                            if is_bound and has_pv_score:
                                continue
                            if "score" in parts:
                                s_idx = parts.index("score")
                                if s_idx + 2 < len(parts):
                                    stype = parts[s_idx + 1]
                                    sval = parts[s_idx + 2]
                                    try:
                                        if stype == "cp":
                                            cp_side = float(sval)
                                            if has_pv and not is_bound:
                                                has_pv_score = True
                                        elif stype == "mate":
                                            m = int(sval)
                                            if m > 0:
                                                cp_side = 10000.0 - abs(m) * 50.0
                                            elif m < 0:
                                                cp_side = -10000.0 + abs(m) * 50.0
                                            else:
                                                cp_side = -10000.0
                                            if has_pv and not is_bound:
                                                has_pv_score = True
                                    except ValueError:
                                        pass
                            if has_pv:
                                pv_idx = parts.index("pv")
                                pv_uci = parts[pv_idx + 1 : pv_idx + 6]
                        elif line.startswith("bestmove "):
                            parts = line.split()
                            if len(parts) >= 2 and parts[1] != "(none)":
                                best_uci = parts[1]

                    cp_white = cp_side if board.turn == chess.WHITE else -cp_side

                    best_move: Optional[chess.Move] = None
                    if best_uci:
                        try:
                            cand = chess.Move.from_uci(best_uci)
                            if cand in board.legal_moves:
                                best_move = cand
                        except ValueError:
                            pass

                    if best_move is None and pv_uci:
                        try:
                            cand = chess.Move.from_uci(pv_uci[0])
                            if cand in board.legal_moves:
                                best_move = cand
                        except ValueError:
                            pass

                    if best_move is None:
                        best_move = next(iter(board.legal_moves), None)

                    pv_san: List[str] = []
                    sim = chess.Board(fen)
                    for u in (pv_uci if pv_uci else ([best_move.uci()] if best_move else []))[:4]:
                        try:
                            mv = chess.Move.from_uci(u)
                            if mv in sim.legal_moves:
                                pv_san.append(sim.san(mv))
                                sim.push(mv)
                            else:
                                break
                        except ValueError:
                            break

                    return cp_white, best_move, pv_san
                except Exception as e:
                    print(f"Stockfish pipe reset: {e}")
                    try:
                        proc.kill()
                    except Exception:
                        pass
                    self._proc = None

        from backend.services.engine_service import engine_service
        return engine_service.fast_analyze_position(board, persona_id=0)

    def analyze_multipv(
        self,
        board: chess.Board,
        depth: int = 11,
        multipv: int = 4,
    ) -> List[Dict[str, Any]]:
        if board.is_game_over():
            return []

        fen = board.fen()
        with self._lock:
            proc = self._ensure_process()
            if proc is not None:
                try:
                    target_mpv = max(1, min(6, int(multipv)))
                    self._send(f"setoption name MultiPV value {target_mpv}")
                    self._send("isready")
                    self._wait_for("readyok")
                    self._send(f"position fen {fen}")
                    self._send(f"go depth {max(1, int(depth))}")
                    lines = self._wait_for("bestmove")
                    self._send("setoption name MultiPV value 1")
                    self._current_multipv = 1

                    pv_map: Dict[int, Dict[str, Any]] = {}
                    for line in lines:
                        if line.startswith("info ") and " score " in line and " pv " in line:
                            parts = line.split()
                            mpv = 1
                            if "multipv" in parts:
                                m_idx = parts.index("multipv")
                                if m_idx + 1 < len(parts):
                                    try:
                                        mpv = int(parts[m_idx + 1])
                                    except ValueError:
                                        mpv = 1
                            cp_side = 0.0
                            if "score" in parts:
                                s_idx = parts.index("score")
                                if s_idx + 2 < len(parts):
                                    stype = parts[s_idx + 1]
                                    sval = parts[s_idx + 2]
                                    try:
                                        if stype == "cp":
                                            cp_side = float(sval)
                                        elif stype == "mate":
                                            m = int(sval)
                                            cp_side = (10000.0 - abs(m) * 50.0) if m > 0 else (-10000.0 + abs(m) * 50.0)
                                    except ValueError:
                                        pass
                            pv_idx = parts.index("pv")
                            pv_uci = parts[pv_idx + 1 : pv_idx + 5]
                            if pv_uci:
                                try:
                                    mv = chess.Move.from_uci(pv_uci[0])
                                    if mv in board.legal_moves:
                                        pv_map[mpv] = {
                                            "move": mv,
                                            "uci": mv.uci(),
                                            "san": board.san(mv),
                                            "cp_side": cp_side,
                                            "cp_white": cp_side if board.turn == chess.WHITE else -cp_side,
                                            "pv_uci": pv_uci,
                                        }
                                except ValueError:
                                    pass

                    results = [pv_map[k] for k in sorted(pv_map.keys())]
                    if results:
                        return results
                except Exception as e:
                    print(f"Stockfish multipv reset: {e}")
                    try:
                        proc.kill()
                    except Exception:
                        pass
                    self._proc = None

        cp_w, best_mv, _ = self.analyze_position(board, depth=depth)
        if best_mv:
            return [{
                "move": best_mv,
                "uci": best_mv.uci(),
                "san": board.san(best_mv),
                "cp_side": cp_w if board.turn == chess.WHITE else -cp_w,
                "cp_white": cp_w,
                "pv_uci": [best_mv.uci()],
            }]
        return []

    def get_bot_move(self, fen: str, skill_elo: int = 1500) -> Dict[str, Any]:
        board = chess.Board(fen)
        if board.is_game_over():
            raise ValueError("Game is already over")

        if skill_elo <= 900:
            depth = 3
        elif skill_elo <= 1300:
            depth = 6
        elif skill_elo <= 1700:
            depth = 9
        elif skill_elo <= 2200:
            depth = 12
        else:
            depth = 15

        cp_white, best_move, pv_san = self.analyze_position(board, depth=depth)
        if best_move is None:
            best_move = next(iter(board.legal_moves))

        san = board.san(best_move)
        return {
            "best_move_uci": best_move.uci(),
            "best_move_san": san,
            "from_square": chess.square_name(best_move.from_square),
            "to_square": chess.square_name(best_move.to_square),
            "eval_cp_white": round(cp_white, 1),
            "pv_san": pv_san,
            "skill_elo": skill_elo,
        }


stockfish_service = StockfishService()
