import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import mongoose from 'mongoose';
import itemRoutes from './routes/itemRoutes.js';
import statsRoutes from './routes/statsRoutes.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import { env } from './config/env.js';

const app = express();
app.use(helmet());
app.use(cors({ origin: env.clientUrl }));
app.use(express.json({ limit: '100kb' }));
app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));

app.get('/api/health', (req, res) => res.json({
  success: true,
  data: { status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }
}));
app.use('/api/items', itemRoutes);
app.use('/api/stats', statsRoutes);
app.use(notFound);
app.use(errorHandler);
export default app;
