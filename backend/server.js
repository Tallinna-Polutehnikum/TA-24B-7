const express = require('express');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { PrismaClient } = require('@prisma/client');
const { isValidEmail, sendTicketConfirmation } = require('./ticket-email');
const {
  parseShowtimeInput,
  isSameTime,
  isValidSeatSelection,
  isValidHoldToken
} = require('./ticket-utils');

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing. Copy backend/.env.example to backend/.env and configure it.');
  process.exit(1);
}

const app = express();
const prisma = new PrismaClient();
const seatCount = 40;
const ticketPrice = 8;
const seatHoldDurationMs = 15 * 60 * 1000;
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

async function findOrCreateShowtime(db, input) {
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
  return await findShowtime(db, film.id, hall.id, input)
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
}

async function lockShowtime(db, showtimeId) {
  await db.$queryRaw`SELECT id FROM showtimes WHERE id = ${showtimeId} FOR UPDATE`;
}

async function reserveSeats(input, seatNumbers, holdToken, retry = false) {
  try {
    return await prisma.$transaction(async db => {
      const showtime = await findOrCreateShowtime(db, input);
      await lockShowtime(db, showtime.id);
      const now = new Date();
      await db.seatHold.deleteMany({
        where: { showtimeId: showtime.id, expiresAt: { lte: now } }
      });

      const [occupied, activeHolds] = await Promise.all([
        db.ticket.findMany({
          where: { showtimeId: showtime.id, seatNumber: { in: seatNumbers } },
          select: { seatNumber: true }
        }),
        db.seatHold.findMany({
          where: { showtimeId: showtime.id, seatNumber: { in: seatNumbers } },
          select: { id: true, seatNumber: true, holdToken: true }
        })
      ]);
      const conflicts = new Set(occupied.map(ticket => ticket.seatNumber));
      for (const hold of activeHolds) {
        if (hold.holdToken !== holdToken) conflicts.add(hold.seatNumber);
      }
      if (conflicts.size) return { conflictSeats: [...conflicts] };

      const ownHolds = activeHolds.filter(hold => hold.holdToken === holdToken);
      const ownSeatNumbers = new Set(ownHolds.map(hold => hold.seatNumber));
      const expiresAt = new Date(now.getTime() + seatHoldDurationMs);
      await db.seatHold.deleteMany({
        where: {
          showtimeId: showtime.id,
          holdToken,
          seatNumber: { notIn: seatNumbers }
        }
      });
      if (ownHolds.length) {
        await db.seatHold.updateMany({
          where: { id: { in: ownHolds.map(hold => hold.id) } },
          data: { expiresAt }
        });
      }
      const newSeats = seatNumbers.filter(seatNumber => !ownSeatNumbers.has(seatNumber));
      if (newSeats.length) {
        await db.seatHold.createMany({
          data: newSeats.map(seatNumber => ({
            showtimeId: showtime.id,
            seatNumber,
            holdToken,
            expiresAt
          }))
        });
      }

      return { holdToken, expiresAt };
    }, { isolationLevel: 'ReadCommitted' });
  } catch (error) {
    if (error.code === 'P2002' && !retry) return reserveSeats(input, seatNumbers, holdToken, true);
    throw error;
  }
}

async function saveTickets(input, seatNumbers, holdToken, customerDetails, retry = false) {
  try {
    return await prisma.$transaction(async db => {
      const showtime = await findOrCreateShowtime(db, input);
      await lockShowtime(db, showtime.id);
      const now = new Date();
      await db.seatHold.deleteMany({
        where: { showtimeId: showtime.id, expiresAt: { lte: now } }
      });
      const occupied = await db.ticket.findMany({
        where: { showtimeId: showtime.id, seatNumber: { in: seatNumbers } },
        select: { seatNumber: true }
      });
      const ownedHolds = await db.seatHold.findMany({
        where: {
          showtimeId: showtime.id,
          seatNumber: { in: seatNumbers },
          holdToken,
          expiresAt: { gt: now }
        },
        select: { seatNumber: true }
      });

      const ownedSeats = new Set(ownedHolds.map(hold => hold.seatNumber));
      const conflictSeats = new Set(occupied.map(ticket => ticket.seatNumber));
      for (const seatNumber of seatNumbers) {
        if (!ownedSeats.has(seatNumber)) conflictSeats.add(seatNumber);
      }
      if (conflictSeats.size) return { conflictSeats: [...conflictSeats] };

      await db.ticket.createMany({
        data: seatNumbers.map(seatNumber => ({
          showtimeId: showtime.id,
          seatNumber,
          customerName: customerDetails.name,
          customerEmail: customerDetails.email,
          price: showtime.price
        }))
      });
      await db.seatHold.deleteMany({
        where: { showtimeId: showtime.id, seatNumber: { in: seatNumbers }, holdToken }
      });

      return {
        tickets: seatNumbers.map(seatNumber => ({ seatNumber, price: Number(showtime.price) })),
        totalPrice: seatNumbers.length * Number(showtime.price)
      };
    }, { isolationLevel: 'ReadCommitted' });
  } catch (error) {
    if (error.code === 'P2002' && !retry) {
      return saveTickets(input, seatNumbers, holdToken, customerDetails, true);
    }
    throw error;
  }
}

