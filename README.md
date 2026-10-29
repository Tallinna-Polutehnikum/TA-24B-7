# Cinema

This project is the Bradar Cinema website, inspired by Apollo Kino.

This document describes what were used in this project, feature list, guides how to run a project below and Project structure.

Built with HTML, CSS, and Vue.js.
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
## Getting started

1. Clone or download this repository.
2. Open `frontend/index.html` in a web browser.

The page loads Vue 2 from a CDN, so an internet connection is needed. Movies added through the form are held in the page's in-memory state and are not saved after reloading.

## Project structure

```text
.
├── backend/
│   ├── film_name.sql
│   └── schedulesql.sql
└── frontend/
    ├── index.html
    ├── script.js
    ├── style.css
    └── src/
```

The frontend currently uses sample movie data defined in `frontend/script.js`. The SQL files contain MySQL database table definitions and sample film records, but they are not currently connected to the frontend.

## Database scripts

The scripts in `backend/` are intended for MySQL:

- `film_name.sql` creates a `film_database` database and a `films` table with sample records.
- `schedulesql.sql` defines tables for films, cinema halls, showtimes, tickets, employees, and working hours.

Run these scripts in a MySQL environment if you want to explore the database setup. The current web page does not read from or write to this database.
