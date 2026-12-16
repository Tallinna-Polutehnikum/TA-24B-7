const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { PrismaClient } = require('@prisma/client');
const { parseShowtimeInput, isSameTime, isValidSeatSelection } = require('./ticket-utils');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing. Copy backend/.env.example to backend/.env and configure it.');
  process.exit(1);
}

const app = express();
const prisma = new PrismaClient();
const seatCount = 40;
const ticketPrice = 8;
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'frontend')));

async function findShowtime(db, filmId, hallId, input, includeTickets = false) {
  const select = { id: true, startTime: true, price: true };
  if (includeTickets) select.tickets = { select: { seatNumber: true } };

  const shows = await db.showtime.findMany({
    where: { filmId, hallId, showDate: input.showDate },
    select
  });
  return shows.find(show => isSameTime(show.startTime, input.startTime));
}

async function saveTickets(input, seatNumbers, retry = false) {
  try {
    return await prisma.$transaction(async db => {
      const [film, hall] = await Promise.all([
        db.filmShow.upsert({
          where: { filmname: input.title },
          update: {},
          create: { filmname: input.title },
          select: { id: true }
        }),
        db.cinemaHall.upsert({
          where: { hallName: 'Demo Hall' },
          update: {},
          create: { hallName: 'Demo Hall', seats: seatCount },
          select: { id: true }
        })
      ]);
      const showtime = await findShowtime(db, film.id, hall.id, input)
        || await db.showtime.create({
          data: {
            filmId: film.id,
            hallId: hall.id,
            showDate: input.showDate,
            startTime: input.startTime,
            endTime: input.endTime,
            price: ticketPrice
          },
          select: { id: true, price: true }
        });
      const occupied = await db.ticket.findMany({
        where: { showtimeId: showtime.id, seatNumber: { in: seatNumbers } },
        select: { seatNumber: true }
      });

      if (occupied.length) return { conflictSeats: occupied.map(ticket => ticket.seatNumber) };
      await db.ticket.createMany({
        data: seatNumbers.map(seatNumber => ({ showtimeId: showtime.id, seatNumber, price: showtime.price }))
      });

      return {
        tickets: seatNumbers.map(seatNumber => ({ seatNumber, price: Number(showtime.price) })),
        totalPrice: seatNumbers.length * Number(showtime.price)
      };
    });
  } catch (error) {
    if (error.code === 'P2002' && !retry) return saveTickets(input, seatNumbers, true);
    throw error;
  }
}

app.get('/api/tickets/seats', async (req, res) => {
  const showtimeInput = parseShowtimeInput(req.query.title, req.query.date, req.query.time);
  if (showtimeInput.error) {
    return res.status(400).json({ error: showtimeInput.error });
  }

  try {
    const [film, hall] = await Promise.all([
      prisma.filmShow.findUnique({ where: { filmname: showtimeInput.title }, select: { id: true } }),
      prisma.cinemaHall.findUnique({ where: { hallName: 'Demo Hall' }, select: { id: true } })
    ]);

    if (!film || !hall) {
      return res.json({ occupiedSeats: [], seatCount, price: ticketPrice });
    }

    const showtime = await findShowtime(prisma, film.id, hall.id, showtimeInput, true);
    return res.json({
      occupiedSeats: showtime?.tickets.map(ticket => ticket.seatNumber) ?? [],
      seatCount,
      price: Number(showtime?.price ?? ticketPrice)
    });
  } catch (error) {
    console.error('Failed to load seat availability:', error);
    return res.status(500).json({ error: 'Could not load seat availability.' });
  }
});

app.post('/api/tickets', async (req, res) => {
  const { title, date, time, seatNumbers } = req.body ?? {};
  const showtimeInput = parseShowtimeInput(title, date, time);
  if (showtimeInput.error) {
    return res.status(400).json({ error: showtimeInput.error });
  }

  if (!isValidSeatSelection(seatNumbers, seatCount)) {
    return res.status(400).json({ error: `Select unique seat numbers from 1 to ${seatCount}.` });
  }

  try {
    const result = await saveTickets(showtimeInput, seatNumbers);
    if (result.conflictSeats) {
      return res.status(409).json({
        error: 'One or more selected seats are already occupied. Choose different seats.',
        occupiedSeats: result.conflictSeats
      });
    }

    return res.status(201).json(result);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'One or more selected seats were just booked. Refresh the seat map and try again.'
      });
    }

    console.error('Failed to save tickets:', error);
    return res.status(500).json({ error: 'Could not save the tickets.' });
  }
});

app.get('/api/films', async (_req, res) => {
  try {
    const films = await prisma.film.findMany({
      orderBy: [{ title: 'asc' }, { id: 'asc' }]
    });
    return res.json(films);
  } catch (error) {
    console.error('Failed to load films:', error);
    return res.status(500).json({ error: 'Could not load the films.' });
  }
});

app.post('/api/films', async (req, res) => {
  const { title, year, genre, director, description, image } = req.body;

  if (typeof title !== 'string' || !title.trim() || !Number.isInteger(Number(year))) {
    return res.status(400).json({ error: 'A title and valid year are required.' });
  }

  if (typeof image !== 'string' || !image.trim()) {
    return res.status(400).json({ error: 'A poster image URL is required.' });
  }

  let posterUrl;
  try {
    posterUrl = new URL(image);
  } catch {
    return res.status(400).json({ error: 'Enter a valid poster image URL.' });
  }
  if (posterUrl.protocol !== 'http:' && posterUrl.protocol !== 'https:') {
    return res.status(400).json({ error: 'Poster image URLs must use HTTP or HTTPS.' });
  }

  try {
    const film = await prisma.film.create({
      data: {
        title: title.trim(),
        year: Number(year),
        genre: genre ?? null,
        director: director ?? null,
        description: description ?? null,
        image: image.trim()
      }
    });
    res.status(201).json(film);
  } catch (error) {
    console.error('Failed to save film:', error);
    res.status(500).json({ error: 'Could not save the film.' });
  }
});

app.listen(3000, () => console.log('API listening on port 3000'));