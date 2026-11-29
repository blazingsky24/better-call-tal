import mongoose from 'mongoose';

const UserSchema = new mongoose.Schema(
  {
    user_id: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, unique: true },
    email: { type: String, default: '' },
    password: { type: String, required: true },
    avatar: { type: String, default: '' },
    country: { type: String, default: 'India' },
    bio: { type: String, default: '' },
    rating: { type: Number, default: 1200 },
    puzzle_rating: { type: Number, default: 1200 },
    puzzles_solved: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('User', UserSchema);
