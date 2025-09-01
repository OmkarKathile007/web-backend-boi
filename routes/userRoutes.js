/*
  ----------------------------
  Example Express route (backend) to serve the dashboard data
  Place this in your Express app (e.g. routes/admin.js) and adapt model names.
  Make sure to enable CORS for your frontend origin and protect this route with
  proper authentication in production.

  // server/routes/admin.js
  import express from 'express';
  import mongoose from 'mongoose';
  // import your models
  // import User from '../models/User.js';
  // import LoginAttempt from '../models/LoginAttempt.js';
  // import SuspiciousActivity from '../models/SuspiciousActivity.js';
  // import BehavioralParam from '../models/BehavioralParam.js';

  const router = express.Router();

  router.get('/dashboard', async (req, res) => {
    try {
      // Replace these queries with whatever fits your schema
      const totalUsers = await mongoose.model('User').countDocuments();
      const activeUsers = await mongoose.model('Session')?.countDocuments?.({ active: true }) || 0; // or derive from last active timestamp
      const flaggedAccounts = await mongoose.model('User').countDocuments({ flagged: true });

      const successfulLogins = await mongoose.model('LoginAttempt').countDocuments({ status: 'success' });
      const failedAttempts = await mongoose.model('LoginAttempt').countDocuments({ status: 'failed' });

      const recentLoginsRaw = await mongoose.model('LoginAttempt')
        .find({})
        .sort({ createdAt: -1 })
        .limit(10)
        .lean();

      const recentLogins = recentLoginsRaw.map((r) => ({
        id: r._id,
        user: r.username || r.user || r.email || 'unknown',
        timestamp: r.createdAt ? new Date(r.createdAt).toISOString() : r.timestamp || 'N/A',
        location: r.location || r.ipLocation || 'Unknown',
        status: r.status,
        riskScore: r.riskScore || 'low',
      }));

      const suspiciousRaw = await mongoose.model('SuspiciousActivity').find({}).sort({ createdAt: -1 }).limit(10).lean();
      const suspiciousActivity = suspiciousRaw.map((s) => ({
        id: s._id,
        type: s.type,
        user: s.username || s.user || 'unknown',
        severity: s.severity || 'medium',
        timestamp: s.createdAt ? new Date(s.createdAt).toISOString() : 'N/A',
      }));

      const behavioralParamsRaw = await mongoose.model('BehavioralParam').find({}).lean().catch(() => null);
      const behavioralParams = behavioralParamsRaw ? behavioralParamsRaw.map((b) => ({
        name: b.name,
        enabled: b.enabled,
        threshold: b.threshold,
        current: b.current ?? 'N/A',
      })) : [
        { name: 'Typing Speed', enabled: true, threshold: '150ms', current: '142ms' }
      ];

      const systemStatus = 'healthy'; // replace with real health checks if needed

      res.json({
        systemHealth: {
          totalUsers,
          activeUsers,
          flaggedAccounts,
          successfulLogins,
          failedAttempts,
          systemStatus,
        },
        recentLogins,
        behavioralParams,
        suspiciousActivity,
      });
    } catch (err) {
      console.error('Admin dashboard error', err);
      res.status(500).json({ error: 'Failed to fetch dashboard' });
    }
  });

  export default router;

  ----------------------------
  Minimal server setup notes:
  - Enable CORS for your frontend origin (e.g. http://localhost:3000).
  - Mount route in your main server file: app.use('/api/admin', adminRouter);
  - Protect the endpoint (JWT/session) so only admins can access it.
*/
