import time
from typing import Dict, Any, List, Tuple, Optional
import chess
import numpy as np
from model import ChessFiLMNet, ensure_pth_archive

PERSONA_MAP = {
    "generic": 0,
    "fischer": 1,
    "tal": 2,
    "carlsen": 3,
    "nakamura": 4,
}

PERSONA_METADATA = {
    "tal": {
        "id": 2,
        "key": "tal",
        "name": "Mikhail Tal",
        "title": "The Magician from Riga",
        "elo": "2705 (Peak Classic)",
        "style": "Sacrificial, Aggressive Tactical Chaos",
        "description": "Plays the Sicilian Najdorf, Modern Benoni, and Open Sicilian with sharp king attacks, dynamic piece activity, and sacrificial initiative.",
        "signature_opening": "Sicilian Najdorf / Modern Benoni",
        "aggression": 98,
        "precision": 88,
        "endgame": 85,
        "complexity": 99,
    },
    "fischer": {
        "id": 1,
        "key": "fischer",
        "name": "Bobby Fischer",
        "title": "The 11th World Champion",
        "elo": "2785 (Peak Classic)",
        "style": "Razor-Sharp Classical Precision",
        "description": "Prioritizes crystal-clear initiative, bishop-pair activity, and ruthless Stockfish-backed calculation in the Najdorf and King's Indian.",
        "signature_opening": "Ruy Lopez / Sicilian Najdorf",
        "aggression": 90,
        "precision": 98,
        "endgame": 96,
        "complexity": 91,
    },
    "carlsen": {
        "id": 3,
        "key": "carlsen",
        "name": "Magnus Carlsen",
        "title": "The Endgame Mozart",
        "elo": "2882 (Peak FIDE)",
        "style": "Universal Play & Deep Endgame Grinding",
        "description": "Combines universal Catalan, Ruy Lopez, and Sveshnikov opening mastery with relentless positional pressure and endgame technique.",
        "signature_opening": "Catalan / Sveshnikov Sicilian",
        "aggression": 82,
        "precision": 99,
        "endgame": 100,
        "complexity": 88,
    },
    "nakamura": {
        "id": 4,
        "key": "nakamura",
        "name": "Hikaru Nakamura",
        "title": "Speed Chess Titan",
        "elo": "2875 (Peak Rapid/Blitz)",
        "style": "Modern Dynamic & Resourceful Counterplay",
        "description": "Excels in sharp King's Indian and Italian structures, stubborn defense, and rapid tactical counter-strikes.",
        "signature_opening": "King's Indian / Italian Game",
        "aggression": 92,
        "precision": 95,
        "endgame": 93,
        "complexity": 95,
    },
    "generic": {
        "id": 0,
        "key": "generic",
        "name": "Desperado Master Core",
        "title": "Hybrid Neural + Stockfish Engine",
        "elo": "1500 - 2400",
        "style": "Balanced Classical Chess",
        "description": "Combines classical opening principles with calibrated Stockfish + FiLM evaluation.",
        "signature_opening": "Universal Classical Repertoire",
        "aggression": 80,
        "precision": 90,
        "endgame": 88,
        "complexity": 82,
    },
}

