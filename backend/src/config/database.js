import mysql from 'mysql2/promise';
import { env } from './env.js';

export const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  allowPublicKeyRetrieval: env.db.allowPublicKeyRetrieval,
  waitForConnections: true,
  connectionLimit: env.db.poolSize,
  queueLimit: 0,
  charset: 'utf8mb4',
  timezone: 'Z',
  decimalNumbers: true, // DECIMAL columns come back as JS numbers
  namedPlaceholders: false,
});

// Every connection stores and reads timestamps in UTC.
pool.pool.on('connection', (conn) => {
  conn.query("SET time_zone = '+00:00'");
});

/** Run `fn(conn)` inside a transaction; commits on success, rolls back on any error. */
export async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    try {
      await conn.rollback();
    } catch {
      /* connection already broken */
    }
    throw err;
  } finally {
    conn.release();
  }
}

/** Executor helper: use a transaction connection when supplied, otherwise the pool. */
export function exec(conn) {
  return conn ?? pool;
}

export async function closePool() {
  await pool.end();
}
