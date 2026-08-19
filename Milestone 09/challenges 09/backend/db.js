const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const dataDirectory = path.join(__dirname, 'data');
fs.mkdirSync(dataDirectory, { recursive: true });

const db = new Database(path.join(dataDirectory, 'study-sessions.sqlite'));
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS study_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    topic TEXT NOT NULL,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    focus_score INTEGER NOT NULL CHECK (focus_score BETWEEN 1 AND 5),
    notes TEXT NOT NULL DEFAULT '',
    studied_on TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const statements = {
  list: db.prepare(`
    SELECT id, topic, duration_minutes, focus_score, notes, studied_on, created_at, updated_at
    FROM study_sessions
    ORDER BY studied_on DESC, id DESC
  `),
  findById: db.prepare(`
    SELECT id, topic, duration_minutes, focus_score, notes, studied_on, created_at, updated_at
    FROM study_sessions
    WHERE id = ?
  `),
  create: db.prepare(`
    INSERT INTO study_sessions (topic, duration_minutes, focus_score, notes, studied_on)
    VALUES (@topic, @duration_minutes, @focus_score, @notes, @studied_on)
  `),
  update: db.prepare(`
    UPDATE study_sessions
    SET topic = @topic,
        duration_minutes = @duration_minutes,
        focus_score = @focus_score,
        notes = @notes,
        studied_on = @studied_on,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = @id
  `),
  remove: db.prepare('DELETE FROM study_sessions WHERE id = ?')
};

module.exports = { db, statements };
