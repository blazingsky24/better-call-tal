import io
import math
import re
from typing import Dict, Any, List, Optional, Tuple
import chess
import chess.pgn

from backend.services.stockfish_service import stockfish_service
from backend.services.coach_service import coach_service

SIGMOID_K = 0.00368208

OPENING_BOOK_MOVES = {
    "e2e4", "d2d4", "c2c4", "g1f3", "g2g3", "b1c3", "b2b3", "f2f4",
    "e7e5", "c7c5", "e7e6", "c7c6", "d7d5", "g8f6", "d7d6", "g7g6", "b8c6",
    "f1c4", "f1b5", "d2d3", "c2c3", "b1d2", "f1e2", "c1g5", "c1f4", "e1g1", "c1e3", "h2h3", "a2a3", "f1e1",
    "a7a6", "b7b6", "f8c5", "f8e7", "f8b4", "f8g7", "c8g4", "b8d7", "e8g8", "c8e6", "c8f5", "h7h6", "a7a5",
    "c5d4", "f3d4", "e4d5", "e5d4", "c6d4", "f6d5", "d5c4", "b7b5", "c4b3", "b5a4", "d1e2", "d1d2",
}


def cp_to_win_probability(cp: float) -> float:
    if cp >= 9000.0:
        return 1.0
    if cp <= -9000.0:
        return 0.0
    clamped_cp = max(-4000.0, min(4000.0, float(cp)))
    return 1.0 / (1.0 + math.exp(-SIGMOID_K * clamped_cp))


def compute_effective_drop(delta_w: float, cp_loss: float) -> float:
    win_drop_pct = max(0.0, delta_w * 100.0)
    cp_drop_equiv = min(38.0, max(0.0, cp_loss) * 0.085)
    blended_drop = 0.68 * win_drop_pct + 0.32 * cp_drop_equiv
    return min(42.0, max(win_drop_pct * 0.85, blended_drop))


def move_accuracy_from_drop(eff_drop: float) -> float:
    if eff_drop <= 0.25:
        return 100.0
    raw = 103.1668 * math.exp(-0.04354 * eff_drop) - 3.1669
    return round(max(12.0, min(100.0, raw)), 2)


def classify_move(
    eff_drop: float,
    cp_loss: float,
    is_best_move: bool,
    ply_number: int,
    move_uci: str,
    prev_opp_cp_loss: float = 0.0,
    w_before_mover: float = 0.5,
    is_forcing_tactical: bool = False,
    piece_count: int = 32,
) -> str:
    if ply_number <= 12 and move_uci in OPENING_BOOK_MOVES and eff_drop <= 5.0 and cp_loss <= 38:
        return "Book"

    is_middlegame = 12 < ply_number <= 66 and piece_count > 10

    if is_best_move or (eff_drop <= 0.7 and cp_loss <= 7):
        if ply_number > 10 and prev_opp_cp_loss >= 105 and 0.22 <= w_before_mover <= 0.90:
            return "Great"
        if is_middlegame:
            is_critical_turn = (
                prev_opp_cp_loss >= 38
                or is_forcing_tactical
                or (0.36 <= w_before_mover <= 0.64 and (ply_number % 3 == 0))
            )
            if not is_critical_turn:
                return "Excellent"
        return "Best"

    if eff_drop <= 4.6 and cp_loss <= 44:
        return "Excellent"
    if eff_drop <= 8.0 and cp_loss <= 76:
        return "Good"
    if eff_drop <= 13.5 and cp_loss <= 130:
        if prev_opp_cp_loss >= 140:
            return "Miss"
        return "Inaccuracy"
    if eff_drop <= 22.5 and cp_loss <= 230:
        if prev_opp_cp_loss >= 150:
            return "Miss"
        return "Mistake"
    return "Blunder"


