-- CreateIndex
CREATE INDEX `day_date_date_idx` ON `day_date`(`date`);

-- CreateIndex
CREATE INDEX `films_title_idx` ON `films`(`title`);

-- CreateIndex
CREATE INDEX `films_genre_idx` ON `films`(`genre`);

-- CreateIndex
CREATE INDEX `films_year_idx` ON `films`(`year`);

-- CreateIndex
CREATE INDEX `films_show_filmname_idx` ON `films_show`(`filmname`);

-- CreateIndex
CREATE INDEX `showtimes_show_date_start_time_idx` ON `showtimes`(`show_date`, `start_time`);
