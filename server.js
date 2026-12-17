'use strict';

const path = require('node:path');
const fs = require('node:fs');
const express = require('express');
const Database = require('better-sqlite3');
const directions = require('./data/directions.json');
const { validateApplication } = require('./server/validation');
const { calculateSubscriptionCost } = require('./server/calculator');

const app = express();
const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const PUBLIC_DIR = path.join(__dirname, 'public');
const DATA_DIR = path.join(__dirname, 'data');
const DB_PATH = process.env.DB_PATH || path.join(DATA_DIR, 'applications.sqlite');
const LIMIT_WINDOW_MS = 15 * 60 * 1000;
const LIMIT_MAX = 5;
const requestCounts = new Map();

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error('Переменная PORT должна содержать корректный номер порта.');
}

fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
const database = new Database(DB_PATH);
database.pragma('journal_mode = WAL');
database.pragma('foreign_keys = ON');
database.pragma('busy_timeout = 5000');
const schemaPath = path.join(DATA_DIR, 'schema.sql');
database.exec(fs.readFileSync(schemaPath, 'utf8'));
const insertDirection = database.prepare('INSERT OR IGNORE INTO directions (id, name) VALUES (?, ?)');
const seedDirections = database.transaction(() => {
  for (const direction of directions) insertDirection.run(direction.id, direction.name);
});
seedDirections();

const saveApplication = database.prepare(`
  INSERT INTO applications (full_name, phone, email, direction_id, consent, created_at)
  VALUES (@fullName, @phone, @email, @direction, 1, @createdAt)
`);

app.disable('x-powered-by');
if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
  next();
});
app.use(express.json({ limit: '8kb', strict: true }));

function limitApplications(req, res, next) {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const current = requestCounts.get(key);
  if (!current || current.expiresAt <= now) {
    requestCounts.set(key, { count: 1, expiresAt: now + LIMIT_WINDOW_MS });
    return next();
  }
  if (current.count >= LIMIT_MAX) {
    res.setHeader('Retry-After', String(Math.max(1, Math.ceil((current.expiresAt - now) / 1000))));
    return res.status(429).json({ message: 'Слишком много попыток отправки. Попробуйте позже.' });
  }
  current.count += 1;
  return next();
}

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, value] of requestCounts.entries()) {
    if (value.expiresAt <= now) requestCounts.delete(key);
  }
}, LIMIT_WINDOW_MS);
cleanupTimer.unref();

app.get('/api/health', (req, res) => {
  const databaseReady = database.prepare('SELECT 1 AS ok').get().ok === 1;
  res.json({ status: databaseReady ? 'ok' : 'error', database: databaseReady ? 'подключена' : 'недоступна' });
});

app.get('/api/directions', (req, res) => {
  res.json(directions);
});

app.post('/api/calculate', (req, res) => {
  const { direction, level, lessons } = req.body || {};
  try {
    const result = calculateSubscriptionCost(directions, direction, level, lessons);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

app.post('/api/applications', limitApplications, (req, res, next) => {
  try {
    const { values, errors } = validateApplication(req.body);
    if (!values) return res.status(400).json({ message: 'Проверьте заполнение формы.', errors });
    const result = saveApplication.run({ ...values, createdAt: new Date().toISOString() });
    return res.status(201).json({ message: 'Заявка успешно сохранена. Мы свяжемся с вами для уточнения деталей.', applicationId: Number(result.lastInsertRowid) });
  } catch (error) {
    return next(error);
  }
});

app.use(express.static(PUBLIC_DIR, { extensions: ['html'], dotfiles: 'deny', etag: true, maxAge: process.env.NODE_ENV === 'production' ? '1h' : 0 }));
app.use((req, res) => res.status(404).sendFile(path.join(PUBLIC_DIR, '404.html')));
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error?.type === 'entity.too.large') return res.status(413).json({ message: 'Размер отправленных данных слишком велик.' });
  if (error instanceof SyntaxError && error.status === 400 && 'body' in error) return res.status(400).json({ message: 'Передан некорректный JSON.' });
  console.error('Ошибка сервера:', error);
  return res.status(500).json({ message: 'Не удалось обработать запрос. Попробуйте позже.' });
});

const server = app.listen(PORT, () => console.log(`Сайт «Ритм жизни» запущен: http://localhost:${PORT}`));
function shutdown() {
  clearInterval(cleanupTimer);
  server.close(() => { database.close(); process.exit(0); });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
