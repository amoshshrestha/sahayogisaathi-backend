// Must stay first: registers mongoose plugins before any model is compiled.
import './config/mongoosePlugins.js';
import cors from 'cors';
import express, { type Express } from 'express';
import { config } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { UPLOADS_URL_PREFIX } from './modules/upload/upload.controller.js';
import { router } from './routes.js';
import { ApiError } from './utils/ApiError.js';

export const app: Express = express();

const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
  'http://192.168.1.69:5173',
    'http://192.168.1.69:5174',
    'http://192.168.1.69:5175',
    'http://192.168.1.69:5176',
  ...config.corsOrigins,
]);

app.disable('x-powered-by');
app.use(
  cors({
    origin: (origin, callback) => {
      // No Origin header: Postman, curl, server-to-server.
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(ApiError.forbidden(`Not allowed by CORS: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

app.get('/', (_req, res) => {
  res.json({ message: 'Sahayogi Sathi API running', environment: config.env });
});

/**
 * GET /uploads/... — files saved by POST /api/upload. File names are unique, so they
 * can be cached for good. The CSP stops an uploaded SVG from running scripts.
 */
app.use(
  UPLOADS_URL_PREFIX,
  express.static(config.uploadDir, {
    immutable: true,
    maxAge: '365d',
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  }),
);

app.use('/api', router);

app.use((req, _res, next) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
});

app.use(errorHandler);
