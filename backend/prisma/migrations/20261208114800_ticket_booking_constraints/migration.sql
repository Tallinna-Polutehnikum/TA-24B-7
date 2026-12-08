-- CreateIndex
CREATE UNIQUE INDEX `cinema_halls_hall_name_key` ON `cinema_halls`(`hall_name`);

-- CreateIndex
CREATE UNIQUE INDEX `films_show_filmname_key` ON `films_show`(`filmname`);

-- CreateIndex
CREATE UNIQUE INDEX `showtimes_film_id_hall_id_show_date_start_time_key` ON `showtimes`(`film_id`, `hall_id`, `show_date`, `start_time`);

-- CreateIndex
CREATE UNIQUE INDEX `tickets_showtime_id_seat_number_key` ON `tickets`(`showtime_id`, `seat_number`);
