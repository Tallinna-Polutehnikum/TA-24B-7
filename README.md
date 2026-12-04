# Cinema

This project is the Bradar Cinema website, inspired by Apollo Kino.

This document describes what were used in this project, feature list, guides how to run a project below and Project structure.

Built with HTML, CSS, and Vue.js. The backend uses JavaScript (Node.js) and Prisma ORM: Prisma provides a typed schema and repeatable migrations for the cinema database while keeping database access in JavaScript.
## Features

### Done

- Displays movie titles, release years, genres, directors, posters, and descriptions.
- Lets you add a movie to the current page by entering its details.
- Includes a button to scroll back to the top.

### Undone or planned
- Developer mode
- Slideshow banners on the home page
- Screening schedules
- Screening selection and seat picker
- search bar
- Checkout and ticket payments
- Sending tickets by email or as QR codes
- Movie lists by genre
- add translator to estonian and russian
## Getting started

In Windows PowerShell, use `npm.cmd` instead of `npm` to avoid PowerShell's script execution policy blocking `npm.ps1`.

1. Clone or download this repository.
2. From the repository root, start the MySQL database with `docker compose up -d`.
3. In `backend/`, copy `.env.example` to `.env` (in PowerShell, run `Copy-Item .env.example .env`), then install dependencies with `npm.cmd install` (or `npm install` on macOS/Linux). The regular URL uses the application user; the separate root URL is only for Prisma's local migration shadow database, which Compose initializes separately.
4. Run `npm.cmd run db:migrate -- --name init` to create the tables from the Prisma schema.
5. Run `npm.cmd run db:seed` to load demo records, including 120 showtimes and 360 tickets.
6. Run `npm.cmd start` in `backend/`, then open `http://localhost:3000`.

The database stores its data in the named `cinema_db_data` Docker volume. The page loads Vue 2 from a CDN, so an internet connection is needed. Movies added through the form are saved through the backend API.

The Prisma schema covers both the film catalogue and cinema scheduling tables from the existing SQL files. `working_hours.employee_id` is now a nullable foreign key to `employees.id`; this missing relationship is also present in the schedule SQL schema.

## Project structure

```text
.
├── backend/
│   ├── prisma/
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
