// import express from 'express';
// import LoginAttempt from '../model/LoginAttempt.js';

// const router = express.Router();

// /**
//  * Helpers (imported from server.js if reused, but here copy only if used only in routes)
//  */
// function getClientIp(req) {
//   const xff = req.headers['x-forwarded-for'];
//   if (xff && typeof xff === 'string') {
//     const first = xff.split(',')[0].trim();
//     if (first) return first;
//   }
//   return req.ip || req.socket?.remoteAddress || null;
// }

// // ⚠️ These helpers should ideally be in a utils folder, but keeping them here for now:
// function isIpBlacklisted(ip, FRAUD_IP_BLACKLIST) {
//   return ip && FRAUD_IP_BLACKLIST.includes(ip);
// }
// function isCityBlacklisted(city, FRAUD_CITY_BLACKLIST) {
//   return city && FRAUD_CITY_BLACKLIST.includes(String(city).toLowerCase());
// }
// function isImpossibleTravel(lastAttempt, currentIp, currentCity, thresholdMinutes) {
//   if (!lastAttempt || !lastAttempt.timestamp) return false;
//   const lastTs = new Date(lastAttempt.timestamp).getTime();
//   const now = Date.now();
//   const diffMin = (now - lastTs) / (60 * 1000);
//   if (diffMin > thresholdMinutes) return false;

//   const lastIp = lastAttempt.ip;
//   const lastCity = lastAttempt.city ? String(lastAttempt.city).toLowerCase() : undefined;
//   const currCityLower = currentCity ? String(currentCity).toLowerCase() : undefined;

//   if (lastIp && currentIp && lastIp !== currentIp) {
//     if (lastCity && currCityLower && lastCity !== currCityLower) return true;
//     if (!lastCity || !currCityLower) return true;
//   }
//   if (lastCity && currCityLower && lastCity !== currCityLower) return true;
//   return false;
// }


// router.post('/login', async (req, res) => {
//   const { username, useremail, city: clientCity, location: clientLocation } = req.body;

//   if (!username || !useremail) {
//     return res.status(400).json({ message: 'username and useremail are required' });
//   }

//   if (req.session.user && req.session.isAuth) {
//     return res.status(200).json({
//       message: 'Already logged in',
//       sessionId: req.sessionID,
//       user: req.session.user,
//     });
//   }

//   const currentIp = getClientIp(req);
//   const { FRAUD_IP_BLACKLIST, FRAUD_CITY_BLACKLIST, FRAUD_THRESHOLD_MINUTES } = req.app.locals;

//   if (isIpBlacklisted(currentIp, FRAUD_IP_BLACKLIST)) {
//     const flagged = new LoginAttempt({
//       username,
//       useremail,
//       ip: currentIp,
//       city: clientCity,
//       location: clientLocation,
//       keystrokeData: [],
//       timestamp: new Date(),
//       flagged: true,
//       flagReason: 'ip_blacklisted',
//     });
//     await flagged.save().catch(console.error);
//     return res.status(403).json({ message: 'Login blocked due to suspicious IP' });
//   }

//   if (isCityBlacklisted(clientCity, FRAUD_CITY_BLACKLIST)) {
//     const flagged = new LoginAttempt({
//       username,
//       useremail,
//       ip: currentIp,
//       city: clientCity,
//       location: clientLocation,
//       keystrokeData: [],
//       timestamp: new Date(),
//       flagged: true,
//       flagReason: 'city_blacklisted',
//     });
//     await flagged.save().catch(console.error);
//     return res.status(403).json({ message: 'Login blocked due to suspicious city' });
//   }

//   const lastAttempt = await LoginAttempt.findOne({ username, useremail }).sort({ timestamp: -1 });
//   if (!lastAttempt) {
//     return res.status(401).json({ message: 'User not found. Please register first.' });
//   }

//   if (isImpossibleTravel(lastAttempt, currentIp, clientCity, FRAUD_THRESHOLD_MINUTES)) {
//     const flagged = new LoginAttempt({
//       username,
//       useremail,
//       ip: currentIp,
//       city: clientCity,
//       location: clientLocation,
//       timestamp: new Date(),
//       flagged: true,
//       flagReason: 'impossible_travel',
//       prevAttempt: {
//         ip: lastAttempt.ip,
//         city: lastAttempt.city,
//         timestamp: lastAttempt.timestamp,
//       },
//     });
//     await flagged.save().catch(console.error);
//     return res.status(403).json({
//       message: 'Suspicious login detected: rapid login from different location/ip.',
//       action: 'require_mfa',
//     });
//   }

