// import 'dotenv/config';
// import express from 'express';
// import cors from 'cors';
// import mongoose from 'mongoose';
// import session from 'express-session';
// import connectMongoDBSession from 'connect-mongodb-session';
// import helmet from 'helmet';
// import rateLimit from 'express-rate-limit';
// import authRoutes from './routes/authRoutes.js';
// import LoginAttempt from './model/LoginAttempt.js';
// import adminRoutes from './routes/adminRoutes.js';

// const app = express();


// const PORT = process.env.PORT || 5000;
// const MONGO_URI = 'mongodb+srv://o71510307:rWwEfsiaZYhVfFHM@cluster0.xksa5g3.mongodb.net/myDatabase?retryWrites=true&w=majority&appName=Cluster0';
// const SESSION_SECRET = process.env.SESSION_SECRET || 'dev_secret_change_me';
// const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:8080';
// const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'sid';

// // Fraud-related envs
// const FRAUD_THRESHOLD_MINUTES = Number(process.env.FRAUD_THRESHOLD_MINUTES) || 30; // window for impossible-travel
// const FRAUD_IP_BLACKLIST = (process.env.FRAUD_IP_BLACKLIST || '').split(',').map(s => s.trim()).filter(Boolean);
// const FRAUD_CITY_BLACKLIST = (process.env.FRAUD_CITY_BLACKLIST || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

// if (!MONGO_URI) {
//   console.error('Missing MONGO_URI in environment. Exiting.');
//   process.exit(1);
// }



// app.use(helmet());
// app.use(express.json());
// app.use(express.urlencoded({ extended: true }));

// app.use(cors({
//   origin: CLIENT_ORIGIN,
//   methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
//   credentials: true,
// }));

// app.use('/api', authRoutes);
// app.use('/api/admin', adminRoutes);

// // trust proxy if behind LB / reverse proxy (so req.ip and x-forwarded-for become reliable)
// if (process.env.TRUST_PROXY === '1') {
//   app.set('trust proxy', 1);
// }

// /**
//  * Session store
//  */
// const MongoDBStore = connectMongoDBSession(session);
// const store = new MongoDBStore({
//   uri: MONGO_URI,
//   collection: process.env.SESSION_COLLECTION || 'mySessions',
// });

// store.on('error', (error) => {
//   console.error('Session store error:', error);
// });

// // cookie max age
// const COOKIE_MAX_AGE = Number(process.env.COOKIE_MAX_AGE) || 1000 * 60 * 30; // 30 min default

// // safety check for sameSite + secure when 'none' is used
// if ((process.env.COOKIE_SAMESITE === 'none' || (process.env.COOKIE_SAMESITE || '').toLowerCase() === 'none') &&
//     process.env.COOKIE_SECURE !== '1') {
//   console.warn('WARNING: COOKIE_SAMESITE=none requires COOKIE_SECURE=1 in browsers. Set COOKIE_SECURE=1 (HTTPS) in production.');
// }

// app.use(session({
//   name: COOKIE_NAME,
//   secret: SESSION_SECRET,
//   resave: false,
//   saveUninitialized: false,
//   store,
//   rolling: true, // refresh expiry on activity
//   cookie: {
//     httpOnly: true,
//     secure: process.env.COOKIE_SECURE === '1',
//     sameSite: process.env.COOKIE_SAMESITE || 'lax',
//     maxAge: COOKIE_MAX_AGE,
//   },
// }));

// /**
//  * DB connect
//  */
// mongoose
//   .connect(MONGO_URI, {
//     useNewUrlParser: true,
//     useUnifiedTopology: true,
//   })
//   .then(() => console.log('MongoDB connected (mongoose)'))
//   .catch((err) => console.error('MongoDB connection error (mongoose):', err));


//  // Helpers

// const loginLimiter = rateLimit({
//   windowMs: 15 * 60 * 1000,
//   max: 8,
//   message: 'Too many login attempts from this IP, try again later.',
// });

// const storeDataLimiter = rateLimit({
//   windowMs: 60 * 1000,
//   max: 30,
//   message: 'Too many requests to store-login-data endpoint, slow down.',
// });