def compute_game_accuracy(move_accuracies: List[float], weights: List[float]) -> float:
    if not move_accuracies:
        return 0.0
    w_sum = 0.0
    inv_sum = 0.0
    arith_sum = 0.0
    for acc, w in zip(move_accuracies, weights):
        safe_acc = max(32.0, float(acc))
        weight = max(0.5, float(w))
        w_sum += weight
        inv_sum += weight / safe_acc
        arith_sum += weight * float(acc)
    if inv_sum <= 0 or w_sum <= 0:
        return 0.0
    harmonic = w_sum / inv_sum
    arithmetic = arith_sum / w_sum
    blended = 0.72 * arithmetic + 0.28 * harmonic
    return round(max(15.0, min(100.0, blended)), 1)


def estimate_game_rating(accuracy: float, base_elo: int = 1200) -> int:
    if accuracy <= 0:
        return base_elo
    delta = (accuracy - 68.0) * 18.5
    est = int(round((base_elo + 250 + delta) / 50.0) * 50)
    return max(600, min(2850, est))


def grade_from_phase_accuracy(acc: Optional[float]) -> Dict[str, Any]:
    if acc is None:
        return {"accuracy": None, "badge": "—", "label": "Not Reached"}
    val = round(float(acc), 1)
    if val >= 88.0:
        return {"accuracy": val, "badge": "Best", "label": "Excellent"}
    if val >= 78.0:
        return {"accuracy": val, "badge": "Excellent", "label": "Strong"}
    if val >= 66.0:
        return {"accuracy": val, "badge": "Good", "label": "Solid"}
    if val >= 52.0:
        return {"accuracy": val, "badge": "Inaccuracy", "label": "Inaccurate"}
    return {"accuracy": val, "badge": "Mistake", "label": "Needs Work"}


