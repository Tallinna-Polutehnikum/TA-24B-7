CREATE TABLE `seat_holds` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `showtime_id` INTEGER NOT NULL,
    `seat_number` INTEGER NOT NULL,
    `hold_token` CHAR(36) NOT NULL,
    `expires_at` DATETIME(3) NOT NULL,

    INDEX `seat_holds_hold_token_idx`(`hold_token`),
    INDEX `seat_holds_expires_at_idx`(`expires_at`),
    UNIQUE INDEX `seat_holds_showtime_id_seat_number_key`(`showtime_id`, `seat_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

ALTER TABLE `seat_holds` ADD CONSTRAINT `seat_holds_showtime_id_fkey`
FOREIGN KEY (`showtime_id`) REFERENCES `showtimes`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
