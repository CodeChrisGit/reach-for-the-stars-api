// Loads .env once and fails fast when a required key is missing.
require('dotenv').config({ quiet: true });

const DATABASE_KEYS = ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD'];
const databaseUrl = process.env.DATABASE_URL && process.env.DATABASE_URL.trim();
const REQUIRED = [
  ...(databaseUrl ? [] : DATABASE_KEYS),
  'HUB_API_KEY',
  'JWT_SECRET',
  'CORS_ORIGINS',
];
const missing = REQUIRED.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(
    `Missing required .env keys: ${missing.join(', ')}. ` +
      'Copy .env.example to .env and fill in your own values.'
  );
}

const nodeEnv = process.env.NODE_ENV || 'development';

function testDatabaseName(name) {
  return name.endsWith('_test') ? name : `${name}_test`;
}

function parseDatabaseUrl(url) {
  const parsed = new URL(url);
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    throw new Error('DATABASE_URL must use the postgres or postgresql protocol.');
  }
  const name = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));
  if (!name) throw new Error('DATABASE_URL must include a database name.');
  return { parsed, name };
}

let databaseName = process.env.DB_NAME || null;
let resolvedDatabaseUrl = databaseUrl || null;
if (resolvedDatabaseUrl) {
  const { parsed, name } = parseDatabaseUrl(resolvedDatabaseUrl);
  databaseName = name;
  if (nodeEnv === 'test') {
    databaseName = testDatabaseName(name);
    parsed.pathname = `/${encodeURIComponent(databaseName)}`;
    resolvedDatabaseUrl = parsed.toString();
    process.env.DATABASE_URL = resolvedDatabaseUrl;
  }
} else if (nodeEnv === 'test') {
  databaseName = testDatabaseName(databaseName);
}

module.exports = {
  nodeEnv,
  port: Number(process.env.PORT) || 3001,
  bcryptRounds: 10,
  hubApiKey: process.env.HUB_API_KEY,
  corsOrigins: process.env.CORS_ORIGINS.split(',').map((origin) => origin.trim()).filter(Boolean),
  jwt: {
    secret: process.env.JWT_SECRET,
    expiresIn: process.env.JWT_EXPIRES_IN || '1h',
  },
  db: {
    url: resolvedDatabaseUrl,
    ssl: process.env.DB_SSL === 'true',
    host: process.env.DB_HOST,
    port: process.env.DB_PORT ? Number(process.env.DB_PORT) : undefined,
    name: databaseName,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
  },
};
