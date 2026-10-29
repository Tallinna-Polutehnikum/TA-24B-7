# Cinema

A simple cinema-themed movie catalog built with HTML, CSS, and Vue 2. Browse a list of sample films and add movies to the page using the form.

## Features

- Displays movie titles, release years, genres, directors, posters, and descriptions.
- Lets you add a movie to the current page by entering its details.
- Includes a button to scroll back to the top.

## Getting started

No build step or package installation is required.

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