//   req.session.regenerate(async (err) => {
//     if (err) return res.status(500).json({ message: 'Server error' });
//     req.session.isAuth = true;
//     req.session.user = { username, useremail };

//     req.session.save(async (err2) => {
//       if (err2) return res.status(500).json({ message: 'Server error' });

//       const successAttempt = new LoginAttempt({
//         username,
//         useremail,
//         ip: currentIp,
//         city: clientCity,
//         location: clientLocation,
//         timestamp: new Date(),
//         flagged: false,
//       });
//       successAttempt.save().catch(console.error);

//       res.status(200).json({
//         message: 'Login successful',
//         sessionId: req.sessionID,
//         user: req.session.user,
//       });
//     });
//   });
// });

// // store login data
// router.post('/store-login-data', async (req, res) => {
//   if (!req.session || !req.session.isAuth) return res.status(401).json({ message: 'Unauthorized' });

//   let { username, useremail, ip, city, location, typingSpeed, timestamp, keystrokeData } = req.body;
//   if (!ip) ip = getClientIp(req);

//   if (typeof keystrokeData === 'string') {
//     try { keystrokeData = JSON.parse(keystrokeData); } catch { return res.status(400).json({ message: 'Invalid keystrokeData JSON' }); }
//   }
//   if (!Array.isArray(keystrokeData)) keystrokeData = [];

//   const sanitizedKeystrokes = keystrokeData
//     .filter(ev => ev && typeof ev === 'object')
//     .map(ev => ({
//       id: Number(ev.id) || undefined,
//       key: String(ev.key || ''),
//       type: ['hold', 'flight'].includes(ev.type) ? ev.type : undefined,
//       time: Number(ev.time),
//       timestamp: Number(ev.timestamp),
//     }))
//     .filter(ev => ev.key && ev.type && ev.time != null);

//   const attempt = new LoginAttempt({
//     username,
//     useremail,
//     ip,
//     city,
//     location,
//     keystrokeData: sanitizedKeystrokes,
//     typingSpeed,
//     sessionId: req.sessionID,
//     timestamp: timestamp ? new Date(timestamp) : new Date(),
//     flagged: false,
//   });

//   await attempt.save();
//   res.status(200).json({ message: 'Data stored successfully', attemptId: attempt._id });
// });

// // logout
// router.post('/logout', (req, res) => {
//   const COOKIE_NAME = req.app.locals.COOKIE_NAME;
//   req.session.destroy(err => {
//     if (err) return res.status(500).json({ message: 'Logout failed' });
//     res.clearCookie(COOKIE_NAME);
//     res.status(200).json({ message: 'Logged out successfully' });
//   });
// });

// export default router;


// routes/authRoutes.js
// import express from 'express';
// import crypto from 'crypto';
// import LoginAttempt from '../model/LoginAttempt.js';

// export default function createAuthRouter(loginLimiter, storeDataLimiter) {
//   const router = express.Router();

//   // helpers
//   function getClientIp(req) {
//     const xff = req.headers['x-forwarded-for'];
//     if (xff && typeof xff === 'string') {
//       const first = xff.split(',')[0].trim();
//       if (first) return first;
//     }
//     return req.ip || req.socket?.remoteAddress || null;
//   }

//   function isIpBlacklisted(ip, FRAUD_IP_BLACKLIST) {
//     return ip && Array.isArray(FRAUD_IP_BLACKLIST) && FRAUD_IP_BLACKLIST.includes(ip);
//   }
//   function isCityBlacklisted(city, FRAUD_CITY_BLACKLIST) {
//     return city && Array.isArray(FRAUD_CITY_BLACKLIST) && FRAUD_CITY_BLACKLIST.includes(String(city).toLowerCase());
//   }
//   function isImpossibleTravel(lastAttempt, currentIp, currentCity, thresholdMinutes) {
//     if (!lastAttempt || !lastAttempt.timestamp) return false;
//     const lastTs = new Date(lastAttempt.timestamp).getTime();
//     const now = Date.now();
//     const diffMin = (now - lastTs) / (60 * 1000);
//     if (diffMin > thresholdMinutes) return false;

//     const lastIp = lastAttempt.ip;
//     const lastCity = lastAttempt.city ? String(lastAttempt.city).toLowerCase() : undefined;
//     const currCityLower = currentCity ? String(currentCity).toLowerCase() : undefined;

//     if (lastIp && currentIp && lastIp !== currentIp) {
//       if (lastCity && currCityLower && lastCity !== currCityLower) return true;
//       if (!lastCity || !currCityLower) return true;
//     }
//     if (lastCity && currCityLower && lastCity !== currCityLower) return true;
//     return false;
//   }

