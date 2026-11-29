import mongoose from 'mongoose';

const GameSchema = new mongoose.Schema(
  {
    game_id: { type: String, required: true, unique: true, index: true },
    user_id: { type: String, default: 'default_user', index: true },
    white_player: { type: String, required: true },
    black_player: { type: String, required: true },
    persona: { type: String, default: 'tal' },
    result: { type: String, default: '*' },
    opening_name: { type: String, default: 'Tactical Match' },
    pgn: { type: String, required: true },
    total_plies: { type: Number, default: 0 },
    white_accuracy: { type: Number, default: 0 },
    black_accuracy: { type: Number, default: 0 },
    white_game_rating: { type: Number, default: 1200 },
    black_game_rating: { type: Number, default: 1200 },
    blunders_count: { type: Number, default: 0 },
    mistakes_count: { type: Number, default: 0 },
    coach_insights_count: { type: Number, default: 0 },
    created_at: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export default mongoose.model('Game', GameSchema);
