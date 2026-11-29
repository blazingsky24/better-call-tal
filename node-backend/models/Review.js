import mongoose from 'mongoose';

const ReviewSchema = new mongoose.Schema(
  {
    game_id: { type: String, required: true, unique: true, index: true },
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
    phase_stats: { type: mongoose.Schema.Types.Mixed, default: {} },
    classification_counts: { type: mongoose.Schema.Types.Mixed, default: {} },
    coach_highlights: { type: [mongoose.Schema.Types.Mixed], default: [] },
    plies: { type: [mongoose.Schema.Types.Mixed], default: [] },
    math_metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    analysis_ms: { type: Number, default: 0 },
    created_at: { type: String, default: () => new Date().toISOString() },
  },
  { timestamps: true }
);

export default mongoose.model('Review', ReviewSchema);
