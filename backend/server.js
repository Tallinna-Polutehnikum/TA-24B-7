const express = require('express');
const mysql = require('mysql2/promise');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: 'film_database'
});

app.post('/api/films', async (req, res) => {
  const { title, year, genre, director, description, image } = req.body;

  if (typeof title !== 'string' || !title.trim() || !Number.isInteger(Number(year))) {
    return res.status(400).json({ error: 'A title and valid year are required.' });
  }

  try {
    const [result] = await db.execute(
      `INSERT INTO films (title, year, genre, director, description, image)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title.trim(), Number(year), genre, director, description, image]
    );

    res.status(201).json({
      id: result.insertId, title: title.trim(), year: Number(year),
      genre, director, description, image
    });
  } catch (error) {
    console.error('Failed to save film:', error);
    res.status(500).json({ error: 'Could not save the film.' });
  }
});

app.listen(3000, () => console.log('API listening on port 3000'));