GM_REPERTOIRE_SEQUENCES: Dict[str, List[List[str]]] = {
    "tal": [
        ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Bg5", "e6", "f4", "Be7", "Qf3", "Qc7", "O-O-O", "Nbd7"],
        ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O", "h3", "Na5"],
        ["e4", "e6", "d4", "d5", "Nc3", "Nf6", "Bg5", "Bb4", "e5", "h6", "Bd2", "Bxc3", "bxc3", "Ne4"],
        ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6", "Nf3", "Nd7"],
        ["d4", "Nf6", "c4", "c5", "d5", "e6", "Nc3", "exd5", "cxd5", "d6", "e4", "g6", "Nf3", "Bg7", "Be2", "O-O", "O-O", "Re8"],
        ["d4", "Nf6", "Nf3", "c5", "d5", "e6", "c4", "exd5", "cxd5", "d6", "Nc3", "g6"],
        ["d4", "d5", "c4", "e6", "Nc3", "c5", "cxd5", "exd5", "Nf3", "Nc6", "g3", "Nf6", "Bg2", "Be7"],
        ["c4", "c5", "Nc3", "Nf6", "Nf3", "d5", "cxd5", "Nxd5", "e3", "Nc6", "Bb5", "Nxc3", "bxc3", "Bd7"],
        ["Nf3", "Nf6", "c4", "c5", "Nc3", "Nc6", "d4", "cxd4", "Nxd4", "e6", "g3", "Qb6"],
    ],
    "fischer": [
        ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Bc4", "e6", "Bb3", "b5", "O-O", "Be7", "f4", "Bb7"],
        ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Bg5", "e6", "f4", "Qb6", "Qd2", "Qxb2"],
        ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Bxc6", "dxc6", "O-O", "f6", "d4", "exd4", "Nxd4", "c5", "Nb3", "Qxd1"],
        ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bxb4", "c3", "Ba5", "d4", "exd4", "O-O", "dxc3"],
        ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6", "d5", "Ne7"],
        ["d4", "Nf6", "Nf3", "g6", "c4", "Bg7", "Nc3", "O-O", "e4", "d6", "Be2", "e5"],
        ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "h6", "Bh4", "b6"],
        ["c4", "c5", "Nf3", "Nf6", "Nc3", "Nc6", "d4", "cxd4", "Nxd4", "e6"],
    ],
    "carlsen": [
        ["d4", "Nf6", "c4", "e6", "g3", "d5", "Bg2", "Be7", "Nf3", "O-O", "O-O", "dxc4", "Qc2", "a6", "a4", "Bd7"],
        ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Nf3", "Be7", "Bf4", "O-O", "e3", "c5", "dxc5", "Bxc5"],
        ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "e5", "Ndb5", "d6", "Bg5", "a6", "Na3", "b5"],
        ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4", "Nd6", "Bxc6", "dxc6", "dxe5", "Nf5"],
        ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6", "Nf3", "Nd7"],
        ["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3", "d5", "cxd5", "Nxd5", "Bg2", "Nb6"],
    ],
    "nakamura": [
        ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "a6", "O-O", "d6", "Re1", "O-O", "h3", "Ba7"],
        ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6", "d5", "Ne7"],
        ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Nf3", "Be7", "Bg5", "h6", "Bh4", "O-O", "e3", "b6"],
        ["e4", "c5", "Nf3", "Nc6", "d4", "cxd4", "Nxd4", "g6", "Nc3", "Bg7", "Be3", "Nf6", "Bc4", "O-O"],
        ["e4", "e6", "d4", "d5", "Nc3", "Bb4", "e5", "c5", "a3", "Bxc3+", "bxc3", "Ne7"],
    ],
    "generic": [
        ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "O-O"],
        ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Nf3", "Be7", "Bg5", "O-O", "e3", "Nbd7"],
        ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be2", "e5"],
    ],
}


def _build_persona_books() -> Dict[str, Dict[str, List[str]]]:
    books: Dict[str, Dict[str, List[str]]] = {}
    for persona_key, lines in GM_REPERTOIRE_SEQUENCES.items():
        book_map: Dict[str, List[str]] = {}
        for line in lines:
            b = chess.Board()
            for san in line:
                try:
                    mv = b.parse_san(san)
                except ValueError:
                    break
                epd = b.epd()
                uci = mv.uci()
                if epd not in book_map:
                    book_map[epd] = []
                if uci not in book_map[epd]:
                    book_map[epd].append(uci)
                b.push(mv)
        books[persona_key] = book_map
    return books


PERSONA_OPENING_BOOKS = _build_persona_books()

PIECE_VALUES = {
    chess.PAWN: 100,
    chess.KNIGHT: 320,
    chess.BISHOP: 330,
    chess.ROOK: 500,
    chess.QUEEN: 900,
    chess.KING: 20000,
}

PAWN_PST = [
     0,  0,  0,  0,  0,  0,  0,  0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
     5,  5, 10, 25, 25, 10,  5,  5,
     0,  0,  0, 20, 20,  0,  0,  0,
     5, -5,-10,  0,  0,-10, -5,  5,
     5, 10, 10,-20,-20, 10, 10,  5,
     0,  0,  0,  0,  0,  0,  0,  0
]

