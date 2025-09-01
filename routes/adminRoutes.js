// routes/adminRoutes.js
import express from 'express';
import mongoose from 'mongoose';
import LoginAttempt from '../model/LoginAttempt.js'; // adjust path as needed

const router = express.Router();

/**
 * Helper: get User model if registered (optional)
 * If you have a User model file, register it and mongoose.model('User') will be available.
 */
const getUserModelIfExists = () => {
  if (mongoose.modelNames().includes('User')) {
    return mongoose.model('User');
  }
  return null;
};

/**
 * GET /api/admin/logins
 * Query params:
 *  - limit (number) optional, default 25
 *  - skip (number) optional
 *
 * Response: Array of login attempt objects:
 *  { id, username, useremail, ip, city, location, typingSpeed, sessionId, timestamp, createdAt, keystrokeData }
 */
router.get('/logins', async (req, res) => {
  try {
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit || '25', 10))); // clamp to [1,200]
    const skip = Math.max(0, parseInt(req.query.skip || '0', 10));

    // Sort by createdAt (mongoose timestamps) descending; fallback to timestamp field if needed
    const docs = await LoginAttempt.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Map to frontend-friendly shape (remove extremely large keystroke arrays if you want)
    const mapped = docs.map((d) => ({
      id: d._id,
      username: d.username,
      useremail: d.useremail,
      ip: d.ip ?? null,
      city: d.city ?? null,
      location: d.location ?? null,
      typingSpeed: d.typingSpeed ?? null,
      sessionId: d.sessionId,
      // prefer mongoose createdAt for ordering but keep original timestamp if present
      timestamp: d.createdAt ?? d.timestamp ?? null,
      keystrokeData: Array.isArray(d.keystrokeData) ? d.keystrokeData : [],
    }));

    res.json(mapped);
  } catch (err) {
    console.error('GET /api/admin/logins error', err);
    res.status(500).json({ error: 'Failed to fetch recent logins' });
  }
});

/**
 * GET /api/admin/system
 * Returns basic system stats needed for dashboard:
 *  - totalUsers: number (prefers User collection; falls back to distinct useremail in LoginAttempt)
 *  - totalLoginAttempts: number
 *  - failedAttempts: number (status or by heuristics — since your schema doesn't include explicit status, we count based on missing keystroke/other heuristics or 0)
 *
 * Note: adapt failedAttempts logic if you have explicit status stored elsewhere.
 */
router.get('/system', async (req, res) => {
  try {
    // 1) Try to get total users from a User collection (if exists)
    const User = getUserModelIfExists();
    let totalUsers = null;

    if (User) {
      totalUsers = await User.countDocuments();
    } else {
      // fallback: count distinct useremail values from LoginAttempt
      // this gives an approximation of how many unique users have logged in
      totalUsers = await LoginAttempt.distinct('useremail').then((arr) => arr.length);
    }

    // 2) total login attempts (count documents in LoginAttempt)
    const totalLoginAttempts = await LoginAttempt.countDocuments();

    // 3) failed attempts — your schema doesn't include a `status` field; if you have another collection that tracks success/failure,
    // adapt this. For now, we try to infer failure by presence/absence of keystrokeData or typingSpeed (OPTIONAL heuristic).
    // If you explicitly store success/failure elsewhere, replace this with a proper query.
    const failedHeuristicCount = await LoginAttempt.countDocuments({
      $or: [
        { keystrokeData: { $size: 0 } },
        { typingSpeed: { $exists: false } },
        { typingSpeed: null },
      ],
    });

    // respond
    res.json({
      totalUsers,
      totalLoginAttempts,
      failedAttempts: failedHeuristicCount,
      systemStatus: 'healthy',
    });
  } catch (err) {
    console.error('GET /api/admin/system error', err);
    res.status(500).json({ error: 'Failed to fetch system stats' });
  }
});

export default router;
