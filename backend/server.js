const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { PrismaClient } = require('@prisma/client');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing. Copy backend/.env.example to backend/.env and configure it.');
  process.exit(1);
}

const app = express();
const prisma = new PrismaClient();
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.post('/api/films', async (req, res) => {
  const { title, year, genre, director, description, image } = req.body;

  if (typeof title !== 'string' || !title.trim() || !Number.isInteger(Number(year))) {
    return res.status(400).json({ error: 'A title and valid year are required.' });
  }

  try {
    const film = await prisma.film.create({
      data: {
        title: title.trim(),
        year: Number(year),
        genre: genre ?? null,
        director: director ?? null,
        description: description ?? null,
        image: image ?? null
      }
    });
    res.status(201).json(film);
  } catch (error) {
    console.error('Failed to save film:', error);
    res.status(500).json({ error: 'Could not save the film.' });
  }
});

app.listen(3000, () => console.log('API listening on port 3000'));