class ReviewService:
    def analyze_pgn_game(
        self,
        pgn_text: str,
        white_player: str = "White",
        black_player: str = "Black",
        persona: str = "tal",
        max_plies: int = 600,
    ) -> Dict[str, Any]:
        cleaned_pgn = (pgn_text or "").strip()
        game = chess.pgn.read_game(io.StringIO(cleaned_pgn)) if cleaned_pgn else None
        board = game.board() if game is not None else chess.Board()

        moves_list: List[chess.Move] = []
        if game is not None:
            temp_b = game.board()
            for mv in game.mainline_moves():
                if mv in temp_b.legal_moves:
                    moves_list.append(mv)
                    temp_b.push(mv)
                else:
                    break
            pgn_white = game.headers.get("White", "").strip()
            pgn_black = game.headers.get("Black", "").strip()
            if pgn_white and pgn_white != "?":
                white_player = pgn_white
            if pgn_black and pgn_black != "?":
                black_player = pgn_black
            opening_header = game.headers.get("Opening") or game.headers.get("ECO")
            result_header = game.headers.get("Result", "*")
        else:
            opening_header = None
            result_header = "*"

        if not moves_list and cleaned_pgn:
            board = chess.Board()
        if cleaned_pgn:
            fallback_board = game.board() if game is not None else chess.Board()
            no_headers = re.sub(r"^\s*\[[^\]]*\]\s*$", "", cleaned_pgn, flags=re.MULTILINE)
            no_comments = re.sub(r"\{[^}]*\}|\([^)]*\)|\$[0-9]+", " ", no_headers)
            spaced_nums = re.sub(r"(\d+)\.+", " ", no_comments)
            tokens = spaced_nums.replace("\n", " ").replace("\r", " ").split()
            temp_board = fallback_board.copy()
            fallback_moves: List[chess.Move] = []
            for tok in tokens:
                tok = tok.strip()
                if not tok or tok in ("1-0", "0-1", "1/2-1/2", "*"):
                    continue
                cleaned_tok = tok.rstrip("+#?!")
                for candidate in (tok, cleaned_tok):
                    if not candidate:
                        continue
                    try:
                        mv = temp_board.parse_san(candidate)
                        fallback_moves.append(mv)
                        temp_board.push(mv)
                        break
                    except ValueError:
                        continue
            if len(fallback_moves) > len(moves_list):
                board = fallback_board
                moves_list = fallback_moves

        starting_fen = board.fen()
        if max_plies and max_plies > 0:
            moves_list = moves_list[:max_plies]
        total_plies = len(moves_list)

        if total_plies <= 55:
            review_depth = 10
        elif total_plies <= 130:
            review_depth = 8
        else:
            review_depth = 7

        stockfish_service.new_game()

        ply_records: List[Dict[str, Any]] = []
        white_accs: List[float] = []
        white_weights: List[float] = []
        black_accs: List[float] = []
        black_weights: List[float] = []

        categories = ["Brilliant", "Great", "Book", "Best", "Excellent", "Good", "Inaccuracy", "Mistake", "Miss", "Blunder"]
        counts = {
            "white": {k: 0 for k in categories},
            "black": {k: 0 for k in categories},
        }
        phase_buckets = {
            "white": {"opening": [], "middlegame": [], "endgame": [], "tactics": []},
            "black": {"opening": [], "middlegame": [], "endgame": [], "tactics": []},
        }
        coach_highlights: List[Dict[str, Any]] = []

        cp_before_white, best_move_before, pv_before = stockfish_service.analyze_position(board, depth=review_depth)
        w_before_white = cp_to_win_probability(cp_before_white)
        prev_cp_loss = 0.0

        for idx, move in enumerate(moves_list):
            if move not in board.legal_moves:
                break
            ply_num = idx + 1
            move_num = (idx // 2) + 1
            mover_is_white = board.turn == chess.WHITE
            side_key = "white" if mover_is_white else "black"

            fen_before = board.fen()
            is_capture_or_check = board.is_capture(move) or board.gives_check(move)
            san_played = board.san(move)
            uci_played = move.uci()
            best_uci = best_move_before.uci() if best_move_before else uci_played
            best_san = board.san(best_move_before) if (best_move_before and best_move_before in board.legal_moves) else san_played

            board.push(move)
            fen_after = board.fen()

            cp_after_white, next_best_move, next_pv = stockfish_service.analyze_position(board, depth=review_depth)
            w_after_white = cp_to_win_probability(cp_after_white)

            if mover_is_white:
                w_before_mover = w_before_white
                w_after_mover = w_after_white
                cp_loss = max(0.0, cp_before_white - cp_after_white)
            else:
                w_before_mover = 1.0 - w_before_white
                w_after_mover = 1.0 - w_after_white
                cp_loss = max(0.0, cp_after_white - cp_before_white)

            is_best = uci_played == best_uci
            if is_best:
                delta_w = 0.0
                cp_loss = 0.0
            else:
                delta_w = max(0.0, w_before_mover - w_after_mover)

            eff_drop = compute_effective_drop(delta_w, cp_loss)
            piece_count = len(board.piece_map())
            classification = classify_move(
                eff_drop=eff_drop,
                cp_loss=cp_loss,
                is_best_move=is_best,
                ply_number=ply_num,
                move_uci=uci_played,
                prev_opp_cp_loss=prev_cp_loss,
                w_before_mover=w_before_mover,
                is_forcing_tactical=is_capture_or_check,
                piece_count=piece_count,
            )

            if classification == "Book":
                delta_w = 0.0
                move_acc = 100.0
            elif classification in ("Best", "Brilliant"):
                move_acc = 100.0
            elif classification == "Great":
                move_acc = max(96.0, move_accuracy_from_drop(eff_drop))
            elif classification == "Excellent":
                move_acc = 98.5 if is_best else max(88.0, move_accuracy_from_drop(eff_drop))
            else:
                move_acc = move_accuracy_from_drop(eff_drop)

            counts[side_key][classification] = counts[side_key].get(classification, 0) + 1

            volatility_weight = 0.6 + abs(w_before_white - w_after_white) * 2.5 + (0.6 if classification in ("Mistake", "Blunder", "Miss") else 0.0)
            if mover_is_white:
                white_accs.append(move_acc)
                white_weights.append(volatility_weight)
            else:
                black_accs.append(move_acc)
                black_weights.append(volatility_weight)

            if ply_num <= 16:
                phase_buckets[side_key]["opening"].append(move_acc)
            elif piece_count <= 12 or ply_num > 56:
                phase_buckets[side_key]["endgame"].append(move_acc)
            else:
                phase_buckets[side_key]["middlegame"].append(move_acc)

            if is_capture_or_check or prev_cp_loss >= 90:
                phase_buckets[side_key]["tactics"].append(move_acc)

            coach_data = coach_service.generate_coach_explanation(
                fen_before=fen_before,
                move_played_uci=uci_played,
                best_move_uci=best_uci,
                pv_san=pv_before,
                classification=classification,
                delta_w=delta_w,
                opp_best_move_uci=next_best_move.uci() if next_best_move else None,
                opp_pv_san=next_pv,
            )

            if classification in ("Inaccuracy", "Mistake", "Miss", "Blunder"):
                coach_highlights.append({
                    "ply": ply_num,
                    "move_number": move_num,
                    "color": side_key,
                    "san": san_played,
                    "fen_before": fen_before,
                    "fen_after": fen_after,
                    **coach_data,
                })

            ply_records.append({
                "ply": ply_num,
                "move_number": move_num,
                "color": side_key,
                "san": san_played,
                "uci": uci_played,
                "from_square": chess.square_name(move.from_square),
                "to_square": chess.square_name(move.to_square),
                "fen_before": fen_before,
                "fen_after": fen_after,
                "cp_white_before": round(cp_before_white, 1),
                "cp_white_after": round(cp_after_white, 1),
                "w_white_before": round(w_before_white, 4),
                "w_white_after": round(w_after_white, 4),
                "w_before_mover": round(w_before_mover, 4),
                "w_after_mover": round(w_after_mover, 4),
                "delta_w": round(delta_w, 4),
                "accuracy": move_acc,
                "classification": classification,
                "best_move_uci": best_uci,
                "best_move_san": best_san,
                "optimal_pv": pv_before,
                "coach": coach_data,
            })

            cp_before_white = cp_after_white
            w_before_white = w_after_white
            best_move_before = next_best_move
            pv_before = next_pv
            prev_cp_loss = cp_loss

        white_overall = compute_game_accuracy(white_accs, white_weights)
        black_overall = compute_game_accuracy(black_accs, black_weights)

        def avg_or_none(arr: List[float]) -> Optional[float]:
            return sum(arr) / len(arr) if arr else None

        phase_stats = {
            "white": {
                "opening": grade_from_phase_accuracy(avg_or_none(phase_buckets["white"]["opening"])),
                "middlegame": grade_from_phase_accuracy(avg_or_none(phase_buckets["white"]["middlegame"])),
                "tactics": grade_from_phase_accuracy(avg_or_none(phase_buckets["white"]["tactics"])),
                "endgame": grade_from_phase_accuracy(avg_or_none(phase_buckets["white"]["endgame"])),
            },
            "black": {
                "opening": grade_from_phase_accuracy(avg_or_none(phase_buckets["black"]["opening"])),
                "middlegame": grade_from_phase_accuracy(avg_or_none(phase_buckets["black"]["middlegame"])),
                "tactics": grade_from_phase_accuracy(avg_or_none(phase_buckets["black"]["tactics"])),
                "endgame": grade_from_phase_accuracy(avg_or_none(phase_buckets["black"]["endgame"])),
            },
        }

        if board.is_checkmate():
            result_str = "0-1" if board.turn == chess.WHITE else "1-0"
        elif board.is_game_over():
            result_str = "1/2-1/2"
        else:
            result_str = result_header if result_header != "*" else "*"

        return {
            "review_version": 2,
            "white_player": white_player,
            "black_player": black_player,
            "persona": persona,
            "opening_name": opening_header or "Chess Match",
            "starting_fen": starting_fen,
            "result": result_str,
            "total_plies": len(ply_records),
            "white_accuracy": white_overall,
            "black_accuracy": black_overall,
            "white_game_rating": estimate_game_rating(white_overall, 1200),
            "black_game_rating": estimate_game_rating(black_overall, 1250),
            "phase_stats": phase_stats,
            "classification_counts": counts,
            "coach_highlights": coach_highlights,
            "plies": ply_records,
        }


review_service = ReviewService()
