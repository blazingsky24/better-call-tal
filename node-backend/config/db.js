import mongoose from 'mongoose';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import Game from '../models/Game.js';
import Review from '../models/Review.js';
import Opening from '../models/Opening.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SEED_PATH = path.resolve(__dirname, '../../backend/data/desperado_db.json');

export const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/desperado_chess';
export let isMongoConnected = false;

export function loadLocalStore() {
  try {
    if (fs.existsSync(SEED_PATH)) {
      return JSON.parse(fs.readFileSync(SEED_PATH, 'utf-8'));
    }
  } catch (err) {
    console.warn('Could not read local store:', err.message);
  }
  return { users: {}, games: [], reviews: {}, openings_tree: [] };
}

export function saveLocalStore(store) {
  try {
    fs.mkdirSync(path.dirname(SEED_PATH), { recursive: true });
    fs.writeFileSync(SEED_PATH, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Could not write local store:', err.message);
  }
}

export async function connectMongoDB() {
  try {
    await mongoose.connect(MONGO_URI, {
      serverSelectionTimeoutMS: 2000,
      connectTimeoutMS: 2000,
    });
    isMongoConnected = true;
    console.log(`Connected to MongoDB via Mongoose: ${MONGO_URI}`);
    await syncOpeningsAndCleanFakeGames();
  } catch (err) {
    isMongoConnected = false;
    console.log(`MongoDB service not running at ${MONGO_URI} — using local JSON store.`);
  }
}

async function syncOpeningsAndCleanFakeGames() {
  if (!isMongoConnected) return;
  try {
    await Game.deleteMany({
      $or: [
        { game_id: { $in: ['game_tal_showcase_01', 'game_fischer_precision_02', 'game_meran_sparring_03'] } },
        { white_player: '?' },
      ],
    });
    await Review.deleteMany({
      game_id: { $in: ['game_tal_showcase_01', 'game_fischer_precision_02', 'game_meran_sparring_03'] },
    });

    const store = loadLocalStore();
    const validIds = (store.openings_tree || []).map((o) => o.opening_id);
    if (validIds.length > 0) {
      await Opening.deleteMany({ opening_id: { $nin: validIds } });
    }
    for (const op of store.openings_tree || []) {
      await Opening.findOneAndUpdate(
        { opening_id: op.opening_id },
        { $set: op },
        { upsert: true }
      );
    }
    for (const [gid, rev] of Object.entries(store.reviews || {})) {
      await Review.findOneAndUpdate(
        { game_id: gid },
        { $set: rev },
        { upsert: true }
      );
    }
    for (const [uid, udoc] of Object.entries(store.users || {})) {
      await User.findOneAndUpdate(
        { user_id: uid },
        { $set: udoc },
        { upsert: true }
      );
    }
  } catch (err) {
    console.warn('MongoDB sync warning:', err.message);
  }
}
