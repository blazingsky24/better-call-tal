from typing import Dict, Any, List, Optional
import chess

PIECE_NAMES = {
    chess.PAWN: "pawn",
    chess.KNIGHT: "knight",
    chess.BISHOP: "bishop",
    chess.ROOK: "rook",
    chess.QUEEN: "queen",
    chess.KING: "king",
}

PIECE_VAL = {
    chess.PAWN: 1,
    chess.KNIGHT: 3,
    chess.BISHOP: 3,
    chess.ROOK: 5,
    chess.QUEEN: 9,
    chess.KING: 100,
}


def _describe_what_best_move_does(
    board_before: chess.Board,
    best_move: chess.Move,
    mover_color: bool,
) -> str:
    opp_color = not mover_color
    best_san = board_before.san(best_move)
    best_to = chess.square_name(best_move.to_square)
    best_piece = board_before.piece_at(best_move.from_square)
    best_piece_name = PIECE_NAMES.get(best_piece.piece_type, "piece") if best_piece else "piece"

    if best_piece and board_before.is_attacked_by(opp_color, best_move.from_square):
        sim = board_before.copy()
        sim.push(best_move)
        if not sim.is_attacked_by(opp_color, best_move.to_square):
            from_sq = chess.square_name(best_move.from_square)
            return f"{best_san} was needed to move your attacked {best_piece_name} on {from_sq} to safety"

    if board_before.is_capture(best_move):
        victim = board_before.piece_at(best_move.to_square)
        v_name = PIECE_NAMES.get(victim.piece_type, "piece") if victim else "piece"
        return f"{best_san} was the best way to capture the {v_name} on {best_to}"

    sim = board_before.copy()
    sim.push(best_move)
    for sq, pc in board_before.piece_map().items():
        if pc.color == mover_color and sq != best_move.from_square:
            if board_before.is_attacked_by(opp_color, sq):
                defenders_before = len(board_before.attackers(mover_color, sq))
                defenders_after = len(sim.attackers(mover_color, sq))
                if defenders_after > defenders_before:
                    sq_name = chess.square_name(sq)
                    pc_name = PIECE_NAMES.get(pc.piece_type, "piece")
                    return f"{best_san} was critical to defend your attacked {pc_name} on {sq_name} and lock down {best_to}"

    if board_before.gives_check(best_move):
        return f"{best_san} was needed to seize the initiative with check"

    return f"{best_san} was the strongest way to control {best_to} and keep your structure solid"


