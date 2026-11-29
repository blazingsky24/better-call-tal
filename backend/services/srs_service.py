from datetime import datetime, timedelta, timezone
from typing import Dict, Any, List, Tuple
import chess


def compute_sm2_update(
    ef_old: float,
    repetitions: int,
    interval_days: float,
    quality_q: int,
) -> Dict[str, Any]:
    q = max(0, min(5, int(quality_q)))
    ef_new = max(1.3, float(ef_old) + (0.1 - (5.0 - q) * (0.08 + (5.0 - q) * 0.02)))
    ef_new = round(ef_new, 4)

    if q < 3:
        new_reps = 0
        new_interval = 1.0
        status = "Needs Review"
    else:
        new_reps = repetitions + 1
        if new_reps == 1:
            new_interval = 1.0
        elif new_reps == 2:
            new_interval = 6.0
        else:
            new_interval = round(max(1.0, interval_days) * ef_new, 1)
        status = "Mastered" if (q >= 4 and new_reps >= 2) else "Learning"

    now = datetime.now(timezone.utc)
    next_review = (now + timedelta(days=new_interval)).isoformat()

    return {
        "ef_old": round(float(ef_old), 4),
        "ef_new": ef_new,
        "ef_delta": round(ef_new - float(ef_old), 4),
        "quality_q": q,
        "repetitions": new_reps,
        "interval_days": new_interval,
        "next_review_at": next_review,
        "last_reviewed_at": now.isoformat(),
        "status": status,
        "ready_for_ai_sparring": q >= 4,
    }