// app.use('/api', authRoutes);
// app.get('/api/admin', adminRoutes);

// app.get('/health', (req, res) => res.json({ ok: true }));


// app.listen(PORT, () => {
//   console.log(`🚀 Server running on http://localhost:${PORT} (PORT=${PORT})`);
// });




// server.js
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import session from 'express-session';
import connectMongoDBSession from 'connect-mongodb-session';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js'; // keep if you have it
// import LoginAttempt from './model/LoginAttempt.js'; // not used here directly

const app = express();

const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/myDatabase';
const SESSION_SECRET = process.env.SESSION_SECRET || 'dev_secret_change_me';
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:8080';
const COOKIE_NAME = process.env.SESSION_COOKIE_NAME || 'sid';
const COOKIE_MAX_AGE = Number(process.env.COOKIE_MAX_AGE) || 1000 * 60 * 30; // 30 min
const COOKIE_SAMESITE = process.env.COOKIE_SAMESITE || 'lax';
const COOKIE_SECURE = process.env.COOKIE_SECURE === '1';
const SESSION_COLLECTION = process.env.SESSION_COLLECTION || 'mySessions';

// Fraud envs
const FRAUD_THRESHOLD_MINUTES = Number(process.env.FRAUD_THRESHOLD_MINUTES) || 30;
const FRAUD_IP_BLACKLIST = (process.env.FRAUD_IP_BLACKLIST || '').split(',').map(s => s.trim()).filter(Boolean);
const FRAUD_CITY_BLACKLIST = (process.env.FRAUD_CITY_BLACKLIST || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

// Basic safety check
if (!MONGO_URI) {
  console.error('Missing MONGO_URI in environment. Exiting.');
  process.exit(1);
}

// DB connect
mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log('MongoDB connected (mongoose)'))
  .catch((err) => console.error('MongoDB connection error (mongoose):', err));

// Middleware
app.use(helmet());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Single canonical CORS config (must be BEFORE any routes that rely on cookies)
app.use(cors({
  origin: CLIENT_ORIGIN,
  methods: ['GET','POST','PUT','DELETE','OPTIONS'],
  credentials: true,
}));

// Session store and middleware must be configured BEFORE mounting routes
const MongoDBStore = connectMongoDBSession(session);
const store = new MongoDBStore({
  uri: MONGO_URI,
  collection: SESSION_COLLECTION,
});

store.on('error', (error) => {
  console.error('Session store error:', error);
});

app.set('trust proxy', process.env.TRUST_PROXY === '1');

// session middleware
app.use(session({
  name: COOKIE_NAME,
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store,
  rolling: true,
  cookie: {
    httpOnly: true,
    secure: COOKIE_SECURE,     // set to true in prod when using HTTPS
    sameSite: COOKIE_SAMESITE, // none/lax/strict
    maxAge: COOKIE_MAX_AGE,
  },
}));

// Provide fraud config to routes via app.locals
app.locals.FRAUD_THRESHOLD_MINUTES = FRAUD_THRESHOLD_MINUTES;
app.locals.FRAUD_IP_BLACKLIST = FRAUD_IP_BLACKLIST;
app.locals.FRAUD_CITY_BLACKLIST = FRAUD_CITY_BLACKLIST;
app.locals.COOKIE_NAME = COOKIE_NAME;

// Rate limiters (simple)
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  message: 'Too many login attempts from this IP, try again later.',
});
const storeDataLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  message: 'Too many requests to store-login-data endpoint, slow down.',
});

// Debug route to inspect session/cookies (remove in production)
app.get('/debug/session', (req, res) => {
  res.json({
    ok: true,
    sessionExists: !!req.session,
    isAuth: !!req.session?.isAuth,
    sessionID: req.sessionID,
    sessionData: req.session,
    cookies: req.cookies,
  });
});

// Mount routes (order matters — session middleware is already applied globally above)
// app.use('/api', authRoutes(loginLimiter, storeDataLimiter)); // pass rate limiters into router factory
app.use('/api', authRoutes);
app.use('/api/admin', adminRoutes); // ensure adminRoutes is an express router

// health
app.get('/health', (req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT} (PORT=${PORT})`);
});
