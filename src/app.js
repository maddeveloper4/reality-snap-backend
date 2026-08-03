require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const propertyRoutes = require('./routes/properties');
const agentRoutes = require('./routes/agents');
const vendorRoutes = require('./routes/vendors');
const projectRoutes = require('./routes/projects');
const builderRoutes = require('./routes/builders');
const magazineRoutes = require('./routes/magazine');
const auctionRoutes = require('./routes/auctions');
const adminRoutes = require('./routes/admin');
const aiRoutes = require('./routes/ai');
const notificationRoutes = require('./routes/notifications');
const paymentRoutes = require('./routes/payments');
const searchRoutes = require('./routes/search');
const uploadRoutes = require('./routes/uploads');
const leadRoutes = require('./routes/leads');
const reviewRoutes = require('./routes/reviews');
const subscriptionRoutes = require('./routes/subscriptions');
const savedSearchRoutes = require('./routes/savedSearches');
const comparisonRoutes = require('./routes/comparisons');
const analyticsRoutes = require('./routes/analytics');

/**
 * Builds the Express app without binding a port or connecting to Mongo, so it
 * can be imported directly by tests (supertest) as well as by `server.js`.
 *
 * @param {object}  [opts]
 * @param {object}  [opts.io]        Socket.io instance exposed to handlers as `req.io`.
 * @param {boolean} [opts.rateLimit] Disable in tests so repeat runs aren't throttled.
 */
function createApp({ io = null, rateLimit: enableRateLimit = true } = {}) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: [process.env.FRONTEND_URL, process.env.ADMIN_URL],
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(mongoSanitize());
  app.use(hpp());
  app.use(compression());
  if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

  if (enableRateLimit) {
    app.use(
      '/api/',
      rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 200,
        message: 'Too many requests, please try again later',
      }),
    );
  }

  // Resolved per-request so `server.js` can attach socket.io *after* the app is
  // built (io needs the http server, which needs the app — a construction cycle).
  app.use((req, res, next) => {
    req.io = io || req.app.get('io') || null;
    next();
  });

  const API = `/api/${process.env.API_VERSION || 'v1'}`;

  // Credential endpoints need a far tighter budget than the 200/15min global
  // limiter: at that rate an attacker gets ~19k password guesses a day per IP.
  // Successful logins don't count, so a legitimate user is never locked out by
  // their own activity — only repeated failures burn the allowance.
  if (enableRateLimit) {
    const authLimiter = rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 10,
      skipSuccessfulRequests: true,
      // Key on IP *and* the targeted account. Keying on IP alone lets one
      // attacker behind a shared NAT / corporate egress lock out every
      // colleague; this way an attack on one account can't deny service to
      // others from the same address.
      //
      // IPv6 addresses are collapsed to their /64 prefix: a single client is
      // routinely handed many addresses in that block, so keying on the full
      // address would let an attacker sidestep the limit for free.
      keyGenerator: (req) => {
        const ip = req.ip || '';
        const scope = ip.includes(':')
          ? ip.split(':').slice(0, 4).join(':') // IPv6 /64
          : ip;
        const email = String(req.body?.email || '').toLowerCase().trim();
        return `${scope}:${email}`;
      },
      standardHeaders: true,
      legacyHeaders: false,
      message: {
        success: false,
        message: 'Too many attempts. Please try again in a few minutes.',
      },
    });

    for (const path of ['/login', '/register', '/forgot-password', '/reset-password']) {
      app.use(`${API}/auth${path}`, authLimiter);
    }
  }

  app.use(`${API}/auth`, authRoutes);
  app.use(`${API}/users`, userRoutes);
  app.use(`${API}/properties`, propertyRoutes);
  app.use(`${API}/agents`, agentRoutes);
  app.use(`${API}/vendors`, vendorRoutes);
  app.use(`${API}/projects`, projectRoutes);
  app.use(`${API}/builders`, builderRoutes);
  app.use(`${API}/magazine`, magazineRoutes);
  app.use(`${API}/auctions`, auctionRoutes);
  app.use(`${API}/admin`, adminRoutes);
  app.use(`${API}/ai`, aiRoutes);
  app.use(`${API}/notifications`, notificationRoutes);
  app.use(`${API}/payments`, paymentRoutes);
  app.use(`${API}/search`, searchRoutes);
  app.use(`${API}/uploads`, uploadRoutes);
  app.use(`${API}/leads`, leadRoutes);
  app.use(`${API}/reviews`, reviewRoutes);
  app.use(`${API}/subscriptions`, subscriptionRoutes);
  app.use(`${API}/saved-searches`, savedSearchRoutes);
  app.use(`${API}/comparisons`, comparisonRoutes);
  app.use(`${API}/analytics`, analyticsRoutes);

  app.get('/health', (req, res) =>
    res.json({ status: 'ok', timestamp: new Date().toISOString() }),
  );

  // Map well-known driver/ODM errors onto correct 4xx codes. Without this a bad
  // request body (missing field, malformed id, duplicate key) surfaced as a 500,
  // so clients could not tell user error from server error — and monitoring saw
  // routine validation failures as outages.
  app.use((err, req, res, next) => {
    let statusCode = err.statusCode;
    let message = err.message || 'Internal Server Error';

    if (!statusCode) {
      if (err.name === 'ValidationError') {
        statusCode = 400;
        message =
          Object.values(err.errors || {})
            .map((e) => e.message)
            .join(', ') || message;
      } else if (err.name === 'CastError') {
        statusCode = 400;
        message = `Invalid value for ${err.path}`;
      } else if (err.code === 11000) {
        statusCode = 409;
        message = `Duplicate value for ${Object.keys(err.keyValue || {}).join(', ')}`;
      } else {
        statusCode = 500;
      }
    }

    // Only genuine server faults are worth a stack trace in the log.
    if (statusCode >= 500 && process.env.NODE_ENV !== 'test') console.error(err.stack);

    res.status(statusCode).json({
      success: false,
      message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  });

  app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });

  return app;
}

module.exports = { createApp };
