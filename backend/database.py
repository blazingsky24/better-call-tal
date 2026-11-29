import json
import os
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional

try:
    from pymongo import MongoClient, DESCENDING
    PYMONGO_AVAILABLE = True
except ImportError:
    PYMONGO_AVAILABLE = False

from backend.services.srs_service import get_seed_openings_dag
from backend.services.review_service import review_service

DATA_DIR = Path(__file__).parent / "data"
FALLBACK_FILE = DATA_DIR / "desperado_db.json"
MONGO_URI = os.environ.get("MONGO_URI", "mongodb://127.0.0.1:27017")
MONGO_DB_NAME = os.environ.get("MONGO_DB_NAME", "desperado_chess")


class DatabaseManager:
    def __init__(self):
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        self.mongo_client: Optional[Any] = None
        self.mongo_db: Optional[Any] = None
        self.mongo_connected: bool = False
        self.store: Dict[str, Any] = {
            "users": {},
            "games": [],
            "reviews": {},
            "openings_tree": [],
        }
        self._init_storage()

    def _try_connect_mongo(self) -> bool:
        if not PYMONGO_AVAILABLE:
            return False
        try:
            client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=800, connectTimeoutMS=800)
            client.admin.command("ping")
            self.mongo_client = client
            self.mongo_db = client[MONGO_DB_NAME]
            self.mongo_connected = True
            return True
        except Exception:
            self.mongo_connected = False
            return False

    def _init_storage(self):
        if FALLBACK_FILE.exists():
            try:
                with open(FALLBACK_FILE, "r", encoding="utf-8") as f:
                    loaded = json.load(f)
                    if isinstance(loaded, dict):
                        self.store["users"] = loaded.get("users", {})
                        self.store["games"] = loaded.get("games", [])
                        self.store["reviews"] = loaded.get("reviews", {})
                        self.store["openings_tree"] = loaded.get("openings_tree", [])
            except Exception:
                pass

        for udoc in self.store["users"].values():
            if not udoc.get("country"):
                udoc["country"] = "India"

        seed_ops = get_seed_openings_dag()
        existing_srs = {
            o.get("opening_id"): o.get("srs", {})
            for o in self.store.get("openings_tree", [])
            if isinstance(o, dict) and o.get("opening_id")
        }
        for op in seed_ops:
            prev_srs = existing_srs.get(op["opening_id"])
            if prev_srs:
                if prev_srs.get("status") in ("Ready", "Needs Review") and prev_srs.get("repetitions", 0) <= 1:
                    prev_srs["status"] = ""
                op["srs"] = prev_srs
        self.store["openings_tree"] = seed_ops
        self._save_local()

        if self._try_connect_mongo():
            self._sync_to_mongo()

    def _save_local(self):
        try:
            with open(FALLBACK_FILE, "w", encoding="utf-8") as f:
                json.dump(self.store, f, indent=2)
        except Exception as e:
            print(f"Warning: could not write local DB cache: {e}")

    def _sync_to_mongo(self):
        if not self.mongo_connected or self.mongo_db is None:
            return
        try:
            for uid, udoc in self.store["users"].items():
                self.mongo_db.users.update_one({"user_id": uid}, {"$set": udoc}, upsert=True)
            seed_ids = [o["opening_id"] for o in self.store["openings_tree"]]
            self.mongo_db.openings_tree.delete_many({"opening_id": {"$nin": seed_ids}})
            for odoc in self.store["openings_tree"]:
                self.mongo_db.openings_tree.update_one({"opening_id": odoc["opening_id"]}, {"$set": odoc}, upsert=True)
        except Exception:
            self.mongo_connected = False

    def get_db_status(self) -> Dict[str, Any]:
        if not self.mongo_connected:
            if self._try_connect_mongo():
                self._sync_to_mongo()
        return {
            "engine": "MongoDB (desperado_chess)" if self.mongo_connected else "Local JSON Store",
            "mongo_connected": self.mongo_connected,
            "mongo_uri": f"{MONGO_URI}/{MONGO_DB_NAME}",
            "database_name": MONGO_DB_NAME,
            "collections": {
                "users": len(self.store.get("users", {})),
                "games": len(self.store.get("games", [])),
                "reviews": len(self.store.get("reviews", {})),
                "openings_tree": len(self.store.get("openings_tree", [])),
            },
        }

    def register_user(self, username: str, email: str, password: str) -> Dict[str, Any]:
        clean_user = username.strip()
        clean_email = email.strip().lower()
        for u in self.store["users"].values():
            if u.get("username", "").lower() == clean_user.lower():
                raise ValueError("Username already exists")

        user_id = f"user_{uuid.uuid4().hex[:8]}"
        user_doc = {
            "user_id": user_id,
            "username": clean_user,
            "email": clean_email,
            "password": password,
            "avatar": "",
            "country": "India",
            "bio": "",
            "rating": 1200,
            "puzzle_rating": 1200,
            "puzzles_solved": 0,
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        self.store["users"][user_id] = user_doc
        self._save_local()
        if self.mongo_connected and self.mongo_db is not None:
            try:
                self.mongo_db.users.update_one({"user_id": user_id}, {"$set": user_doc}, upsert=True)
            except Exception:
                pass
        safe_doc = {k: v for k, v in user_doc.items() if k != "password"}
        return safe_doc

    def login_user(self, username: str, password: str) -> Dict[str, Any]:
        clean_user = username.strip().lower()
        if self.mongo_connected and self.mongo_db is not None:
            try:
                found = self.mongo_db.users.find_one(
                    {"$or": [{"username": username.strip()}, {"email": clean_user}]},
                    {"_id": 0},
                )
                if found and found.get("password") == password:
                    self.store["users"][found["user_id"]] = found
                    return {k: v for k, v in found.items() if k != "password"}
            except Exception:
                pass

        for u in self.store["users"].values():
            if (u.get("username", "").lower() == clean_user or u.get("email", "").lower() == clean_user) and u.get("password") == password:
                return {k: v for k, v in u.items() if k != "password"}

        raise ValueError("Invalid username or password")

    def update_user_profile(
        self,
        user_id: str,
        username: Optional[str] = None,
        email: Optional[str] = None,
        avatar: Optional[str] = None,
        country: Optional[str] = None,
        bio: Optional[str] = None,
    ) -> Dict[str, Any]:
        user = self.store["users"].get(user_id)
        if not user and self.mongo_connected and self.mongo_db is not None:
            try:
                user = self.mongo_db.users.find_one({"user_id": user_id}, {"_id": 0})
            except Exception:
                pass
        if not user:
            raise ValueError("User account not found")

        if username is not None and username.strip():
            new_uname = username.strip()
            for uid, u in self.store["users"].items():
                if uid != user_id and u.get("username", "").lower() == new_uname.lower():
                    raise ValueError("Username is already taken by another player")
            user["username"] = new_uname
        if email is not None:
            user["email"] = email.strip().lower()
        if avatar is not None:
            user["avatar"] = avatar
        if country is not None:
            user["country"] = country.strip()
        if bio is not None:
            user["bio"] = bio.strip()

        self.store["users"][user_id] = user
        self._save_local()
        if self.mongo_connected and self.mongo_db is not None:
            try:
                self.mongo_db.users.update_one({"user_id": user_id}, {"$set": user}, upsert=True)
            except Exception:
                pass
        return {k: v for k, v in user.items() if k != "password"}

    def change_user_password(
        self,
        user_id: str,
        old_password: str,
        new_password: str,
    ) -> Dict[str, Any]:
        user = self.store["users"].get(user_id)
        if not user and self.mongo_connected and self.mongo_db is not None:
            try:
                user = self.mongo_db.users.find_one({"user_id": user_id}, {"_id": 0})
            except Exception:
                pass
        if not user:
            raise ValueError("User account not found")

        if user.get("password") != old_password:
            raise ValueError("Current password is incorrect")
        if not new_password or len(new_password) < 4:
            raise ValueError("New password must be at least 4 characters")

        user["password"] = new_password
        self.store["users"][user_id] = user
        self._save_local()
        if self.mongo_connected and self.mongo_db is not None:
            try:
                self.mongo_db.users.update_one({"user_id": user_id}, {"$set": {"password": new_password}})
            except Exception:
                pass
        return {"message": "Password updated successfully"}

    def get_user_profile(self, user_id: str = "guest") -> Dict[str, Any]:
        user = self.store["users"].get(user_id) or {
            "user_id": user_id,
            "username": "Guest Player",
            "country": "India",
            "rating": 1200,
            "puzzle_rating": 1200,
        }
        games = self.list_games(limit=50, user_id=user_id)
        avg_acc = 0.0
        if games:
            accs = [float(g.get("white_accuracy", 0.0)) for g in games]
            avg_acc = round(sum(accs) / len(accs), 1)

        openings = self.list_openings()
        mastered_count = sum(1 for o in openings if o.get("srs", {}).get("status") == "Mastered")

        safe_user = {k: v for k, v in user.items() if k != "password"}
        return {
            **safe_user,
            "stats": {
                "total_games": len(games),
                "average_accuracy": avg_acc,
                "openings_mastered": mastered_count,
                "openings_total": len(openings),
            },
            "recent_games": games[:10],
        }

    def list_games(self, limit: int = 30, user_id: Optional[str] = None) -> List[Dict[str, Any]]:
        if self.mongo_connected and self.mongo_db is not None:
            try:
                query = {"user_id": user_id} if user_id else {}
                cursor = self.mongo_db.games.find(query, {"_id": 0}).sort("created_at", DESCENDING).limit(limit)
                return list(cursor)
            except Exception:
                self.mongo_connected = False
        all_games = self.store.get("games", [])
        if user_id:
            all_games = [g for g in all_games if g.get("user_id") == user_id]
        games = sorted(all_games, key=lambda x: x.get("created_at", ""), reverse=True)
        return games[:limit]

    def get_review(self, game_id: str) -> Optional[Dict[str, Any]]:
        doc = None
        if self.mongo_connected and self.mongo_db is not None:
            try:
                doc = self.mongo_db.reviews.find_one({"game_id": game_id}, {"_id": 0})
            except Exception:
                self.mongo_connected = False
        if not doc:
            doc = self.store.get("reviews", {}).get(game_id)
        if doc and doc.get("pgn") and doc.get("review_version") != 2:
            try:
                reanalyzed = review_service.analyze_pgn_game(
                    pgn_text=doc["pgn"],
                    white_player=doc.get("white_player", "White"),
                    black_player=doc.get("black_player", "Black"),
                    persona=doc.get("persona", "tal"),
                )
                doc = {
                    **doc,
                    **reanalyzed,
                    "opening_name": doc.get("opening_name") or reanalyzed.get("opening_name", "Chess Match"),
                    "result": doc.get("result") or reanalyzed.get("result", "*"),
                }
                self.store["reviews"][game_id] = doc
                for g in self.store.get("games", []):
                    if g.get("game_id") == game_id:
                        g["total_plies"] = doc["total_plies"]
                        g["white_accuracy"] = doc["white_accuracy"]
                        g["black_accuracy"] = doc["black_accuracy"]
                        g["white_game_rating"] = doc["white_game_rating"]
                        g["black_game_rating"] = doc["black_game_rating"]
                        break
                self._save_local()
                if self.mongo_connected and self.mongo_db is not None:
                    self.mongo_db.reviews.update_one({"game_id": game_id}, {"$set": doc}, upsert=True)
            except Exception:
                pass
        return doc

    def save_game_and_review(
        self,
        pgn_text: str,
        white_player: str = "White",
        black_player: str = "Black",
        persona: str = "tal",
        result: str = "*",
        opening_name: Optional[str] = None,
        user_id: str = "guest",
    ) -> Dict[str, Any]:
        game_id = f"game_{uuid.uuid4().hex[:10]}"
        now_iso = datetime.now(timezone.utc).isoformat()

        analysis = review_service.analyze_pgn_game(
            pgn_text=pgn_text,
            white_player=white_player,
            black_player=black_player,
            persona=persona,
        )

        final_result = result if result != "*" else analysis.get("result", "*")
        final_opening = opening_name or analysis.get("opening_name", "Chess Match")
        blunders_w = analysis["classification_counts"]["white"].get("Blunder", 0)
        blunders_b = analysis["classification_counts"]["black"].get("Blunder", 0)
        mistakes_w = analysis["classification_counts"]["white"].get("Mistake", 0)
        mistakes_b = analysis["classification_counts"]["black"].get("Mistake", 0)

        game_meta = {
            "game_id": game_id,
            "user_id": user_id,
            "white_player": analysis["white_player"],
            "black_player": analysis["black_player"],
            "persona": persona,
            "result": final_result,
            "opening_name": final_opening,
            "pgn": pgn_text,
            "total_plies": analysis["total_plies"],
            "white_accuracy": analysis["white_accuracy"],
            "black_accuracy": analysis["black_accuracy"],
            "white_game_rating": analysis.get("white_game_rating", 1200),
            "black_game_rating": analysis.get("black_game_rating", 1200),
            "blunders_count": blunders_w + blunders_b,
            "mistakes_count": mistakes_w + mistakes_b,
            "coach_insights_count": len(analysis["coach_highlights"]),
            "created_at": now_iso,
        }

        review_doc = {
            "game_id": game_id,
            "user_id": user_id,
            "pgn": pgn_text,
            "created_at": now_iso,
            **analysis,
            "opening_name": final_opening,
            "result": final_result,
        }

        self.store["games"].insert(0, game_meta)
        self.store["reviews"][game_id] = review_doc
        self._save_local()

        if self.mongo_connected and self.mongo_db is not None:
            try:
                self.mongo_db.games.update_one({"game_id": game_id}, {"$set": game_meta}, upsert=True)
                self.mongo_db.reviews.update_one({"game_id": game_id}, {"$set": review_doc}, upsert=True)
            except Exception:
                self.mongo_connected = False

        return {"game": game_meta, "review": review_doc}

    def list_openings(self) -> List[Dict[str, Any]]:
        if self.mongo_connected and self.mongo_db is not None:
            try:
                docs = list(self.mongo_db.openings_tree.find({}, {"_id": 0}))
                if len(docs) >= 12 and docs[0].get("variations"):
                    return docs
            except Exception:
                self.mongo_connected = False
        return self.store.get("openings_tree", [])

    def get_opening(self, opening_id: str) -> Optional[Dict[str, Any]]:
        for op in self.list_openings():
            if op.get("opening_id") == opening_id:
                return op
        return None

    def update_opening_srs(self, opening_id: str, srs_update: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        updated_doc = None
        for op in self.store.get("openings_tree", []):
            if op.get("opening_id") == opening_id:
                op["srs"] = {
                    "ef": srs_update["ef_new"],
                    "repetitions": srs_update["repetitions"],
                    "interval_days": srs_update["interval_days"],
                    "last_q": srs_update["quality_q"],
                    "next_review_at": srs_update["next_review_at"],
                    "last_reviewed_at": srs_update["last_reviewed_at"],
                    "status": srs_update["status"],
                }
                updated_doc = op
                break

        if updated_doc:
            self._save_local()
            if self.mongo_connected and self.mongo_db is not None:
                try:
                    self.mongo_db.openings_tree.update_one(
                        {"opening_id": opening_id},
                        {"$set": {"srs": updated_doc["srs"]}},
                        upsert=True,
                    )
                except Exception:
                    self.mongo_connected = False
        return updated_doc


db_manager = DatabaseManager()