//   // POST /api/login
//   router.post('/login', loginLimiter, async (req, res) => {
//     try {
//       const { username, useremail, city: clientCity, location: clientLocation } = req.body;
//       if (!username || !useremail) return res.status(400).json({ message: 'username and useremail are required' });

//       const currentIp = getClientIp(req);
//       const { FRAUD_IP_BLACKLIST, FRAUD_CITY_BLACKLIST, FRAUD_THRESHOLD_MINUTES } = req.app.locals;

//       if (isIpBlacklisted(currentIp, FRAUD_IP_BLACKLIST)) {
//         const flagged = new LoginAttempt({
//           username, useremail, ip: currentIp, city: clientCity, location: clientLocation,
//           keystrokeData: [], timestamp: new Date(), flagged: true, flagReason: 'ip_blacklisted',
//         });
//         await flagged.save().catch(console.error);
//         return res.status(403).json({ message: 'Login blocked due to suspicious IP' });
//       }

//       if (isCityBlacklisted(clientCity, FRAUD_CITY_BLACKLIST)) {
//         const flagged = new LoginAttempt({
//           username, useremail, ip: currentIp, city: clientCity, location: clientLocation,
//           keystrokeData: [], timestamp: new Date(), flagged: true, flagReason: 'city_blacklisted',
//         });
//         await flagged.save().catch(console.error);
//         return res.status(403).json({ message: 'Login blocked due to suspicious city' });
//       }

//       const lastAttempt = await LoginAttempt.findOne({ username, useremail }).sort({ timestamp: -1 });

//       if (isImpossibleTravel(lastAttempt, currentIp, clientCity, FRAUD_THRESHOLD_MINUTES)) {
//         const flagged = new LoginAttempt({
//           username, useremail, ip: currentIp, city: clientCity, location: clientLocation,
//           timestamp: new Date(), flagged: true, flagReason: 'impossible_travel',
//           prevAttempt: { ip: lastAttempt.ip, city: lastAttempt.city, timestamp: lastAttempt.timestamp },
//         });
//         await flagged.save().catch(console.error);
//         return res.status(403).json({ message: 'Suspicious login detected: rapid login from different location/ip.', action: 'require_mfa' });
//       }

//       // generate sessionId and persist a record with it
//       const sessionId = crypto.randomUUID();
//       const successAttempt = new LoginAttempt({
//         username, useremail, ip: currentIp, city: clientCity, location: clientLocation,
//         timestamp: new Date(), flagged: false, sessionId,
//       });
//       await successAttempt.save().catch(console.error);

//       return res.status(200).json({ message: 'Login successful (stateless sessionId issued)', sessionId, user: { username, useremail } });

//     } catch (err) {
//       console.error('POST /api/login error:', err);
//       return res.status(500).json({ message: 'Server error', error: String(err) });
//     }
//   });

//   // POST /api/store-login-data
//   router.post('/store-login-data', storeDataLimiter, async (req, res) => {
//     try {
//       let { username, useremail, ip, city, location, typingSpeed, timestamp, keystrokeData, sessionId } = req.body;
//       if (!sessionId) return res.status(401).json({ message: 'sessionId required in request body' });
//       if (!ip) ip = getClientIp(req);

//       if (typeof keystrokeData === 'string') {
//         try { keystrokeData = JSON.parse(keystrokeData); } catch { return res.status(400).json({ message: 'Invalid keystrokeData JSON' }); }
//       }
//       if (!Array.isArray(keystrokeData)) keystrokeData = [];

//       const sanitizedKeystrokes = keystrokeData
//         .filter(ev => ev && typeof ev === 'object')
//         .map(ev => ({
//           id: ev.id != null ? Number(ev.id) : undefined,
//           key: String(ev.key || ''),
//           type: ['hold','flight'].includes(ev.type) ? ev.type : undefined,
//           time: ev.time != null ? Number(ev.time) : undefined,
//           timestamp: ev.timestamp != null ? Number(ev.timestamp) : undefined,
//         }))
//         .filter(ev => ev.key && ev.type && ev.time != null);

//       const attempt = new LoginAttempt({
//         username, useremail, ip, city, location,
//         keystrokeData: sanitizedKeystrokes,
//         typingSpeed, sessionId,
//         timestamp: timestamp ? new Date(timestamp) : new Date(),
//         flagged: false,
//       });

