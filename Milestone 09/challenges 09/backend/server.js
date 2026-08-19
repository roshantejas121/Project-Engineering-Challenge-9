require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { statements } = require('./db');

const app = express();
const port = Number(process.env.PORT) || 3000;

app.use(cors());
app.use(express.json({ limit: '10kb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'study-session-log-api' });
});

function validateSession(payload) {
  const topic = typeof payload.topic === 'string' ? payload.topic.trim() : '';
  const notes = typeof payload.notes === 'string' ? payload.notes.trim() : '';
  const studiedOn = typeof payload.studied_on === 'string' ? payload.studied_on : '';
  const durationMinutes = Number(payload.duration_minutes);
  const focusScore = Number(payload.focus_score);

  const errors = {};
  if (!topic || topic.length > 80) {
    errors.topic = 'Topic is required and must be 80 characters or fewer.';
  }
  if (!Number.isInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 1440) {
    errors.duration_minutes = 'Duration must be a whole number between 1 and 1440 minutes.';
  }
  if (!Number.isInteger(focusScore) || focusScore < 1 || focusScore > 5) {
    errors.focus_score = 'Focus score must be a whole number from 1 to 5.';
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(studiedOn) || Number.isNaN(Date.parse(`${studiedOn}T00:00:00Z`))) {
    errors.studied_on = 'Study date must use the YYYY-MM-DD format.';
  }
  if (notes.length > 500) {
    errors.notes = 'Notes must be 500 characters or fewer.';
  }

  return {
    errors,
    values: {
      topic,
      duration_minutes: durationMinutes,
      focus_score: focusScore,
      notes,
      studied_on: studiedOn
    }
  };
}

// CREATE: add a new study session.
app.post('/sessions', (req, res) => {
  const { errors, values } = validateSession(req.body || {});
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ error: 'Validation failed.', fields: errors });
  }

  const result = statements.create.run(values);
  const session = statements.findById.get(result.lastInsertRowid);
  return res.status(201).json(session);
});

// READ: return every saved study session.
app.get('/sessions', (req, res) => {
  res.json(statements.list.all());
});

// UPDATE: replace the editable fields on one session.
app.put('/sessions/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Session id must be a positive integer.' });
  }
  if (!statements.findById.get(id)) {
    return res.status(404).json({ error: 'Study session not found.' });
  }

  const { errors, values } = validateSession(req.body || {});
  if (Object.keys(errors).length > 0) {
    return res.status(400).json({ error: 'Validation failed.', fields: errors });
  }

  statements.update.run({ ...values, id });
  return res.json(statements.findById.get(id));
});

// DELETE: permanently remove one session.
app.delete('/sessions/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return res.status(400).json({ error: 'Session id must be a positive integer.' });
  }

  const result = statements.remove.run(id);
  if (result.changes === 0) {
    return res.status(404).json({ error: 'Study session not found.' });
  }
  return res.status(204).send();
});

app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ error: 'Request body must be valid JSON.' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Unexpected server error.' });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Study Session Log API listening on port ${port}`);
  });
}

module.exports = app;