KNIGHT_PST = [
    -50,-40,-30,-30,-30,-30,-40,-50,
    -40,-20,  0,  0,  0,  0,-20,-40,
    -30,  0, 10, 15, 15, 10,  0,-30,
    -30,  5, 15, 20, 20, 15,  5,-30,
    -30,  0, 15, 20, 20, 15,  0,-30,
    -30,  5, 10, 15, 15, 10,  5,-30,
    -40,-20,  0,  5,  5,  0,-20,-40,
    -50,-40,-30,-30,-30,-30,-40,-50
]

BISHOP_PST = [
    -20,-10,-10,-10,-10,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5, 10, 10,  5,  0,-10,
    -10,  5,  5, 10, 10,  5,  5,-10,
    -10,  0, 10, 10, 10, 10,  0,-10,
    -10, 10, 10, 10, 10, 10, 10,-10,
    -10,  5,  0,  0,  0,  0,  5,-10,
    -20,-10,-10,-10,-10,-10,-10,-20
]

ROOK_PST = [
      0,  0,  0,  0,  0,  0,  0,  0,
      5, 10, 10, 10, 10, 10, 10,  5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
     -5,  0,  0,  0,  0,  0,  0, -5,
      0,  0,  0,  5,  5,  0,  0,  0
]

QUEEN_PST = [
    -20,-10,-10, -5, -5,-10,-10,-20,
    -10,  0,  0,  0,  0,  0,  0,-10,
    -10,  0,  5,  5,  5,  5,  0,-10,
     -5,  0,  5,  5,  5,  5,  0, -5,
      0,  0,  5,  5,  5,  5,  0, -5,
    -10,  5,  5,  5,  5,  5,  0,-10,
    -10,  0,  5,  0,  0,  0,  0,-10,
    -20,-10,-10, -5, -5,-10,-10,-20
]

KING_MIDDLE_PST = [
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -30,-40,-40,-50,-50,-40,-40,-30,
    -20,-30,-30,-40,-40,-30,-30,-20,
    -10,-10,-20,-20,-20,-20,-10,-10,
     20, 20,  0,  0,  0,  0, 20, 20,
     20, 30, 10,  0,  0, 10, 30, 20
]


def _softmax(x: np.ndarray) -> np.ndarray:
    e_x = np.exp(x - np.max(x))
    return e_x / np.sum(e_x)


