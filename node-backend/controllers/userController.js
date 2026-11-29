import crypto from 'crypto';
import User from '../models/User.js';
import Game from '../models/Game.js';
import Opening from '../models/Opening.js';
import Review from '../models/Review.js';
import { isMongoConnected, loadLocalStore, saveLocalStore, MONGO_URI } from '../config/db.js';

export async function registerUser(req, res) {
  try {
    const { username, email = '', password } = req.body;
    if (!username?.trim() || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (isMongoConnected) {
      const existing = await User.findOne({
        username: { $regex: new RegExp(`^${cleanUsername}$`, 'i') },
      }).lean();
      if (existing) {
        return res.status(400).json({ error: 'Username is already taken' });
      }
    }

    const userId = `user_${crypto.randomBytes(4).toString('hex')}`;
    const userDoc = {
      user_id: userId,
      username: cleanUsername,
      email: cleanEmail,
      password,
      avatar: '',
      country: 'India',
      bio: '',
      rating: 1200,
      puzzle_rating: 1200,
      puzzles_solved: 0,
    };

    if (isMongoConnected) {
      await User.create(userDoc);
    }

    const store = loadLocalStore();
    store.users = store.users || {};
    store.users[userId] = userDoc;
    saveLocalStore(store);

    const { password: _, ...safeUser } = userDoc;
    return res.json({ user: safeUser });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function loginUser(req, res) {
  try {
    const { username, password } = req.body;
    if (!username?.trim() || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }
    const clean = username.trim();

    if (isMongoConnected) {
      const found = await User.findOne(
        {
          $or: [
            { username: { $regex: new RegExp(`^${clean}$`, 'i') } },
            { email: clean.toLowerCase() },
          ],
        },
        { _id: 0, __v: 0 }
      ).lean();

      if (found && found.password === password) {
        const { password: _, ...safeUser } = found;
        return res.json({ user: safeUser });
      }
    }

    const store = loadLocalStore();
    for (const u of Object.values(store.users || {})) {
      if (
        (u.username?.toLowerCase() === clean.toLowerCase() ||
          u.email?.toLowerCase() === clean.toLowerCase()) &&
        u.password === password
      ) {
        const { password: _, ...safeUser } = u;
        return res.json({ user: safeUser });
      }
    }

    return res.status(401).json({ error: 'Invalid username or password' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function updateUserProfile(req, res) {
  try {
    const { user_id, username, email, avatar, country, bio } = req.body;
    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    const store = loadLocalStore();
    store.users = store.users || {};
    let existing = store.users[user_id];

    if (isMongoConnected) {
      const dbUser = await User.findOne({ user_id }, { _id: 0, __v: 0 }).lean();
      if (dbUser) existing = dbUser;
    }

    if (!existing) {
      return res.status(404).json({ error: 'User account not found' });
    }

    if (username !== undefined && username.trim()) {
      const cleanName = username.trim();
      if (isMongoConnected) {
        const clash = await User.findOne({
          user_id: { $ne: user_id },
          username: { $regex: new RegExp(`^${cleanName}$`, 'i') },
        }).lean();
        if (clash) {
          return res.status(400).json({ error: 'Username is already taken by another player' });
        }
      }
      existing.username = cleanName;
    }

    if (email !== undefined) existing.email = email.trim().toLowerCase();
    if (avatar !== undefined) existing.avatar = avatar;
    if (country !== undefined) existing.country = country.trim();
    if (bio !== undefined) existing.bio = bio.trim();

    if (isMongoConnected) {
      await User.findOneAndUpdate({ user_id }, { $set: existing }, { upsert: true });
    }

    store.users[user_id] = existing;
    saveLocalStore(store);

    const { password: _, ...safeUser } = existing;
    return res.json({ user: safeUser });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function changeUserPassword(req, res) {
  try {
    const { user_id, old_password, new_password } = req.body;
    if (!user_id || !old_password || !new_password) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }
    if (new_password.length < 4) {
      return res.status(400).json({ error: 'New password must be at least 4 characters' });
    }

    const store = loadLocalStore();
    store.users = store.users || {};
    let existing = store.users[user_id];

    if (isMongoConnected) {
      const dbUser = await User.findOne({ user_id }, { _id: 0, __v: 0 }).lean();
      if (dbUser) existing = dbUser;
    }

    if (!existing) {
      return res.status(404).json({ error: 'User account not found' });
    }

    if (existing.password !== old_password) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    existing.password = new_password;

    if (isMongoConnected) {
      await User.findOneAndUpdate({ user_id }, { $set: { password: new_password } });
    }

    store.users[user_id] = existing;
    saveLocalStore(store);

    return res.json({ message: 'Password updated successfully' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function getUserProfile(req, res) {
  try {
    const userId = req.query.user_id || 'guest';
    const store = loadLocalStore();
    let user = store.users?.[userId] || {
      user_id: userId,
      username: 'Guest',
      avatar: '',
      country: 'India',
      bio: '',
      rating: 1200,
      puzzle_rating: 1200,
    };
    let games = (store.games || []).filter((g) => g.user_id === userId);
    let openings = store.openings_tree || [];

    if (isMongoConnected) {
      const dbUser = await User.findOne({ user_id: userId }, { _id: 0, __v: 0, password: 0 }).lean();
      if (dbUser) user = dbUser;
      games = await Game.find({ user_id: userId }, { _id: 0, __v: 0 })
        .sort({ created_at: -1 })
        .limit(30)
        .lean();
      openings = await Opening.find({}, { _id: 0, __v: 0 }).lean();
    }

    const avgAcc = games.length
      ? Number(
          (
            games.reduce((acc, g) => {
              const isBlack =
                g.black_player?.toLowerCase() === user.username?.toLowerCase() ||
                g.black_player === 'You';
              return acc + Number(isBlack ? g.black_accuracy : g.white_accuracy || 0);
            }, 0) / games.length
          ).toFixed(1)
        )
      : 0;

    const masteredCount = openings.filter((o) => o.srs?.status === 'Mastered').length;

    const { password: _, ...safeUser } = user;
    return res.json({
      profile: {
        ...safeUser,
        stats: {
          total_games: games.length,
          average_accuracy: avgAcc,
          openings_mastered: masteredCount,
          openings_total: openings.length,
        },
        recent_games: games.slice(0, 10),
      },
      db_status: await buildDbStatus(),
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function getSystemHealth(req, res) {
  try {
    const dbStatus = await buildDbStatus();
    return res.json({
      status: 'online',
      database: dbStatus,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

async function buildDbStatus() {
  if (isMongoConnected) {
    const [u, g, r, o] = await Promise.all([
      User.countDocuments(),
      Game.countDocuments(),
      Review.countDocuments(),
      Opening.countDocuments(),
    ]);
    return {
      engine: 'MongoDB Connected (desperado_chess)',
      mongo_connected: true,
      mongo_uri: MONGO_URI,
      collections: { users: u, games: g, reviews: r, openings_tree: o },
    };
  }
  const store = loadLocalStore();
  return {
    engine: 'Local Document Store',
    mongo_connected: false,
    mongo_uri: MONGO_URI,
    collections: {
      users: Object.keys(store.users || {}).length,
      games: (store.games || []).length,
      reviews: Object.keys(store.reviews || {}).length,
      openings_tree: (store.openings_tree || []).length,
    },
  };
}
