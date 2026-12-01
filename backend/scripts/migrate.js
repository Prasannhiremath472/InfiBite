import { runMigrations } from '../src/database/migrator.js';

runMigrations().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