class EngineService:
    def __init__(self):
        ensure_pth_archive(".")
        self.model = ChessFiLMNet(num_players=5)
        self.model.eval()

    def board_to_numpy(self, board: chess.Board) -> np.ndarray:
        tensor = np.zeros((1, 18, 8, 8), dtype=np.float32)
        p2c = {
            chess.PAWN: 0,
            chess.KNIGHT: 1,
            chess.BISHOP: 2,
            chess.ROOK: 3,
            chess.QUEEN: 4,
            chess.KING: 5,
        }
        for square, piece in board.piece_map().items():
            r, f = chess.square_rank(square), chess.square_file(square)
            if board.turn == chess.BLACK:
                r = 7 - r
            c = p2c[piece.piece_type] + (0 if piece.color == board.turn else 6)
            tensor[0, c, r, f] = 1.0
        if board.turn == chess.WHITE:
            tensor[0, 12, :, :] = 1.0
        if board.has_kingside_castling_rights(board.turn):
            tensor[0, 13, :, :] = 1.0
        if board.has_queenside_castling_rights(board.turn):
            tensor[0, 14, :, :] = 1.0
        if board.has_kingside_castling_rights(not board.turn):
            tensor[0, 15, :, :] = 1.0
        if board.has_queenside_castling_rights(not board.turn):
            tensor[0, 16, :, :] = 1.0
        if board.ep_square is not None:
            er, ef = chess.square_rank(board.ep_square), chess.square_file(board.ep_square)
            if board.turn == chess.BLACK:
                er = 7 - er
            tensor[0, 17, er, ef] = 1.0
        return tensor

    def compute_raw_centipawns_white(self, board: chess.Board) -> float:
        if board.is_checkmate():
            return -10000.0 if board.turn == chess.WHITE else 10000.0
        if board.is_stalemate() or board.is_insufficient_material() or board.can_claim_draw():
            return 0.0

        score = 0.0
        for sq, piece in board.piece_map().items():
            pt = piece.piece_type
            val = PIECE_VALUES[pt]
            pst_sq = sq if piece.color == chess.WHITE else (sq ^ 56)

            if pt == chess.PAWN:
                val += PAWN_PST[pst_sq]
            elif pt == chess.KNIGHT:
                val += KNIGHT_PST[pst_sq]
            elif pt == chess.BISHOP:
                val += BISHOP_PST[pst_sq]
            elif pt == chess.ROOK:
                val += ROOK_PST[pst_sq]
            elif pt == chess.QUEEN:
                val += QUEEN_PST[pst_sq]
            elif pt == chess.KING:
                val += KING_MIDDLE_PST[pst_sq]

            if piece.color == chess.WHITE:
                score += val
            else:
                score -= val

        original_turn = board.turn
        board.turn = chess.WHITE
        white_mobility = board.legal_moves.count()
        board.turn = chess.BLACK
        black_mobility = board.legal_moves.count()
        board.turn = original_turn

        score += (white_mobility - black_mobility) * 8.0

        for color in (chess.WHITE, chess.BLACK):
            pawn_files = [chess.square_file(sq) for sq in board.pieces(chess.PAWN, color)]
            multiplier = 1.0 if color == chess.WHITE else -1.0
            for f in range(8):
                cnt = pawn_files.count(f)
                if cnt > 1:
                    score -= 15.0 * (cnt - 1) * multiplier
            for pf in pawn_files:
                if (pf - 1) not in pawn_files and (pf + 1) not in pawn_files:
                    score -= 18.0 * multiplier

        return float(score)

    def evaluate_position_metrics(self, board: chess.Board) -> float:
        if board.is_checkmate():
            return -99999.0
        if board.is_stalemate() or board.is_insufficient_material():
            return 0.0
        cp_white = self.compute_raw_centipawns_white(board)
        cp_side = cp_white if board.turn == chess.WHITE else -cp_white
        return float(np.tanh(cp_side / 1500.0))

    def evaluate_network(self, board: chess.Board, persona_id: int, return_telemetry: bool = False):
        tensor = self.board_to_numpy(board)
        if return_telemetry:
            logits, val, telemetry = self.model.forward_numpy(tensor, persona_id, return_telemetry=True)
            probs = _softmax(logits[0])
            return probs, float(val[0, 0]), telemetry
        else:
            logits, val = self.model.forward_numpy(tensor, persona_id, return_telemetry=False)
            probs = _softmax(logits[0])
            return probs, float(val[0, 0])

    def order_moves(self, board: chess.Board, probs: Optional[np.ndarray] = None) -> List[chess.Move]:
        legal_moves = list(board.legal_moves)

        def move_priority(m: chess.Move) -> float:
            score = 0.0
            if board.is_capture(m):
                victim = board.piece_at(m.to_square)
                attacker = board.piece_at(m.from_square)
                v_val = PIECE_VALUES[victim.piece_type] if victim else 100
                a_val = PIECE_VALUES[attacker.piece_type] if attacker else 100
                score += 20.0 + (v_val - a_val * 0.1) / 100.0
            if m.promotion:
                score += 15.0
            if probs is not None:
                score += float(probs[m.from_square * 64 + m.to_square]) * 12.0
            return score

        legal_moves.sort(key=move_priority, reverse=True)
        return legal_moves

    def _score_style_bonus(self, board: chess.Board, move: chess.Move, persona_key: str, prior_prob: float) -> float:
        bonus = prior_prob * 25.0
        piece = board.piece_at(move.from_square)
        if not piece:
            return bonus

        if board.fullmove_number <= 6 and piece.piece_type == chess.QUEEN and not board.is_capture(move):
            bonus -= 95.0

        opp_king_sq = board.king(not board.turn)
        king_dist_after = 4
        if opp_king_sq is not None:
            kr, kf = chess.square_rank(opp_king_sq), chess.square_file(opp_king_sq)
            tr, tf = chess.square_rank(move.to_square), chess.square_file(move.to_square)
            king_dist_after = max(abs(kr - tr), abs(kf - tf))

        gives_chk = board.gives_check(move)
        is_cap = board.is_capture(move)

        if persona_key == "tal":
            if gives_chk:
                bonus += 38.0
            if is_cap:
                bonus += 24.0
            if king_dist_after <= 2:
                bonus += 28.0
            elif king_dist_after == 3:
                bonus += 14.0
            if piece.piece_type in (chess.KNIGHT, chess.BISHOP) and chess.square_rank(move.to_square) in (3, 4, 5):
                bonus += 15.0
            if piece.piece_type == chess.PAWN and chess.square_file(move.from_square) in (4, 5, 6):
                bonus += 14.0
        elif persona_key == "fischer":
            if piece.piece_type == chess.BISHOP:
                bonus += 14.0
            if board.is_castling(move):
                bonus += 22.0
            if gives_chk or is_cap:
                bonus += 12.0
        elif persona_key == "carlsen":
            if board.is_castling(move):
                bonus += 20.0
            if piece.piece_type in (chess.ROOK, chess.KNIGHT, chess.KING):
                bonus += 10.0
        elif persona_key == "nakamura":
            if piece.piece_type == chess.KNIGHT:
                bonus += 18.0
            if gives_chk or is_cap:
                bonus += 18.0

        return bonus

    def get_best_move_with_telemetry(self, fen: str, persona: str = "tal", time_budget: float = 2.2) -> Dict[str, Any]:
        from backend.services.stockfish_service import stockfish_service

        t0 = time.perf_counter()
        board = chess.Board(fen)
        if board.is_game_over():
            raise ValueError("No legal moves available")

        persona_key = persona.lower() if persona.lower() in PERSONA_MAP else "tal"
        persona_id = PERSONA_MAP[persona_key]

        probs, net_val, film_telemetry = self.evaluate_network(board, persona_id, return_telemetry=True)

        book_moves = PERSONA_OPENING_BOOKS.get(persona_key, {}).get(board.epd(), [])
        if not book_moves and board.fullmove_number <= 6:
            for fallback_key in ("fischer", "carlsen", "tal", "generic"):
                fb = PERSONA_OPENING_BOOKS.get(fallback_key, {}).get(board.epd(), [])
                if fb:
                    book_moves = fb
                    break

        selected_move: Optional[chess.Move] = None
        candidate_scores: List[Dict[str, Any]] = []

        if book_moves:
            for uci_str in book_moves:
                try:
                    mv = chess.Move.from_uci(uci_str)
                    if mv in board.legal_moves:
                        selected_move = mv
                        break
                except ValueError:
                    continue

        if persona_key == "generic":
            if time_budget <= 1.0:
                sf_depth = 4
                max_cp_tolerance = 65.0
            elif time_budget <= 1.9:
                sf_depth = 8
                max_cp_tolerance = 30.0
            else:
                sf_depth = 13
                max_cp_tolerance = 10.0
        else:
            sf_depth = 12 if persona_key in ("carlsen", "fischer") else 11
            max_cp_tolerance = {
                "tal": 52.0,
                "nakamura": 28.0,
                "fischer": 18.0,
                "carlsen": 12.0,
            }.get(persona_key, 25.0)

        mpv_list = stockfish_service.analyze_multipv(board, depth=sf_depth, multipv=5)

        if mpv_list:
            top_cp_side = mpv_list[0]["cp_side"]
            best_combined = -float("inf")
            best_sf_cand = mpv_list[0]["move"]

            for item in mpv_list:
                mv: chess.Move = item["move"]
                cp_side: float = item["cp_side"]
                cp_drop = max(0.0, top_cp_side - cp_side)
                prior_prob = float(probs[mv.from_square * 64 + mv.to_square])
                style_bonus = self._score_style_bonus(board, mv, persona_key, prior_prob)

                if cp_drop <= max_cp_tolerance:
                    combined = cp_side + style_bonus
                else:
                    combined = cp_side - cp_drop * 2.0

                candidate_scores.append({
                    "uci": mv.uci(),
                    "san": item["san"],
                    "from": chess.square_name(mv.from_square),
                    "to": chess.square_name(mv.to_square),
                    "policy_prob": round(prior_prob * 100.0, 2),
                    "search_score": round(float(cp_side / 100.0), 2),
                })

                if combined > best_combined:
                    best_combined = combined
                    best_sf_cand = mv

            if selected_move is None:
                selected_move = best_sf_cand

        if selected_move is None:
            ordered = self.order_moves(board, probs)
            selected_move = ordered[0]

        best_san = board.san(selected_move)
        board_after = board.copy()
        board_after.push(selected_move)

        if mpv_list:
            cp_white = mpv_list[0]["cp_white"]
            for item in mpv_list:
                if item["move"] == selected_move:
                    cp_white = item["cp_white"]
                    break
        else:
            cp_white = self.compute_raw_centipawns_white(board_after)

        win_prob_white = 1.0 / (1.0 + np.exp(-0.00368208 * cp_white))
        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 1)

        return {
            "best_move_uci": selected_move.uci(),
            "best_move_san": best_san,
            "from_square": chess.square_name(selected_move.from_square),
            "to_square": chess.square_name(selected_move.to_square),
            "persona": persona_key,
            "persona_info": PERSONA_METADATA[persona_key],
            "eval_cp_white": round(float(cp_white), 1),
            "win_prob_white": round(float(win_prob_white), 4),
            "net_value": round(net_val, 4),
            "search_score": round(float(cp_white / 100.0), 2),
            "top_candidates": candidate_scores[:5],
            "film_telemetry": film_telemetry,
            "inference_ms": elapsed_ms,
        }

    def _quiescence_cp(self, board: chess.Board, alpha: float, beta: float, q_depth: int = 0) -> float:
        if board.is_checkmate():
            return -10000.0 + q_depth * 10.0
        if board.is_stalemate() or board.is_insufficient_material():
            return 0.0

        cp_white = self.compute_raw_centipawns_white(board)
        stand_pat = cp_white if board.turn == chess.WHITE else -cp_white

        if q_depth >= 4:
            return stand_pat
        if stand_pat >= beta:
            return beta
        if stand_pat > alpha:
            alpha = stand_pat

        for move in self.order_moves(board):
            if not (board.is_capture(move) or move.promotion):
                continue
            board.push(move)
            score = -self._quiescence_cp(board, -beta, -alpha, q_depth + 1)
            board.pop()
            if score >= beta:
                return beta
            if score > alpha:
                alpha = score
        return alpha

    def fast_analyze_position(self, board: chess.Board, persona_id: int = 0) -> Tuple[float, Optional[chess.Move], List[str]]:
        if board.is_game_over():
            cp = self.compute_raw_centipawns_white(board)
            return cp, None, []

        probs, _ = self.evaluate_network(board, persona_id, return_telemetry=False)
        ordered = self.order_moves(board, probs)
        if not ordered:
            return 0.0, None, []

        best_move = ordered[0]
        best_score = -float("inf")
        alpha = -20000.0
        beta = 20000.0

        for move in ordered[:14]:
            board.push(move)
            if board.is_checkmate():
                score = 10000.0
            elif board.is_stalemate() or board.is_insufficient_material():
                score = 0.0
            else:
                opp_moves = self.order_moves(board)[:8]
                opp_best = -float("inf")
                for opp_m in opp_moves:
                    board.push(opp_m)
                    opp_sc = -self._quiescence_cp(board, -beta, -alpha, q_depth=0)
                    board.pop()
                    if opp_sc > opp_best:
                        opp_best = opp_sc
                score = -opp_best if opp_moves else -self._quiescence_cp(board, -beta, -alpha, q_depth=0)

            score += float(probs[move.from_square * 64 + move.to_square]) * 18.0
            board.pop()

            if score > best_score:
                best_score = score
                best_move = move

        cp_white = best_score if board.turn == chess.WHITE else -best_score

        pv_san = []
        sim = board.copy()
        cur_best = best_move
        for _ in range(3):
            if cur_best is None or sim.is_game_over():
                break
            pv_san.append(sim.san(cur_best))
            sim.push(cur_best)
            if sim.is_game_over():
                break
            next_moves = self.order_moves(sim)
            cur_best = next_moves[0] if next_moves else None

        return float(np.clip(cp_white, -2500.0, 2500.0)), best_move, pv_san


engine_service = EngineService()
