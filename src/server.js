import express from 'express';
import { config } from './config/env.js';
import { logger } from './utils/logger.js';
import { router } from './routes/ragRoutes.js';

export const app = express();

app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use(router);

if (process.env.NODE_ENV !== 'test') {
  app.listen(config.port, () => {
    logger.info(`RAG Q&A Service running on http://localhost:${config.port}`);
  });
}
