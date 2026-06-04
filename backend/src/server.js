const express = require('express');
const cors = require('cors');
const { pool, initDB } = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/history', async (req, res) => {
  try {
    const { rows } = await pool.query(
      'SELECT * FROM calculations ORDER BY created_at DESC LIMIT 50'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/calculate', async (req, res) => {
  const { expression, result } = req.body;
  if (!expression || result === undefined) {
    return res.status(400).json({ error: 'expression and result are required' });
  }
  try {
    const { rows } = await pool.query(
      'INSERT INTO calculations (expression, result) VALUES ($1, $2) RETURNING *',
      [expression, String(result)]
    );
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/history', async (req, res) => {
  try {
    await pool.query('DELETE FROM calculations');
    res.json({ message: 'History cleared' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/history/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM calculations WHERE id = $1', [req.params.id]);
    res.json({ message: 'Entry deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const start = async () => {
  let retries = 10;
  while (retries) {
    try {
      await initDB();
      break;
    } catch (err) {
      retries -= 1;
      console.log(`DB not ready, retrying... (${retries} left)`);
      await new Promise(r => setTimeout(r, 3000));
    }
  }
  app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
};

start();
