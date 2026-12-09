import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import connectDB, { getDbStatus } from './config/db.js';
import { errorHandler } from './middleware/errorHandler.js';
import routes from './routes/index.js';
import { startScheduler } from './services/scheduler.js';

const app = express();
app.set('trust proxy', 1);
const PORT = process.env.PORT || 5000;
const isDev = process.env.NODE_ENV !== 'production';

// ─── Security: CORS with explicit allowed origins ─────────────────────────────
const allowedOrigins = (
  process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:5002,http://localhost:5000,http://localhost:3000,http://localhost:19006'
).split(',').map(o => o.trim()).filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow same-origin requests (no Origin header) and configured origins
    if (!origin || allowedOrigins.includes(origin) || (isDev && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))) {
      callback(null, true);
    } else {
      callback(new Error(`CORS: Origin "${origin}" is not in the allowed list`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ─── Security headers ─────────────────────────────────────────────────────────
app.use(helmet());

// ─── Body parsers ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Logging ──────────────────────────────────────────────────────────────────
app.use(morgan(isDev ? 'dev' : 'combined'));

// ─── Rate limiting ────────────────────────────────────────────────────────────
// Global: 200 requests per 15 min window (5000 in dev/test)
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 5000 : 200,
  message: { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
}));

// Auth-specific: 10 attempts per 15 min in prod (1000 in dev/test)
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: isDev ? 1000 : 10,
  message: { success: false, message: 'Too many authentication attempts. Please wait 15 minutes and try again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use('/api/v1/auth/login',    authLimiter);
app.use('/api/v1/auth/refresh',  authLimiter);
app.use('/api/v1/password-reset', authLimiter);

// ─── Root & Health check ──────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'HRMS Backend API',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    db: getDbStatus(),
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    uptime: Math.floor(process.uptime()) + 's',
    db: getDbStatus(),
  });
});

// ─── API routes ───────────────────────────────────────────────────────────────
app.use('/api/v1', (req, res, next) => {
  const db = getDbStatus();
  if (!db.connected) {
    return res.status(503).json({
      success: false,
      message: `Database unavailable: ${db.error || db.state}`,
      data: null,
    });
  }
  next();
}, routes);

// ─── 404 catch-all ────────────────────────────────────────────────────────────
app.use('*', (req, res) =>
  res.status(404).json({ success: false, message: `API route not found: ${req.method} ${req.originalUrl}` })
);

// ─── Centralized error handler ────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start server ─────────────────────────────────────────────────────────────
const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Server] ✓ Running on port ${PORT} (${process.env.NODE_ENV || 'development'})`);
  console.log(`[Server] ✓ Allowed CORS origins: ${allowedOrigins.join(', ')}`);
  console.log(`[Server] ✓ Email delivery: ${process.env.EMAIL_ENABLED === 'true' ? 'ENABLED' : 'DISABLED (set EMAIL_ENABLED=true to enable)'}`);
});

mongoose.connection.once('connected', () => {
  startScheduler();
});

connectDB();

process.on('unhandledRejection', (err) => {
  console.error(`[Server] Unhandled Rejection: ${err.message}`);
});

process.on('SIGTERM', () => {
  console.log('[Server] SIGTERM received. Shutting down gracefully.');
  server.close(() => process.exit(0));
});

process.on('SIGINT', () => {
  console.log('[Server] SIGINT received. Shutting down gracefully.');
  server.close(() => process.exit(0));
});
