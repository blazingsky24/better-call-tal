import mongoose from 'mongoose';

const OpeningSchema = new mongoose.Schema(
  {
    opening_id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    eco: { type: String, required: true },
    category: { type: String },
    player_color: { type: String, enum: ['w', 'b'], default: 'w' },
    recommended_persona: { type: String, default: 'tal' },
    difficulty: { type: String, default: 'Intermediate' },
    description: { type: String },
    strategic_plans: { type: mongoose.Schema.Types.Mixed, default: {} },
    moves_san: { type: [String], default: [] },
    nodes: { type: [mongoose.Schema.Types.Mixed], default: [] },
    dag_branches: { type: [mongoose.Schema.Types.Mixed], default: [] },
    variations: { type: [mongoose.Schema.Types.Mixed], default: [] },
    target_fen: { type: String, required: true },
    total_plies: { type: Number, default: 0 },
    srs: {
      ef: { type: Number, default: 2.5 },
      repetitions: { type: Number, default: 0 },
      interval_days: { type: Number, default: 1.0 },
      last_q: { type: Number, default: 5 },
      next_review_at: { type: String },
      last_reviewed_at: { type: String },
      status: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Opening', OpeningSchema);