class CoachService:
    def analyze_mistake_from_stockfish_refutation(
        self,
        board_before: chess.Board,
        move_played: chess.Move,
        best_move: Optional[chess.Move],
        opp_best_move: Optional[chess.Move],
        opp_pv_san: List[str],
        classification: str,
    ) -> Dict[str, str]:
        mover_color = board_before.turn
        played_san = board_before.san(move_played)
        best_san = (
            board_before.san(best_move)
            if (best_move and best_move in board_before.legal_moves)
            else played_san
        )
        moved_piece = board_before.piece_at(move_played.from_square)
        moved_name = PIECE_NAMES.get(moved_piece.piece_type, "piece") if moved_piece else "piece"
        dest_name = chess.square_name(move_played.to_square)

        if classification == "Book":
            return {
                "motif": "Book Move",
                "detail": "follows standard opening theory",
            }
        if classification in ("Best", "Great", "Excellent", "Good"):
            return {
                "motif": "Best Move" if classification == "Best" else "Solid Play",
                "detail": "maintains strong coordination",
            }

        board_after = board_before.copy()
        board_after.push(move_played)

        if opp_best_move is None and opp_pv_san:
            try:
                opp_best_move = board_after.parse_san(opp_pv_san[0])
            except Exception:
                opp_best_move = None

        if opp_best_move and opp_best_move in board_after.legal_moves:
            opp_san = board_after.san(opp_best_move)
            opp_to_sq = chess.square_name(opp_best_move.to_square)
            opp_piece = board_after.piece_at(opp_best_move.from_square)

            if opp_best_move.to_square == move_played.to_square:
                opp_val = PIECE_VAL.get(opp_piece.piece_type, 3) if opp_piece else 3
                our_val = PIECE_VAL.get(moved_piece.piece_type, 3) if moved_piece else 3
                defenders = board_after.attackers(mover_color, move_played.to_square)

                if opp_val == our_val and defenders and len(opp_pv_san) >= 3:
                    sim = board_after.copy()
                    follow_capture_desc = None
                    for idx, san_tok in enumerate(opp_pv_san[:4]):
                        try:
                            mv_tok = sim.parse_san(san_tok)
                            if idx >= 2 and sim.is_capture(mv_tok):
                                target_pc = sim.piece_at(mv_tok.to_square)
                                if target_pc and target_pc.color == mover_color:
                                    t_name = PIECE_NAMES.get(target_pc.piece_type, "pawn")
                                    t_sq = chess.square_name(mv_tok.to_square)
                                    follow_capture_desc = f"trading on {dest_name} ({opp_pv_san[0]} {opp_pv_san[1]}) and winning your {t_name} on {t_sq} with {san_tok}"
                                    break
                            sim.push(mv_tok)
                        except Exception:
                            break
                    if follow_capture_desc:
                        return {
                            "motif": "Lost Material after Trade",
                            "detail": f"allows {follow_capture_desc}",
                        }
                    return {
                        "motif": "Unfavorable Trade",
                        "detail": f"allows {opp_san}, forcing an unfavorable {moved_name} trade on {dest_name}",
                    }

                return {
                    "motif": "Hanging Piece",
                    "detail": f"leaves your {moved_name} on {dest_name} hanging to {opp_san}",
                }

            if board_after.is_capture(opp_best_move):
                victim = board_after.piece_at(opp_best_move.to_square)
                v_name = PIECE_NAMES.get(victim.piece_type, "pawn") if victim else "pawn"
                return {
                    "motif": "Hanging Material",
                    "detail": f"leaves your {v_name} on {opp_to_sq} vulnerable to {opp_san}",
                }

            sim_opp = board_after.copy()
            sim_opp.push(opp_best_move)
            newly_attacked = []
            for t_sq in sim_opp.attacks(opp_best_move.to_square):
                t_pc = sim_opp.piece_at(t_sq)
                if t_pc and t_pc.color == mover_color and PIECE_VAL.get(t_pc.piece_type, 1) > PIECE_VAL.get(opp_piece.piece_type if opp_piece else chess.PAWN, 1):
                    newly_attacked.append(f"{PIECE_NAMES[t_pc.piece_type]} on {chess.square_name(t_sq)}")

            if len(newly_attacked) >= 2:
                return {
                    "motif": "Double Attack",
                    "detail": f"allows {opp_san}, attacking both your {newly_attacked[0]} and {newly_attacked[1]}",
                }
            if len(newly_attacked) == 1:
                return {
                    "motif": "Tempo & Pressure",
                    "detail": f"allows {opp_san}, challenging your {newly_attacked[0]} with tempo",
                }

            if board_after.gives_check(opp_best_move):
                return {
                    "motif": "King Safety",
                    "detail": f"allows the forcing check {opp_san}",
                }

            return {
                "motif": "Positional Concession",
                "detail": f"allows the strong reply {opp_san} ({' '.join(opp_pv_san[:3])})",
            }

        return {
            "motif": "Positional Concession",
            "detail": f"is passive compared to {best_san}",
        }

    def generate_coach_explanation(
        self,
        fen_before: str,
        move_played_uci: str,
        best_move_uci: Optional[str],
        pv_san: List[str],
        classification: str,
        delta_w: float,
        opp_best_move_uci: Optional[str] = None,
        opp_pv_san: Optional[List[str]] = None,
    ) -> Dict[str, Any]:
        board = chess.Board(fen_before)
        move_played = chess.Move.from_uci(move_played_uci)
        best_move = chess.Move.from_uci(best_move_uci) if best_move_uci else move_played
        opp_best_move = chess.Move.from_uci(opp_best_move_uci) if opp_best_move_uci else None

        played_san = board.san(move_played)
        best_san = board.san(best_move) if best_move in board.legal_moves else played_san
        pv_str = " ".join(pv_san[:4]) if pv_san else best_san
        win_drop_pct = round(delta_w * 100.0, 1)

        info = self.analyze_mistake_from_stockfish_refutation(
            board_before=board,
            move_played=move_played,
            best_move=best_move,
            opp_best_move=opp_best_move,
            opp_pv_san=opp_pv_san or [],
            classification=classification,
        )
        motif = info["motif"]
        detail = info["detail"]
        why_best = _describe_what_best_move_does(board, best_move, board.turn) if best_move in board.legal_moves else f"{best_san} was stronger"

        if classification == "Book":
            s1 = f"{played_san} is a standard book move."
            s2 = "Both sides are developing along main opening lines."
        elif classification == "Best":
            s1 = f"{played_san} is the best move in this position."
            s2 = f"Continuation: {pv_str}."
        elif classification == "Great":
            s1 = f"{played_san} is a great find that seizes the initiative!"
            s2 = f"Continuation: {pv_str}."
        elif classification == "Excellent":
            if played_san == best_san:
                s1 = f"{played_san} is an excellent move that keeps strong coordination."
                s2 = f"Continuation: {pv_str}."
            else:
                s1 = f"{played_san} is an excellent practical move."
                s2 = f"Engine top choice was {best_san} ({pv_str})."
        elif classification == "Good":
            s1 = f"{played_san} is a solid move."
            s2 = f"{best_san} ({pv_str}) was slightly more accurate."
        elif classification == "Blunder":
            s1 = f"{played_san} is a blunder ({motif}) that {detail}."
            s2 = f"Instead, {why_best} ({pv_str})."
        elif classification in ("Mistake", "Miss"):
            label = "missed opportunity" if classification == "Miss" else "mistake"
            s1 = f"{played_san} is a {label} ({motif}) that {detail}."
            s2 = f"Instead, {why_best} ({pv_str})."
        else:
            s1 = f"{played_san} is an inaccuracy that {detail}."
            s2 = f"Instead, {why_best} ({pv_str})."

        return {
            "motif": motif,
            "classification": classification,
            "move_played_san": played_san,
            "best_move_san": best_san,
            "optimal_continuation": pv_str,
            "refutation_pv": " ".join((opp_pv_san or [])[:4]),
            "sentence_1": s1,
            "sentence_2": s2,
            "text": f"{s1} {s2}",
            "win_prob_drop_pct": win_drop_pct,
        }


coach_service = CoachService()
