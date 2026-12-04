const { faker } = require('@faker-js/faker');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const descriptions = [
  'A new adventure begins when an unexpected visitor arrives.',
  'Two unlikely allies work together to uncover a long-hidden secret.',
  'A quiet town is changed forever by an extraordinary discovery.',
  'A determined team races against time to save the day.'
];
const movieGenres = ['Drama', 'Comedy', 'Action', 'Adventure', 'Sci-Fi', 'Thriller'];

function atTime(date, hour, minute) {
  const result = new Date(date);
  result.setUTCHours(hour, minute, 0, 0);
  return result;
}

async function main() {
  await prisma.ticket.deleteMany();
  await prisma.showtime.deleteMany();
  await prisma.workingHour.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.cinemaHall.deleteMany();
  await prisma.filmShow.deleteMany();
  await prisma.dayDate.deleteMany();
  await prisma.film.deleteMany();

  await prisma.film.createMany({
    data: Array.from({ length: 10 }, () => ({
      title: faker.book.title(),
      year: faker.number.int({ min: 1980, max: 2026 }),
      genre: faker.helpers.arrayElement(movieGenres),
      director: faker.person.fullName(),
      description: faker.helpers.arrayElement(descriptions),
      image: null
    }))
  });

  await prisma.filmShow.createMany({
    data: Array.from({ length: 10 }, () => ({
      filmname: faker.book.title(),
      genre: faker.helpers.arrayElement(movieGenres),
      duration: faker.number.int({ min: 80, max: 180 }),
      ageRating: faker.helpers.arrayElement(['G', 'PG', 'PG-13', 'R']),
      description: faker.helpers.arrayElement(descriptions)
    }))
  });
  const filmShows = await prisma.filmShow.findMany({ select: { id: true } });

  await prisma.cinemaHall.createMany({
    data: Array.from({ length: 5 }, (_, index) => ({
      hallName: `Hall ${index + 1}`,
      seats: faker.number.int({ min: 60, max: 140 })
    }))
  });
  const halls = await prisma.cinemaHall.findMany({ select: { id: true } });

  await prisma.employee.createMany({
    data: Array.from({ length: 12 }, () => ({
      name: faker.person.fullName(),
      email: faker.internet.email(),
      salary: faker.number
        .int({ min: 180000, max: 420000 })
        .toString()
        .replace(/(\d{2})$/, '.$1'),
      hireDate: faker.date.past({ years: 10 })
    }))
  });
  const employees = await prisma.employee.findMany({ select: { id: true } });

  const today = new Date();
  const calendarDays = Array.from({ length: 30 }, (_, offset) => {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() + offset);
    date.setUTCHours(0, 0, 0, 0);
    return date;
  });

  await prisma.dayDate.createMany({
    data: calendarDays.map(date => ({
      day: date.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' }),
      date
    }))
  });

  await prisma.workingHour.createMany({
    data: calendarDays.slice(0, 14).flatMap(workDate =>
      employees.slice(0, 8).map(employee => ({
        employeeId: employee.id,
        workDate,
        startTime: atTime(workDate, 9, 0),
        endTime: atTime(workDate, 17, 0)
      }))
    )
  });

  const screeningRows = [];
  for (let day = 0; day < 20; day += 1) {
    const showDate = calendarDays[day];
    for (let slot = 0; slot < 6; slot += 1) {
      screeningRows.push({
        filmId: filmShows[(day * 6 + slot) % filmShows.length].id,
        hallId: halls[(day + slot) % halls.length].id,
        showDate,
        startTime: atTime(showDate, 10 + slot * 2, 0),
        endTime: atTime(showDate, 11 + slot * 2, 30),
        price: faker.number.int({ min: 650, max: 1500 }).toString().replace(/(\d{2})$/, '.$1')
      });
    }
  }

  await prisma.showtime.createMany({ data: screeningRows });
  const showtimes = await prisma.showtime.findMany({
    select: { id: true },
    orderBy: { id: 'asc' }
  });
  const ticketRows = showtimes.flatMap(showtime =>
    Array.from({ length: 3 }, (_, ticketIndex) => ({
      showtimeId: showtime.id,
      seatNumber: ticketIndex + 1,
      customerName: faker.person.fullName(),
      customerEmail: faker.internet.email(),
      price: faker.number.int({ min: 650, max: 1500 }).toString().replace(/(\d{2})$/, '.$1')
    }))
  );
  await prisma.ticket.createMany({ data: ticketRows });

  console.log(`Seeded ${showtimes.length} showtimes and ${ticketRows.length} tickets.`);
}

main()
  .catch(error => {
    console.error('Database seeding failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
