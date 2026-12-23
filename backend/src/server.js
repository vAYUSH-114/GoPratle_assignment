import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import { connectDB, isDbConnected } from './config/db.js';
import { env, isLiveKitConfigured, validateStartupConfig } from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import meetingRoutes from './routes/meetingRoutes.js';

const app = express();

// Trust first proxy (Nginx / Render) so secure cookies & client IPs behave accurately
app.set('trust proxy', 1);

app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server / curl / healthcheck requests with no Origin header
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (env.clientOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'GP-MEET API is running.',
    health: '/api/health',
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'gp-meet-backend',
    timestamp: new Date().toISOString(),
    database: isDbConnected() ? 'connected' : 'disconnected',
    livekit: isLiveKitConfigured() ? 'configured' : 'not_configured',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/meetings', meetingRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const startServer = async () => {
  const warnings = validateStartupConfig();
  for (const warning of warnings) {
    console.warn(`[CONFIG WARNING] ${warning}`);
  }

  if (env.mongoUri) {
    try {
      await connectDB();
    } catch (err) {
      console.error('Failed to connect to MongoDB Atlas:', err.message);
      if (env.isProduction) {
        process.exit(1);
      }
    }
  }

  const server = app.listen(env.port, () => {
    console.log(`GP-MEET backend listening on port ${env.port} (${env.nodeEnv})`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received. Shutting down gracefully...`);
    server.close(() => process.exit(0));
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

startServer();