app.get('/api/tickets/seats', async (req, res) => {
  const showtimeInput = parseShowtimeInput(req.query.title, req.query.date, req.query.time);
  if (showtimeInput.error) {
    return res.status(400).json({ error: showtimeInput.error });
  }
  const holdToken = req.query.holdToken;
  if (holdToken !== undefined && !isValidHoldToken(holdToken)) {
    return res.status(400).json({ error: 'Invalid seat hold token.' });
  }

  try {
    const [film, hall] = await Promise.all([
      prisma.filmShow.findUnique({ where: { filmname: showtimeInput.title }, select: { id: true } }),
      prisma.cinemaHall.findUnique({ where: { hallName: 'Demo Hall' }, select: { id: true } })
    ]);

    if (!film || !hall) {
      return res.json({ occupiedSeats: [], heldSeats: [], ownHeldSeats: [], seatCount, price: ticketPrice });
    }

    const showtime = await findShowtime(prisma, film.id, hall.id, showtimeInput, true);
    if (!showtime) {
      return res.json({ occupiedSeats: [], heldSeats: [], ownHeldSeats: [], seatCount, price: ticketPrice });
    }

    const now = new Date();
    await prisma.seatHold.deleteMany({
      where: { showtimeId: showtime.id, expiresAt: { lte: now } }
    });
    const holds = await prisma.seatHold.findMany({
      where: { showtimeId: showtime.id, expiresAt: { gt: now } },
      select: { seatNumber: true, holdToken: true }
    });
    return res.json({
      occupiedSeats: showtime.tickets.map(ticket => ticket.seatNumber),
      heldSeats: holds.filter(hold => hold.holdToken !== holdToken).map(hold => hold.seatNumber),
      ownHeldSeats: holds.filter(hold => hold.holdToken === holdToken).map(hold => hold.seatNumber),
      seatCount,
      price: Number(showtime.price)
    });
  } catch (error) {
    console.error('Failed to load seat availability:', error);
    return res.status(500).json({ error: 'Could not load seat availability.' });
  }
});

app.post('/api/tickets/holds', async (req, res) => {
  const { title, date, time, seatNumbers, holdToken } = req.body ?? {};
  const showtimeInput = parseShowtimeInput(title, date, time);
  if (showtimeInput.error) {
    return res.status(400).json({ error: showtimeInput.error });
  }
  if (!isValidSeatSelection(seatNumbers, seatCount)) {
    return res.status(400).json({ error: `Select unique seat numbers from 1 to ${seatCount}.` });
  }
  if (!isValidHoldToken(holdToken)) {
    return res.status(400).json({ error: 'A valid seat hold token is required.' });
  }

  try {
    const result = await reserveSeats(showtimeInput, seatNumbers, holdToken);
    if (result.conflictSeats) {
      return res.status(409).json({
        error: 'One or more selected seats are no longer available. Choose different seats.',
        unavailableSeats: result.conflictSeats
      });
    }
    return res.status(201).json(result);
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({
        error: 'One or more selected seats were just held by someone else. Refresh the seat map and try again.'
      });
    }

    console.error('Failed to hold seats:', error);
    return res.status(500).json({ error: 'Could not hold the selected seats.' });
  }
});

app.post('/api/tickets', async (req, res) => {
  const { title, date, time, seatNumbers, holdToken, customerName, customerEmail } = req.body ?? {};
  const showtimeInput = parseShowtimeInput(title, date, time);
  if (showtimeInput.error) {
    return res.status(400).json({ error: showtimeInput.error });
  }
  const name = typeof customerName === 'string' ? customerName.trim() : '';
  if (!name || name.length > 100) {
    return res.status(400).json({ error: 'Enter a name of 1 to 100 characters.' });
  }
  const email = typeof customerEmail === 'string' ? customerEmail.trim() : '';
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Enter a valid email address (maximum 150 characters).' });
  }
  if (!isValidSeatSelection(seatNumbers, seatCount)) {
    return res.status(400).json({ error: `Select unique seat numbers from 1 to ${seatCount}.` });
  }
  if (!isValidHoldToken(holdToken)) {
    return res.status(400).json({ error: 'Your seat hold has expired. Return to seat selection and try again.' });
  }

  try {
    const customerDetails = { name, email };
    const result = await saveTickets(showtimeInput, seatNumbers, holdToken, customerDetails);
    if (result.conflictSeats) {
      return res.status(409).json({
        error: 'Your seat hold expired or the seats are no longer available. Return to seat selection.',
        unavailableSeats: result.conflictSeats
      });
    }
    try {
      await sendTicketConfirmation({
        ...customerDetails,
        title: showtimeInput.title,
        date,
        time,
        tickets: result.tickets,
        totalPrice: result.totalPrice
      });
      return res.status(201).json({ ...result, emailSent: true });
    } catch (emailError) {
      console.error('Failed to send ticket confirmation email:', emailError.message);
      return res.status(201).json({
        ...result,
        emailSent: false,
        emailError: 'Confirmation email could not be sent. Check SMTP settings in backend/.env.'
      });
    }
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

app.listen(3000, '127.0.0.1', () => console.log('API listening on port 3000'));