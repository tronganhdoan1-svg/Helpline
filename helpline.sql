--
-- Helpline database
-- Run this on an empty database. It drops and recreates every table.
--
DROP TABLE IF EXISTS `AppSession`;
DROP TABLE IF EXISTS `BreakSession`;
DROP TABLE IF EXISTS `JournalEntry`;
DROP TABLE IF EXISTS `Person`;

--
-- Table `Person`: one row per account.
-- No real names: people pick a nickname. Email is only used to sign in.
-- `bedtime` is text like '23:30', which is what <input type="time"> sends.
-- `role` is 1 for an admin (can remove users on /admin) and 0 for everyone else.
--
CREATE TABLE `Person` (
    `pID` int(11) NOT NULL AUTO_INCREMENT,
    `nickname` varchar(50) NOT NULL,
    `email` varchar(255) NOT NULL,
    `password` varchar(255) NOT NULL,
    `DOB` date NULL,
    `bedtime` varchar(5) NULL,
    `role` int(11) NOT NULL DEFAULT 0,
    `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
    PRIMARY KEY (`pID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Table `JournalEntry`: journal and private-space writing.
-- `pID` is the Person who wrote it.
--
CREATE TABLE `JournalEntry` (
    `jID` int(11) NOT NULL AUTO_INCREMENT,
    `pID` int(11) NOT NULL,
    `body` varchar(5000) NOT NULL,
    `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
    PRIMARY KEY (`jID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Table `AppSession`: one stretch of time spent in a distracting app
-- (TikTok, YouTube...), started with a plan in minutes and ended by the user.
-- `pID` is the Person it belongs to. `end` is NULL while the session is still going.
-- Not called `Session` so it doesn't get mixed up with Flask's `session`.
-- Used minutes = end - start, so it isn't stored. Bedtime is on `Person`.
--
CREATE TABLE `AppSession` (
    `sID` int(11) NOT NULL AUTO_INCREMENT,
    `pID` int(11) NOT NULL,
    `app` varchar(50) NOT NULL,
    `start` timestamp NOT NULL DEFAULT current_timestamp(),
    `planned_minutes` int(11) NOT NULL,
    `end` timestamp NULL,
    PRIMARY KEY (`sID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Sample data: two accounts, both with the password password123
--   demo@example.com   a normal user
--   admin@example.com  an admin (role 1)
--
INSERT INTO `Person` (`pID`, `nickname`, `email`, `password`, `bedtime`, `role`) VALUES
(1, 'Cozy Meadow', 'demo@example.com', 'password123', '23:30', 0),
(2, 'Steady Harbor', 'admin@example.com', 'password123', NULL, 1);

INSERT INTO `AppSession` (`pID`, `app`, `start`, `planned_minutes`, `end`) VALUES
(1, 'TikTok', '2026-12-08 19:42:00', 15, '2026-12-08 19:59:00'),
(1, 'YouTube Shorts', '2026-12-07 23:58:00', 10, '2026-12-08 00:06:00'),
(1, 'TikTok', '2026-12-07 14:15:00', 10, '2026-12-07 14:24:00');