def _build_variation_nodes(moves_san: List[str], notes: List[str]) -> Tuple[List[Dict[str, Any]], str]:
    board = chess.Board()
    nodes = []
    for idx, san in enumerate(moves_san):
        fen_before = board.fen()
        move = board.parse_san(san)
        uci = move.uci()
        board.push(move)
        fen_after = board.fen()
        nodes.append({
            "ply": idx + 1,
            "move_number": (idx // 2) + 1,
            "color": "w" if idx % 2 == 0 else "b",
            "san": san,
            "uci": uci,
            "from": chess.square_name(move.from_square),
            "to": chess.square_name(move.to_square),
            "fen": fen_after,
            "fen_before": fen_before,
            "fen_after": fen_after,
            "comment": notes[idx] if idx < len(notes) else "Develop smoothly and contest the central squares.",
        })
    return nodes, board.fen()


def get_seed_openings_dag() -> List[Dict[str, Any]]:
    repertoire_specs = [
        {
            "opening_id": "sicilian-najdorf",
            "name": "Sicilian Defense: Najdorf Variation",
            "eco": "B90",
            "category": "King's Pawn • Sharp Counterattack",
            "player_color": "b",
            "recommended_persona": "tal",
            "difficulty": "Advanced",
            "description": "The gold standard of fighting chess championed by Mikhail Tal, Bobby Fischer, and Garry Kasparov. Black plays 5...a6 to control b5 and prepares active counterplay down the half-open c-file and queenside.",
            "strategic_plans": {
                "white_plan": "Launch an aggressive kingside attack with Bg5/Be3, f4-f5, Qf3, and O-O-O while maintaining a knight outpost on d5 or f5.",
                "black_plan": "Use the half-open c-file (...Rc8, ...Qc7), expand on the queenside with ...b5-...b4 to kick the c3-knight, and strike in the center with ...e5 or ...d5.",
                "key_squares": "d5, e5, b5, c4, f5",
                "pawn_breaks": "White: f4-f5, g4-g5, e4-e5 | Black: ...b5-b4, ...d6-d5, ...e6-e5",
            },
            "moves_san": ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Bg5", "e6", "f4", "Be7"],
            "notes": [
                "White claims central space and opens lines for the queen and bishop.",
                "The Sicilian Defense: fighting for d4 asymmetrically from the flank.",
                "Preparing to open the center with d4.",
                "Controlling e5 and supporting the c5-pawn.",
                "Opening the center immediately for piece activity.",
                "Trading a flank c-pawn for White's central d4-pawn.",
                "Centralizing the knight on d4 where it eyes e6 and f5.",
                "Attacking e4 to force White to commit the b1-knight.",
                "Defending e4 and developing.",
                "The Najdorf move! Prevents Bb5/Nb5 and prepares ...b5 expansion.",
                "The sharp 6.Bg5 main line favored by Mikhail Tal, pressuring f6.",
                "Controlling d5 and opening the dark-squared bishop.",
                "White gains space on the kingside and prepares Qf3 and O-O-O.",
                "Black breaks the pin and prepares kingside safety before counterattacking.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Main Line: 6.Bg5 Classical Attack",
                    "subtitle": "Tal's favorite high-tension kingside storm with 6.Bg5 e6 7.f4",
                    "moves_san": ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Bg5", "e6", "f4", "Be7"],
                },
                {
                    "id": "english-attack",
                    "title": "English Attack: 6.Be3 & f3-g4",
                    "subtitle": "Modern opposite-side castling pawn storm with Be3, f3, Qd2, and g4",
                    "moves_san": ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Be3", "e5", "Nb3", "Be6", "f3", "Be7"],
                },
                {
                    "id": "sozin-fischer",
                    "title": "Fischer-Sozin Attack: 6.Bc4",
                    "subtitle": "Bobby Fischer's razor-sharp bishop battery aimed directly at f7 and e6",
                    "moves_san": ["e4", "c5", "Nf3", "d6", "d4", "cxd4", "Nxd4", "Nf6", "Nc3", "a6", "Bc4", "e6", "Bb3", "b5", "O-O", "Be7"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "ruy-lopez-morphy",
            "name": "Ruy Lopez: Closed Morphy Defense",
            "eco": "C88",
            "category": "King's Pawn • Classical Strategy",
            "player_color": "w",
            "recommended_persona": "fischer",
            "difficulty": "Intermediate",
            "description": "The cornerstone of classical chess mastery. White pressures e5, builds an ideal pawn center with c3 and d4, and maneuvers the b1-knight via d2-f1-g3.",
            "strategic_plans": {
                "white_plan": "Maintain central tension with c3 and d4, maneuver Nbd2-Nf1-Ng3 to target the kingside, and contest the a-file if Black plays ...b4.",
                "black_plan": "Fortify the e5 strongpoint with ...Re8 and ...Bf8, pressure d4 with ...Bb7 and ...c5, or unleash the Marshall Attack gambit (...d5).",
                "key_squares": "e4, d4, e5, c5, f5",
                "pawn_breaks": "White: d3-d4, a2-a4 | Black: ...d6-d5, ...c7-c5, ...b5-b4",
            },
            "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O"],
            "notes": [
                "Occupying the center with the king's pawn.",
                "Black matches White's central claim.",
                "Developing the knight and attacking e5.",
                "Defending the e5-pawn.",
                "The Ruy Lopez: pressuring the knight that defends e5.",
                "Morphy's Defense: forcing the bishop to declare its intentions.",
                "Maintaining pressure along the a4-e8 diagonal.",
                "Developing and counter-attacking e4.",
                "Castling kingside safely.",
                "Preparing kingside castling and closing the e-file.",
                "Protecting e4 so the threat to win e5 becomes real.",
                "Forcing the bishop back and gaining queenside space.",
                "Targeting f7 from the a2-g8 diagonal.",
                "Reinforcing e5 and opening the c8-bishop.",
                "Preparing d4 and giving the bishop a retreat on c2.",
                "Both sides complete kingside safety before the central clash.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Closed Main Line: Chigorin / Breyer Setup",
                    "subtitle": "Classical maneuvering battle with 8.c3 O-O 9.h3",
                    "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "d6", "c3", "O-O"],
                },
                {
                    "id": "marshall",
                    "title": "Marshall Attack Gambit: 8...d5",
                    "subtitle": "Black sacrifices the e5-pawn for a fierce long-term kingside initiative",
                    "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bb5", "a6", "Ba4", "Nf6", "O-O", "Be7", "Re1", "b5", "Bb3", "O-O", "c3", "d5"],
                },
                {
                    "id": "berlin",
                    "title": "Berlin Defense: 3...Nf6 Rio de Janeiro",
                    "subtitle": "The ultra-solid Berlin Wall endgame weapon favored by Carlsen",
                    "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bb5", "Nf6", "O-O", "Nxe4", "d4", "Nd6", "Bxc6", "dxc6", "dxe5", "Nf5"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "italian-giuoco-piano",
            "name": "Italian Game: Giuoco Piano",
            "eco": "C53",
            "category": "King's Pawn • Classical Center",
            "player_color": "w",
            "recommended_persona": "carlsen",
            "difficulty": "Beginner",
            "description": "Rapid development aimed directly at f7 and d4. White uses c3 and d3/d4 to establish a rock-solid center with rich middlegame plans.",
            "strategic_plans": {
                "white_plan": "Support the center with c3 and d3/d4, maneuver Nbd2-Nf1-Ng3, and expand on the queenside with a4-b4 or launch a timely d4 break.",
                "black_plan": "Maintain symmetry with ...Bc5/...Ba7 and ...d6, pressure e4, and prepare the freeing ...d5 central counter-strike.",
                "key_squares": "f7, d4, e5, c4, g5",
                "pawn_breaks": "White: d3-d4, b2-b4 | Black: ...d6-d5, ...f7-f5",
            },
            "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "O-O"],
            "notes": [
                "Central control with e4.",
                "Symmetrical reply.",
                "Attacking e5.",
                "Defending e5.",
                "The Italian Bishop targets the weak f7-square.",
                "Black mirrors with active bishop development.",
                "Preparing d4 or a flexible d3 structure.",
                "Counter-attacking White's e4-pawn.",
                "The Giuoco Pianissimo setup: solid and rich in maneuvering.",
                "Opening the light-squared bishop diagonal.",
                "Castling to bring the rook into play.",
                "Black castles as well, reaching a balanced middlegame.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Giuoco Pianissimo: 4.c3 & 5.d3",
                    "subtitle": "Modern Super-GM maneuvering line favored by Carlsen and Hikaru",
                    "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d3", "d6", "O-O", "O-O"],
                },
                {
                    "id": "greco-center",
                    "title": "Classical Center Attack: 4.c3 Nf6 5.d4",
                    "subtitle": "Direct central confrontation striking immediately with d4",
                    "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "c3", "Nf6", "d4", "exd4", "cxd4", "Bb4+", "Nc3", "Nxe4"],
                },
                {
                    "id": "evans-gambit",
                    "title": "Evans Gambit: 4.b4 Bxb4 5.c3",
                    "subtitle": "Romantic pawn sacrifice for rapid development and a crushing center",
                    "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Bc5", "b4", "Bxb4", "c3", "Ba5", "d4", "exd4", "O-O", "d6"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "italian-fried-liver",
            "name": "Italian Game: Two Knights & Knight Attack",
            "eco": "C57",
            "category": "King's Pawn • Tactical Attack",
            "player_color": "w",
            "recommended_persona": "tal",
            "difficulty": "Intermediate",
            "description": "Sharp tactical play starting at move 4 with Ng5, targeting f7 and forcing Black into razor-sharp defensive lines.",
            "strategic_plans": {
                "white_plan": "Target f7 immediately with Bc4 and Ng5, win the d5-pawn, and use Black's queenside pawn weaknesses for long-term advantage.",
                "black_plan": "Sacrifice a pawn with ...Na5 and ...c6 (Polerio Defense) to gain rapid piece activity, open lines, and harass White's bishop and knight.",
                "key_squares": "f7, d5, c6, e4, b5",
                "pawn_breaks": "White: d2-d4, f2-f4 | Black: ...e5-e4, ...f7-f5",
            },
            "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Na5", "Bb5+", "c6", "dxc6", "bxc6"],
            "notes": [
                "King's pawn opening.",
                "Symmetrical response.",
                "Knight attacks e5.",
                "Defending e5.",
                "Targeting f7.",
                "The Two Knights Defense: counter-attacking e4.",
                "Double attack on f7 with knight and bishop!",
                "The only move to block the bishop's diagonal.",
                "Capturing the central pawn.",
                "Polerio's Defense: attacking the Italian bishop instead of allowing Nxf7.",
                "Checking the king to disrupt Black's coordination.",
                "Blocking the check and offering a pawn for rapid development.",
                "Capturing on c6.",
                "Black recaptures with open lines for the pieces.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Polerio Main Line: 5...Na5 6.Bb5+ c6",
                    "subtitle": "Grandmaster main line where Black sacrifices a pawn for initiative",
                    "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Na5", "Bb5+", "c6", "dxc6", "bxc6"],
                },
                {
                    "id": "fried-liver",
                    "title": "Fried Liver Sacrifice: 5...Nxd5 6.Nxf7!",
                    "subtitle": "White sacrifices the knight on f7 to drag Black's king into the center",
                    "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "d5", "exd5", "Nxd5", "Nxf7", "Kxf7", "Qf3+", "Ke6"],
                },
                {
                    "id": "traxler",
                    "title": "Traxler Counterattack: 4...Bc5!?",
                    "subtitle": "Insane tactical counter-sacrifice ignoring f7 to strike White's f2 square",
                    "moves_san": ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "Ng5", "Bc5", "Nxf7", "Bxf2+", "Kxf2", "Nxe4+", "Kg1", "Qh4"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "queens-gambit-declined",
            "name": "Queen's Gambit Declined: Tartakower",
            "eco": "D58",
            "category": "Queen's Pawn • Strategic Mastery",
            "player_color": "w",
            "recommended_persona": "carlsen",
            "difficulty": "Intermediate",
            "description": "Classical positional chess. White challenges Black's d5 anchor and builds long-term pressure on the queenside and central files.",
            "strategic_plans": {
                "white_plan": "Use the c- and d-files to pressure Black's hanging pawns (c5/d5) or execute a minority attack (b4-b5) in the Exchange structure.",
                "black_plan": "Fianchetto the light-squared bishop on b7 (...b6, ...Bb7) and dissolve the d5-pawn with a timely ...c5 break for active piece play.",
                "key_squares": "d5, c5, e4, c6, e5",
                "pawn_breaks": "White: e3-e4, b2-b4-b5 | Black: ...c7-c5, ...e6-e5",
            },
            "moves_san": ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "h6", "Bh4", "b6"],
            "notes": [
                "White controls d4 and e5.",
                "Black prevents e4.",
                "The Queen's Gambit: challenging d5.",
                "Declining the gambit solidly.",
                "Adding pressure on d5.",
                "Defending d5 and controlling e4.",
                "Pinning the knight.",
                "Breaking the pin.",
                "Supporting c4 and opening the light-squared bishop.",
                "Castling kingside.",
                "Completing knight development.",
                "Questioning the bishop.",
                "Keeping the pin active.",
                "Preparing to fianchetto the light-squared bishop on b7.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Tartakower System: 7...b6 & ...Bb7",
                    "subtitle": "Flexible fianchetto defense championed by World Champions",
                    "moves_san": ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Bg5", "Be7", "e3", "O-O", "Nf3", "h6", "Bh4", "b6"],
                },
                {
                    "id": "exchange",
                    "title": "Carlsbad Exchange Variation: 4.cxd5 exd5",
                    "subtitle": "Crystal-clear minority attack (Rb1, b4-b5) vs kingside attack",
                    "moves_san": ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "cxd5", "exd5", "Bg5", "Be7", "e3", "c6", "Bd3", "Nbd7"],
                },
                {
                    "id": "ragozin",
                    "title": "Ragozin Defense: 4.Nf3 Bb4",
                    "subtitle": "Active modern counterplay pinning the c3-knight early",
                    "moves_san": ["d4", "d5", "c4", "e6", "Nc3", "Nf6", "Nf3", "Bb4", "Bg5", "h6", "Bxf6", "Qxf6", "e3", "O-O"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "semi-slav-meran",
            "name": "Semi-Slav Defense: Meran Variation",
            "eco": "D47",
            "category": "Queen's Pawn • Dynamic Counterattack",
            "player_color": "b",
            "recommended_persona": "tal",
            "difficulty": "Advanced",
            "description": "Black builds a resilient triangle structure (c6-d5-e6) before capturing on c4 and expanding rapidly on the queenside with ...b5 and ...c5.",
            "strategic_plans": {
                "white_plan": "Advance in the center with e3-e4, breaking open lines against Black's king and targeting the c6/b5 structure.",
                "black_plan": "Capture on c4 after Bd3 is played, gain tempo with ...b5 and ...Bb7, and strike with ...c5 to activate both bishops.",
                "key_squares": "c4, d4, e4, c5, b5",
                "pawn_breaks": "White: e3-e4, d4-d5 | Black: ...b7-b5, ...c6-c5, ...e6-e5",
            },
            "moves_san": ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6", "e3", "Nbd7", "Bd3", "dxc4", "Bxc4", "b5", "Bd3", "Bb7"],
            "notes": [
                "Queen's pawn opening.",
                "Matching in the center.",
                "Queen's Gambit.",
                "The Slav foundation.",
                "Developing the kingside knight.",
                "Controlling e4.",
                "Pressuring d5.",
                "Entering the Semi-Slav triangle.",
                "Defending c4.",
                "Supporting future ...c5 counterplay.",
                "Developing the bishop.",
                "Waiting until Bd3 moved before capturing on c4.",
                "Recapturing.",
                "Gaining queenside space with tempo!",
                "Retreating to the key diagonal.",
                "Fianchettoing the bishop to aim at White's kingside.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Meran Main Line: 6.Bd3 dxc4 7.Bxc4 b5",
                    "subtitle": "Dynamic queenside expansion with ...b5, ...Bb7, and ...c5",
                    "moves_san": ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6", "e3", "Nbd7", "Bd3", "dxc4", "Bxc4", "b5", "Bd3", "Bb7"],
                },
                {
                    "id": "botvinnik",
                    "title": "Botvinnik System: 5.Bg5 dxc4 6.e4",
                    "subtitle": "One of the sharpest tactical battlegrounds in all of chess theory",
                    "moves_san": ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6", "Bg5", "dxc4", "e4", "b5", "e5", "h6"],
                },
                {
                    "id": "moscow",
                    "title": "Moscow Variation: 5.Bg5 h6 6.Bh4",
                    "subtitle": "Positional gambit struggle fighting for dark-square control",
                    "moves_san": ["d4", "d5", "c4", "c6", "Nf3", "Nf6", "Nc3", "e6", "Bg5", "h6", "Bxf6", "Qxf6", "e3", "Nd7"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "french-winawer",
            "name": "French Defense: Winawer Variation",
            "eco": "C15",
            "category": "King's Pawn • Counterattacking",
            "player_color": "b",
            "recommended_persona": "fischer",
            "difficulty": "Intermediate",
            "description": "Black invites White to advance e5, pins the c3-knight with ...Bb4, and immediately strikes at the base of White's pawn chain with ...c5.",
            "strategic_plans": {
                "white_plan": "Use the bishop pair and kingside space (Qg4, h4, Bd3) to launch a devastating attack on Black's g7-square and kingside.",
                "black_plan": "Shatter White's queenside pawn structure with ...Bxc3+, pressure the doubled c-pawns and d4 base with ...c5, ...Qa5, and ...Nbc6.",
                "key_squares": "d4, e5, c4, g7, a4",
                "pawn_breaks": "White: f2-f4-f5, h2-h4-h5 | Black: ...c7-c5, ...f7-f6",
            },
            "moves_san": ["e4", "e6", "d4", "d5", "Nc3", "Bb4", "e5", "c5", "a3", "Bxc3+", "bxc3", "Ne7"],
            "notes": [
                "White takes the center.",
                "The French Defense: preparing ...d5.",
                "Establishing the two-pawn center.",
                "Challenging e4 immediately.",
                "Defending e4.",
                "The Winawer Pin: pinning the defender of e4.",
                "White gains space and closes the center.",
                "Striking at the d4 base of White's pawn chain.",
                "Forcing the bishop to make a decision.",
                "Doubling White's queenside pawns.",
                "White gains the bishop pair and strong central pawns.",
                "Developing the knight toward f5 or c6.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Winawer Main Line: 4.e5 c5 5.a3 Bxc3+",
                    "subtitle": "Asymmetrical clash between White's bishop pair and Black's structure",
                    "moves_san": ["e4", "e6", "d4", "d5", "Nc3", "Bb4", "e5", "c5", "a3", "Bxc3+", "bxc3", "Ne7"],
                },
                {
                    "id": "poisoned-pawn",
                    "title": "Winawer Poisoned Pawn: 7.Qg4 Qc7",
                    "subtitle": "Extreme tactical chaos as both queens raid the opponent's flank",
                    "moves_san": ["e4", "e6", "d4", "d5", "Nc3", "Bb4", "e5", "c5", "a3", "Bxc3+", "bxc3", "Ne7", "Qg4", "Qc7"],
                },
                {
                    "id": "classical",
                    "title": "Classical Steinitz: 3...Nf6 4.e5 Nfd7",
                    "subtitle": "Solid knight retreat preparing ...c5 and ...f6 counterplay",
                    "moves_san": ["e4", "e6", "d4", "d5", "Nc3", "Nf6", "e5", "Nfd7", "f4", "c5", "Nf3", "Nc6"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "caro-kann-classical",
            "name": "Caro-Kann Defense: Classical Variation",
            "eco": "B18",
            "category": "King's Pawn • Solid & Positional",
            "player_color": "b",
            "recommended_persona": "carlsen",
            "difficulty": "Beginner",
            "description": "Ultra-solid defense where Black challenges e4 with ...d5 while keeping the light-squared bishop's diagonal open for ...Bf5.",
            "strategic_plans": {
                "white_plan": "Gain kingside space with h4-h5, centralize pieces on d4 and e5, and castle queenside or kingside with an initiative.",
                "black_plan": "Develop the light-squared bishop outside the pawn chain (...Bf5-Bg6), trade dark-squared bishops with ...Bd6, and strike with ...c5.",
                "key_squares": "e4, f5, d5, c5, h7",
                "pawn_breaks": "White: d4-d5, f2-f4 | Black: ...c6-c5, ...e6-e5",
            },
            "moves_san": ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6"],
            "notes": [
                "King's pawn advance.",
                "The Caro-Kann: preparing ...d5.",
                "Occupying the center.",
                "Striking at e4.",
                "Protecting e4.",
                "Releasing central tension.",
                "Centralized knight on e4.",
                "Developing the light-squared bishop outside the pawn chain!",
                "Attacking the bishop with tempo.",
                "Tucking the bishop back on the strong h7-b1 diagonal.",
                "Threatening to trap the bishop with h5.",
                "Creating a safe retreat square on h7.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Classical Capablanca: 4...Bf5",
                    "subtitle": "Harmonic bishop development outside the pawn chain",
                    "moves_san": ["e4", "c6", "d4", "d5", "Nc3", "dxe4", "Nxe4", "Bf5", "Ng3", "Bg6", "h4", "h6"],
                },
                {
                    "id": "advance",
                    "title": "Advance Variation: 3.e5 Bf5",
                    "subtitle": "Modern space battle where Black attacks White's d4-e5 chain with ...c5",
                    "moves_san": ["e4", "c6", "d4", "d5", "e5", "Bf5", "Nf3", "e6", "Be2", "c5", "Be3", "Qb6"],
                },
                {
                    "id": "panov",
                    "title": "Panov-Botvinnik Attack: 3.exd5 cxd5 4.c4",
                    "subtitle": "Active isolated queen's pawn (IQP) play with open files",
                    "moves_san": ["e4", "c6", "d4", "d5", "exd5", "cxd5", "c4", "Nf6", "Nc3", "e6", "Nf3", "Be7"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "kings-indian-mar-del-plata",
            "name": "King's Indian Defense: Mar del Plata",
            "eco": "E97",
            "category": "Queen's Pawn • Kingside Attack",
            "player_color": "b",
            "recommended_persona": "nakamura",
            "difficulty": "Advanced",
            "description": "Hypermodern counterattack: allow White the center, lock it with ...e5 and d5, and launch a direct ...f5 pawn storm against White's king.",
            "strategic_plans": {
                "white_plan": "Break through on the queenside with b4, c4-c5, and Rc1 to invade along the c-file before Black's kingside attack arrives.",
                "black_plan": "Lock the center, reroute the f6-knight (...Ne8/...Nd7), push ...f5-...f4-...g5-...h5, and sacrifice on h3 or f4 for checkmate.",
                "key_squares": "c5, d5, e5, f4, g4",
                "pawn_breaks": "White: c4-c5, b2-b4 | Black: ...f7-f5-f4, ...g6-g5",
            },
            "moves_san": ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6", "d5", "Ne7"],
            "notes": [
                "Queen's pawn opening.",
                "Preventing e4.",
                "Grabbing queenside space.",
                "Preparing the kingside fianchetto.",
                "Preparing e4.",
                "Fianchettoing the dark-squared bishop.",
                "Building a big center.",
                "Preparing ...e5.",
                "Developing the kingside knight.",
                "Castling kingside.",
                "Developing the bishop.",
                "Challenging the center.",
                "Castling.",
                "Pressuring d4 to provoke d5.",
                "Locking the center.",
                "Rerouting the knight to clear the f-pawn for ...f5!",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Mar del Plata Attack: 7.O-O Nc6 8.d5 Ne7",
                    "subtitle": "Opposite-wing race between White's c5 break and Black's ...f5 storm",
                    "moves_san": ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "Nf3", "O-O", "Be2", "e5", "O-O", "Nc6", "d5", "Ne7"],
                },
                {
                    "id": "samisch",
                    "title": "Sämisch System: 5.f3 O-O 6.Be3",
                    "subtitle": "Rock-solid central fortification preparing Qd2 and g4",
                    "moves_san": ["d4", "Nf6", "c4", "g6", "Nc3", "Bg7", "e4", "d6", "f3", "O-O", "Be3", "e5", "Nge2", "c6"],
                },
                {
                    "id": "fianchetto",
                    "title": "Positional Fianchetto: 3.Nf3 Bg7 4.g3",
                    "subtitle": "Positional squeeze neutralizing Black's dark-squared bishop",
                    "moves_san": ["d4", "Nf6", "c4", "g6", "Nf3", "Bg7", "g3", "O-O", "Bg2", "d6", "O-O", "Nbd7"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "london-system",
            "name": "London System: Main Line",
            "eco": "D02",
            "category": "Queen's Pawn • Universal Setup",
            "player_color": "w",
            "recommended_persona": "carlsen",
            "difficulty": "Beginner",
            "description": "A reliable, universal system for White. Develop the dark-squared bishop to f4 before building an unshakeable pyramid with e3 and c3.",
            "strategic_plans": {
                "white_plan": "Plant a knight on the e5 outpost, support it with f4 and Ndf3, and build a kingside attack with Bd3 and Qe2/Qh5.",
                "black_plan": "Challenge the center early with ...c5 and ...Qb6, or trade off White's strong f4-bishop with ...Bd6.",
                "key_squares": "e5, f4, d4, b2, c5",
                "pawn_breaks": "White: e3-e4, g2-g4 | Black: ...c7-c5, ...e6-e5",
            },
            "moves_san": ["d4", "d5", "Bf4", "Nf6", "e3", "c5", "c3", "Nc6", "Nd2", "e6", "Ngf3", "Bd6"],
            "notes": [
                "Claiming d4.",
                "Symmetrical response.",
                "The London trademark: developing the bishop to f4 early.",
                "Developing the knight.",
                "Supporting d4 and opening the f1-bishop.",
                "Black challenges the center with ...c5.",
                "Completing the solid London pawn pyramid (c3-d4-e3).",
                "Adding pressure on d4.",
                "Supporting e4 and avoiding pins.",
                "Opening the dark-squared bishop.",
                "Controlling the critical e5-outpost.",
                "Challenging White's strong f4-bishop.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Classical Pyramid: 3.e3 c5 4.c3 Nc6",
                    "subtitle": "Universal London setup controlling e5 and d4",
                    "moves_san": ["d4", "d5", "Bf4", "Nf6", "e3", "c5", "c3", "Nc6", "Nd2", "e6", "Ngf3", "Bd6"],
                },
                {
                    "id": "jobava",
                    "title": "Jobava London: 2.Nc3 & 3.Bf4",
                    "subtitle": "Aggressive modern system threatening Nb5 and rapid e4 breaks",
                    "moves_san": ["d4", "Nf6", "Nc3", "d5", "Bf4", "e6", "e3", "Bb4", "Bd3", "c5", "dxc5", "Nc6"],
                },
                {
                    "id": "indian-setup",
                    "title": "London vs King's Indian: 2...g6 3.Nc3",
                    "subtitle": "Aggressive h4-h5 kingside battery against Black's fianchetto",
                    "moves_san": ["d4", "Nf6", "Bf4", "g6", "Nc3", "Bg7", "e4", "d6", "Qd2", "O-O", "O-O-O", "c6"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "english-symmetrical",
            "name": "English Opening: Four Knights System",
            "eco": "A34",
            "category": "Flank Opening • Flexible Strategy",
            "player_color": "w",
            "recommended_persona": "carlsen",
            "difficulty": "Intermediate",
            "description": "White fights for d5 from the flank with 1.c4, combining hypermodern fianchetto pressure with central flexibility.",
            "strategic_plans": {
                "white_plan": "Use the g2-bishop to pressure the long a8-h1 diagonal, expand on the queenside with a3-b4, or break in the center with d4.",
                "black_plan": "Contest d4 and d5 equally, use the c-file, or play ...e5 to establish a Botvinnik-style central clamp.",
                "key_squares": "d5, d4, e4, c4, b5",
                "pawn_breaks": "White: b2-b4, d2-d4, e2-e3-d4 | Black: ...d7-d5, ...b7-b5",
            },
            "moves_san": ["c4", "c5", "Nc3", "Nc6", "Nf3", "Nf6", "g3", "g6", "Bg2", "Bg7", "O-O", "O-O"],
            "notes": [
                "The English Opening: controlling d5 from the flank.",
                "Symmetrical English response.",
                "Developing and increasing control over d5 and e4.",
                "Mirroring knight development.",
                "Developing the kingside knight.",
                "Four Knights English reached.",
                "Preparing to fianchetto the light-squared bishop.",
                "Black also fianchettoes.",
                "Putting long-diagonal pressure on d5 and c6.",
                "Matching on the long diagonal.",
                "Castling kingside.",
                "Both sides complete development with rich strategic play ahead.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Symmetrical Fianchetto: 4.g3 g6 5.Bg2 Bg7",
                    "subtitle": "Long-diagonal positional battle with flexible pawn breaks",
                    "moves_san": ["c4", "c5", "Nc3", "Nc6", "Nf3", "Nf6", "g3", "g6", "Bg2", "Bg7", "O-O", "O-O"],
                },
                {
                    "id": "reversed-sicilian",
                    "title": "Reversed Sicilian: 1.c4 e5 2.Nc3 Nf6",
                    "subtitle": "White plays a Sicilian Dragon with an extra tempo",
                    "moves_san": ["c4", "e5", "Nc3", "Nf6", "Nf3", "Nc6", "g3", "d5", "cxd5", "Nxd5", "Bg2", "Nb6"],
                },
                {
                    "id": "botvinnik-system",
                    "title": "Botvinnik English Clamp: c4-Nc3-g3-e4",
                    "subtitle": "Powerful central clamp on d5 followed by d3 and f4",
                    "moves_san": ["c4", "e5", "Nc3", "Nc6", "g3", "g6", "Bg2", "Bg7", "e4", "d6", "Nge2", "Nge7"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
        {
            "opening_id": "scandinavian-modern",
            "name": "Scandinavian Defense: Classical Line",
            "eco": "B01",
            "category": "King's Pawn • Direct Challenge",
            "player_color": "b",
            "recommended_persona": "nakamura",
            "difficulty": "Beginner",
            "description": "Black immediately challenges White's e4-pawn on move 1, creating an asymmetrical structure with rapid piece development.",
            "strategic_plans": {
                "white_plan": "Use the extra central space (d4) and tempo gained on Black's queen to castle queenside or kingside and launch an attack.",
                "black_plan": "Develop the light-squared bishop to f5/g4 before playing ...e6, tuck the queen safely on c7 or a5, and pressure d4.",
                "key_squares": "d5, a5, d4, f5, c7",
                "pawn_breaks": "White: d4-d5, g2-g4 | Black: ...c6-c5, ...e6-e5",
            },
            "moves_san": ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "Bf5", "Bc4", "e6"],
            "notes": [
                "King's pawn opening.",
                "The Scandinavian Defense: striking at e4 on move 1.",
                "White captures the pawn.",
                "Recapturing with the queen.",
                "Developing with tempo against the queen.",
                "The classical retreat square, eyeing the a5-e1 diagonal.",
                "Taking central space.",
                "Developing and controlling e4.",
                "Completing knight development.",
                "Developing the light-squared bishop before playing ...e6.",
                "Active bishop placement targeting f7.",
                "Closing the pawn chain and preparing ...c6 and castling.",
            ],
            "variations_spec": [
                {
                    "id": "main",
                    "title": "Classical 3...Qa5 Line",
                    "subtitle": "Active queen placement with ...Bf5 and rock-solid ...c6/...e6",
                    "moves_san": ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qa5", "d4", "Nf6", "Nf3", "Bf5", "Bc4", "e6"],
                },
                {
                    "id": "qd6-gubinsky",
                    "title": "Modern 3...Qd6 Bronstein-Larsen",
                    "subtitle": "Flexible modern setup keeping the queen centralized ahead of ...c6",
                    "moves_san": ["e4", "d5", "exd5", "Qxd5", "Nc3", "Qd6", "d4", "Nf6", "Nf3", "c6", "Bc4", "Bf5"],
                },
                {
                    "id": "modern-nf6",
                    "title": "Modern Marshall Variation: 2...Nf6",
                    "subtitle": "Dynamic piece play recovering the d5-pawn with the knight",
                    "moves_san": ["e4", "d5", "exd5", "Nf6", "d4", "Nxd5", "Nf3", "Bg4", "Be2", "e6", "O-O", "Be7"],
                },
            ],
            "srs": {"ef": 2.5, "repetitions": 0, "interval_days": 0.0, "last_q": 0, "status": ""},
        },
    ]

    enriched = []
    for spec in repertoire_specs:
        nodes, target_fen = _build_variation_nodes(spec["moves_san"], spec["notes"])
        variations_built = []
        for v_idx, v in enumerate(spec.get("variations_spec", [])):
            v_notes = spec["notes"] if v_idx == 0 else [
                f"Move {i // 2 + 1}{'.' if i % 2 == 0 else '...'} {m}: Key theoretical move in the {v['title']}."
                for i, m in enumerate(v["moves_san"])
            ]
            v_nodes, v_fen = _build_variation_nodes(v["moves_san"], v_notes)
            variations_built.append({
                "id": v["id"],
                "title": v["title"],
                "subtitle": v["subtitle"],
                "moves_san": v["moves_san"],
                "nodes": v_nodes,
                "target_fen": v_fen,
                "total_plies": len(v_nodes),
            })

        enriched.append({
            **spec,
            "moves": nodes,
            "nodes": nodes,
            "variations": variations_built,
            "target_fen": target_fen,
            "total_plies": len(nodes),
        })
    return enriched