//       try {
//         await attempt.save();
//         return res.status(200).json({ message: 'Data stored successfully', attemptId: attempt._id });
//       } catch (saveErr) {
//         console.error('Error saving login attempt:', saveErr);
//         return res.status(500).json({ message: 'DB save error', error: String(saveErr) });
//       }
//     } catch (err) {
//       console.error('POST /api/store-login-data error:', err);
//       return res.status(500).json({ message: 'Server error', error: String(err) });
//     }
//   });

//   // POST /api/logout (stateless)
//   router.post('/logout', (req, res) => {
//     // for stateless sessionIds you'd need a server-side invalidation list if you want real logout
//     return res.status(200).json({ message: 'Logout acknowledged (stateless)' });
//   });

//   return router;
// }



// backend/routes/authRoutes.js
import express from "express";
import LoginAttempt from "../model/LoginAttempt.js";
import { v4 as uuidv4 } from "uuid";

const router = express.Router();

/**
 * Simple sanitizer/validator for incoming keystroke events.
 * Ensures only expected fields are stored and limits the total count.
 */
function sanitizeKeystrokeData(raw) {
  if (!Array.isArray(raw)) return [];
  const MAX_EVENTS = 500; // avoid giant payloads
  const out = [];

  for (let i = 0; i < raw.length && out.length < MAX_EVENTS; i++) {
    const r = raw[i];
    if (!r || typeof r !== "object") continue;

    const id = typeof r.id === "number" ? r.id : undefined;
    const key = typeof r.key === "string" ? r.key.slice(0, 50) : undefined;
    const type = r.type === "hold" || r.type === "flight" ? r.type : undefined;
    const time = typeof r.time === "number" ? r.time : undefined;
    const timestamp = typeof r.timestamp === "number" ? r.timestamp : undefined;

    // require minimal fields
    if (typeof id === "number" && key && type && typeof time === "number") {
      out.push({ id, key, type, time, timestamp: timestamp || Date.now() });
    }
  }

  return out;
}

/**
 * POST /store-login-data
 * Body expected (example):
 * {
 *  username: "user1",
 *  useremail: "u@example.com",
 *  location: { latitude, longitude, accuracy, timestamp },
 *  ip: "1.2.3.4",
 *  city: "City",
 *  keystrokeData: [...],
 *  typingSpeed: "1.23 chars/sec",
 *  sessionId: "optional-session-id", // if not provided one is created
 *  timestamp: "ISO string" // optional
 * }
 */
router.post("/store-login-data", async (req, res) => {
  try {
    const body = req.body || {};

    // Basic required fields validation
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const useremail = typeof body.useremail === "string" ? body.useremail.trim() : "";

    if (!username || !useremail) {
      return res.status(400).json({ ok: false, error: "username and useremail are required" });
    }

    // sanitize location if present
    const loc = body.location && typeof body.location === "object" ? {
      latitude: Number(body.location.latitude) || undefined,
      longitude: Number(body.location.longitude) || undefined,
      accuracy: Number(body.location.accuracy) || undefined,
      timestamp: Number(body.location.timestamp) || undefined
    } : undefined;

    // prefer IP from request if not provided (behind proxies, ensure trust proxy in server if needed)
    const ipFromBody = typeof body.ip === "string" && body.ip.length ? body.ip : null;
    const forwarded = req.headers["x-forwarded-for"];
    const ip = ipFromBody || (Array.isArray(forwarded) ? forwarded[0] : (forwarded || req.ip || ""));

    // sanitize keystrokes
    const keystrokeData = sanitizeKeystrokeData(body.keystrokeData);

    // typing speed as string (store what client sent if valid)
    const typingSpeed = typeof body.typingSpeed === "string" ? body.typingSpeed.slice(0, 64) : undefined;

    // ensure sessionId exists (model requires it)
    const sessionId = typeof body.sessionId === "string" && body.sessionId.trim()
      ? body.sessionId.trim()
      : uuidv4();

    // build document
    const doc = {
      username,
      useremail,
      ip,
      city: typeof body.city === "string" ? body.city.trim() : undefined,
      location: loc,
      keystrokeData,
      typingSpeed,
      sessionId,
      timestamp: typeof body.timestamp === "string" ? body.timestamp : new Date().toISOString(),
    };

    // create and save
    const created = await LoginAttempt.create(doc);

    return res.status(201).json({
      ok: true,
      id: created._id,
      sessionId: created.sessionId,
      message: "Login attempt recorded"
    });
  } catch (err) {
    console.error("Error in /store-login-data:", err);
    return res.status(500).json({ ok: false, error: "Internal server error" });
  }
});

export default router;
