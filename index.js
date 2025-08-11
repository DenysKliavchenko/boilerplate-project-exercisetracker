// index.js — Exercise Tracker (FCC)
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// In-memory дані
// userId -> { _id, username, log: [ { description, duration:Number, date: Date } ] }
const users = new Map();
let nextId = 1;
const genId = () => String(nextId++);

// Головна
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

// 1) Створити користувача
// POST /api/users  (form data: username)
app.post('/api/users', (req, res) => {
  const { username } = req.body || {};
  if (!username || String(username).trim() === '') {
    return res.status(400).json({ error: 'username is required' });
  }
  const _id = genId();
  const user = { _id, username: String(username), log: [] };
  users.set(_id, user);
  return res.json({ username: user.username, _id: user._id });
});

// 2) Отримати всіх користувачів
// GET /api/users
app.get('/api/users', (req, res) => {
  const list = Array.from(users.values()).map(u => ({ username: u.username, _id: u._id }));
  res.json(list);
});

// 3) Додати вправу користувачу
// POST /api/users/:_id/exercises (form: description, duration, [date])
app.post('/api/users/:_id/exercises', (req, res) => {
  const { _id } = req.params;
  const user = users.get(_id);
  if (!user) return res.status(400).json({ error: 'unknown userId' });

  let { description, duration, date } = req.body || {};
  if (!description || String(description).trim() === '') {
    return res.status(400).json({ error: 'description is required' });
  }
  if (duration === undefined || duration === null || String(duration).trim() === '') {
    return res.status(400).json({ error: 'duration is required' });
  }

  // duration -> Number
  duration = Number(duration);
  if (!Number.isFinite(duration)) {
    return res.status(400).json({ error: 'duration must be a number' });
  }

  // date -> Date (optional). Якщо не передано — сьогодні.
  let d;
  if (!date) {
    d = new Date();
  } else {
    const parsed = new Date(date);
    if (isNaN(parsed.getTime())) {
      return res.status(400).json({ error: 'invalid date' });
    }
    d = parsed;
  }

  const entry = { description: String(description), duration, date: d };
  user.log.push(entry);

  return res.json({
    username: user.username,
    description: entry.description,
    duration: entry.duration,
    date: entry.date.toDateString(),
    _id: user._id
  });
});

// 4) Логи користувача з фільтрами
// GET /api/users/:_id/logs?from=yyyy-mm-dd&to=yyyy-mm-dd&limit=number
app.get('/api/users/:_id/logs', (req, res) => {
  const { _id } = req.params;
  const user = users.get(_id);
  if (!user) return res.status(400).json({ error: 'unknown userId' });

  let { from, to, limit } = req.query;

  let fromDate = null;
  let toDate = null;
  if (from) {
    const d = new Date(from);
    if (!isNaN(d.getTime())) fromDate = d;
  }
  if (to) {
    const d = new Date(to);
    if (!isNaN(d.getTime())) toDate = d;
  }
  let filtered = user.log.slice();

  if (fromDate) filtered = filtered.filter(e => e.date >= fromDate);
  if (toDate) filtered = filtered.filter(e => e.date <= toDate);

  if (limit !== undefined) {
    const n = Number(limit);
    if (Number.isFinite(n) && n >= 0) filtered = filtered.slice(0, n);
  }

  const log = filtered.map(e => ({
    description: e.description,
    duration: e.duration,
    date: e.date.toDateString()
  }));

  return res.json({
    username: user.username,
    count: user.log.length,
    _id: user._id,
    log
  });
});

app.listen(port, () => {
  console.log(`Exercise Tracker running on port ${port}`);
});