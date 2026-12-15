const { faker } = require('@faker-js/faker');
const { PrismaClient } = require('@prisma/client');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const prisma = new PrismaClient();
const descriptions = [
  'A new adventure begins when an unexpected visitor arrives.',
  'Two unlikely allies work together to uncover a long-hidden secret.',
  'A quiet town is changed forever by an extraordinary discovery.',
  'A determined team races against time to save the day.'
];
const movieGenres = ['Drama', 'Comedy', 'Action', 'Adventure', 'Sci-Fi', 'Thriller'];
const catalogueFilms = [
  {
    title: 'The Shawshank Redemption',
    year: 1994,
    genre: 'Drama',
    director: 'Frank Darabont',
    image: 'https://upload.wikimedia.org/wikipedia/en/8/81/ShawshankRedemptionMoviePoster.jpg',
    description: 'Two imprisoned men form a friendship over many years.'
  },
  {
    title: 'The Godfather',
    year: 1972,
    genre: 'Crime',
    director: 'Francis Ford Coppola',
    image: 'https://upload.wikimedia.org/wikipedia/en/1/1c/Godfather_ver1.jpg',
    description: 'The aging patriarch of an organized crime dynasty transfers control of his empire.'
  },
  {
    title: 'The Dark Knight',
    year: 2008,
    genre: 'Action',
    director: 'Christopher Nolan',
    image: 'https://m.media-amazon.com/images/M/MV5BMTMxNTMwODM0NF5BMl5BanBnXkFtZTcwODAyMTk2Mw@@._V1_FMjpg_UX1000_.jpg',
    description: 'Batman faces a criminal mastermind known as the Joker.'
  },
  {
    title: 'Pulp Fiction',
    year: 1994,
    genre: 'Crime',
    director: 'Quentin Tarantino',
    image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQOxE5mXjsAWnWYMTrts-w6lDT2QkUx-B4MlwRVa0XU5_Ctr-0t9dEzYlE&s=10',
    description: 'Several interconnected stories unfold in Los Angeles.'
  },
  {
    title: 'Interstellar',
    year: 2014,
    genre: 'Sci-Fi',
    director: 'Christopher Nolan',
    image: 'https://upload.wikimedia.org/wikipedia/en/b/bc/Interstellar_film_poster.jpg',
    description: 'Explorers travel through a wormhole in search of a new home for humanity.'
  },
  {
    title: 'The Matrix',
    year: 1999,
    genre: 'Sci-Fi',
    director: 'The Wachowskis',
    image: 'https://upload.wikimedia.org/wikipedia/en/d/db/The_Matrix.png',
    description: 'A hacker discovers that reality is not what it seems.'
  },
  {
    title: 'Forrest Gump',
    year: 1994,
    genre: 'Drama',
    director: 'Robert Zemeckis',
    image: 'https://upload.wikimedia.org/wikipedia/en/6/67/Forrest_Gump_poster.jpg',
    description: 'A man with a kind heart witnesses defining moments in American history.'
  },
  {
    title: 'Jaws',
    year: 1975,
    genre: 'Thriller',
    director: 'Steven Spielberg',
    image: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/4/40/Jaws_movie_poster.jpg/500px-Jaws_movie_poster.jpg',
    description: 'A police chief, a marine biologist, and a fisherman hunt a great white shark.'
  },
  {
    title: 'Back to the Future',
    year: 1985,
    genre: 'Sci-Fi',
    director: 'Robert Zemeckis',
    image: 'https://upload.wikimedia.org/wikipedia/en/d/d2/Back_to_the_Future.jpg',
    description: 'A teenager travels back in time and must ensure his parents meet.'
  },
  {
    title: 'Jurassic Park',
    year: 1993,
    genre: 'Adventure',
    director: 'Steven Spielberg',
    image: 'https://upload.wikimedia.org/wikipedia/en/e/e7/Jurassic_Park_poster.jpg',
    description: 'Visitors encounter living dinosaurs at a theme park built on a remote island.'
  },
  {
    title: 'Finding Nemo',
    year: 2003,
    genre: 'Animation',
    director: 'Andrew Stanton',
    image: 'https://upload.wikimedia.org/wikipedia/en/2/29/Finding_Nemo.jpg',
    description: 'A clownfish crosses the ocean to find his missing son.'
  },
  {
    title: 'Toy Story',
    year: 1995,
    genre: 'Animation',
    director: 'John Lasseter',
    image: 'https://upload.wikimedia.org/wikipedia/en/1/13/Toy_Story.jpg',
    description: 'A cowboy doll and a space ranger learn to get along.'
  },
  {
    title: 'E.T. the Extra-Terrestrial',
    year: 1982,
    genre: 'Sci-Fi',
    director: 'Steven Spielberg',
    image: 'https://upload.wikimedia.org/wikipedia/en/6/66/E_t_the_extra_terrestrial_ver3.jpg',
    description: 'A boy helps a stranded visitor from another world return home.'
  }
];

function atTime(date, hour, minute) {
  const result = new Date(date);
  result.setUTCHours(hour, minute, 0, 0);
  return result;
}

async function seedCatalogueFilms() {
  await prisma.film.deleteMany({
    where: { OR: [{ image: null }, { image: '' }] }
  });

  for (const film of catalogueFilms) {
    const existing = await prisma.film.findFirst({
      where: { title: film.title },
      select: { id: true }
    });

    if (existing) {
      await prisma.film.update({ where: { id: existing.id }, data: film });
    } else {
      await prisma.film.create({ data: film });
    }
  }
}

async function main() {
  if (process.argv.includes('--catalogue-only')) {
    await seedCatalogueFilms();
    console.log(`Seeded ${catalogueFilms.length} catalogue films.`);
    return;
  }

  await prisma.ticket.deleteMany();
  await prisma.showtime.deleteMany();
  await prisma.workingHour.deleteMany();
  await prisma.employee.deleteMany();
  await prisma.cinemaHall.deleteMany();
  await prisma.filmShow.deleteMany();
  await prisma.dayDate.deleteMany();
  await prisma.film.deleteMany();

  await seedCatalogueFilms();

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
