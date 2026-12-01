import { createApp, logger } from './app.js';
import { env } from './config/env.js';
import { closePool, pool } from './config/database.js';
import { startJobs, stopJobs } from './jobs/index.js';

const app = createApp();

async function start() {
  await pool.query('SELECT 1'); // fail fast if the database is unreachable
  const server = app.listen(env.port, () => {
    logger.info(`Hospitalia API listening on :${env.port} (${env.nodeEnv})`);
  });
  startJobs();

  let closing = false;
  const shutdown = (signal) => {
    if (closing) return;
    closing = true;
    logger.info(`${signal} received, shutting down`);
    stopJobs();
    server.close(async () => {
      await closePool();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref(); // hard stop if connections hang
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

process.on('unhandledRejection', (err) => {
  logger.error({ err }, 'Unhandled promise rejection');
});

start().catch((err) => {
  logger.error({ err }, 'Failed to start server');
  process.exit(1);
});
