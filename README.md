# Golden Cinema

This project is the Golden Cinema website, inspired by Apollo Kino.

This document describes what were used in this project, feature list, guides how to run a project below and Project structure.

Built with HTML, CSS, and Vue.js. The backend uses JavaScript (Node.js) and Prisma ORM: Prisma provides a typed schema and repeatable migrations for the cinema database while keeping database access in JavaScript.
## Features

### Done

- Displays movie titles, release years, genres, directors, posters, and descriptions.
- Lets you add a movie to the current page by entering its details.
- Simulates ticket purchases by saving selected seats in the database and marking booked seats as occupied; no payment is processed.
- Holds selected seats for 15 minutes while the customer completes the demo checkout.
- Sends ticket confirmations by email after booking (SMTP configuration required).
- Searches the movie catalogue by film name.
- Includes a button to scroll back to the top.

### Undone or planned
- Developer mode
- Slideshow banners on the home page
- Screening schedules
- Checkout and ticket payments
- Sending tickets as QR codes
- Movie lists by genre
- add translator to estonian and russian
## Getting started

In Windows PowerShell, use `npm.cmd` instead of `npm` to avoid PowerShell's script execution policy blocking `npm.ps1`.

1. Clone or download this repository.
2. From the repository root, start the MySQL database with `docker compose up -d`. If port 3306 is already in use, set a different host port first (for example, `$env:MYSQL_PORT = "3307"` in PowerShell) and use that same port in both database URLs in `backend/.env`.
3. In `backend/`, copy `.env.example` to `.env` (in PowerShell, run `Copy-Item .env.example .env`), then install dependencies with `npm.cmd install` (or `npm install` on macOS/Linux). The regular URL uses the application user; the separate root URL is only for Prisma's local migration shadow database, which Compose initializes separately.
   Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, and `SMTP_FROM` in `backend/.env` to enable ticket emails. Use `SMTP_SECURE=true` with port 465 and `SMTP_SECURE=false` with port 587. Set `SMTP_USER` and `SMTP_PASS` when your mail provider requires authentication; keep credentials private.
4. Run `npm.cmd run db:migrate -- --name init` to create the tables from the Prisma schema.
   Existing databases should run `npm.cmd run db:migrate` to apply new migrations such as temporary seat holds.
5. Run `npm.cmd run db:seed` to reset and load demo records, including the built-in movies, 120 showtimes, and 360 tickets. To refresh the catalogue and remove films without poster URLs while preserving the rest of the database, run `npm.cmd run db:seed:catalogue` instead.
6. Run `npm.cmd start` in `backend/`, then open `http://localhost:3000`.

The database stores its data in the named `cinema_db_data` Docker volume. The movie catalogue and newly added films are loaded from the database through the backend API. Vue 3 is loaded from a CDN, so an internet connection is needed.

The Prisma schema covers both the film catalogue and cinema scheduling tables from the existing SQL files. `working_hours.employee_id` is now a nullable foreign key to `employees.id`; this missing relationship is also present in the schedule SQL schema.

## Database indexes

The Prisma schema adds these indexes for database-backed catalogue and scheduling queries. Existing primary-key and foreign-key indexes are retained.

- `films.title` — supports exact and prefix title lookups on the movie catalogue.
- `films.genre` — supports filtering the movie catalogue by genre.
- `films.year` — supports filtering or ordering the catalogue by release year.
- `films_show.filmname` — supports finding a film by name when loading its screening schedule.
- `day_date.date` — supports looking up the calendar entry for a selected date.
- `showtimes(show_date, start_time)` — supports fetching a day's screenings in start-time order.

## Caching plan

- Cache the first page of catalogue results and common title/genre/year-filtered results for 60 seconds; clear affected entries whenever a film is created, edited, or deleted.
- Cache the day's screening schedule for 60 seconds; clear it whenever a screening is created, edited, or deleted.
- Do not cache seat availability, or keep it for at most 5 seconds; invalidate it immediately after a ticket is booked or cancelled.

## Project structure

```text
.
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   ├── schema.prisma
│   │   └── seed.js
│   ├── film_name.sql
│   └── schedulesql.sql
├── docker-compose.yml
└── frontend/
    ├── index.html
    ├── script.js
    ├── style.css
    └── src/
```
