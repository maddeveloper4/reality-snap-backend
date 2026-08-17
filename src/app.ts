import express, { Application } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import hpp from 'hpp';
import path from 'path';
import { config } from './config';
import { router as apiRoutes } from './routes';
import { errorHandler, notFoundHandler, globalRateLimiter } from './middlewares';

const app: Application = express();

// Required for proxy headers (rate limiters, IP logging)
app.set('trust proxy', config.isProduction ? 1 : false);
app.disable('x-powered-by');

// Security and utility middlewares
app.use(helmet());
app.use(
  cors({
    origin: config.security.corsOrigin === '*' ? true : config.security.corsOrigin.split(','),
    credentials: true,
  })
);
app.use(globalRateLimiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser(config.security.cookieSecret));
app.use(hpp());

if (config.isDevelopment) app.use(morgan('dev'));


// Serve static uploads
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// API Routes
app.use(config.app.apiPrefix, apiRoutes);

// Catch-all 404 route
app.use(notFoundHandler);

// Global Error Handler
app.use(errorHandler);

export default app;
