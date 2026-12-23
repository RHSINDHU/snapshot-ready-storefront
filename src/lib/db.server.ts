import mysql from 'mysql2/promise';

// Connection pool for the ALORII store database (AWS RDS MySQL).
// Server-only: only import this from *.server.ts modules or inside server handlers.
let pool: mysql.Pool | undefined;

export function storePool() {
  if (pool) return pool;
  const host = process.env['DB_HOST'];
  const user = process.env['DB_USERNAME'];
  const database = process.env['DB_NAME'];
  if (!host || !user || !database) {
    throw new Error('The store database is not configured. Set DB_HOST, DB_USERNAME, DB_NAME and DB_PASSWORD.');
  }
  pool = mysql.createPool({
    host,
    port: Number(process.env['DB_PORT'] ?? 3306),
    user,
    password: process.env['DB_PASSWORD'] ?? '',
    database,
    waitForConnections: true,
    connectionLimit: 5,
    enableKeepAlive: true,
  });
  return pool;
}
