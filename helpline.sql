--
-- Helpline database
-- Run this on an empty database. It drops and recreates every table.
--
DROP TABLE IF EXISTS `AppSession`;
DROP TABLE IF EXISTS `BreakSession`;
DROP TABLE IF EXISTS `JournalEntry`;
DROP TABLE IF EXISTS `Person`;

--
-- Table `Person`: one row per user, guest or account.
-- A guest has no email/password. Signing up fills those in on the SAME row,
-- so everything the guest already made stays attached.
--
CREATE TABLE `Person` (
    `pID` int NOT NULL AUTO_INCREMENT,
    `nickname` varchar(50) NOT NULL,
    `email` varchar(255) NULL UNIQUE,
    `password` varchar(255) NULL,
    `DOB` date NULL,
    `bedtime` time NULL,
    `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
    PRIMARY KEY (`pID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Table `JournalEntry`: journal and private-space writing.
--
CREATE TABLE `JournalEntry` (
    `jID` int NOT NULL AUTO_INCREMENT,
    `pID` int NOT NULL,
    `body` text NOT NULL,
    `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
    PRIMARY KEY (`jID`),
    FOREIGN KEY (`pID`) REFERENCES `Person`(`pID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Table `AppSession`: one stretch of time spent in a distracting app
-- (TikTok, YouTube...), started with a plan in minutes and ended by the user.
-- `end` is NULL while the session is still going.
-- Not called `Session` so it doesn't get mixed up with Flask's `session`.
-- Used minutes = end - start, so it isn't stored. Bedtime is on `Person`.
--
CREATE TABLE `AppSession` (
    `sID` int NOT NULL AUTO_INCREMENT,
    `pID` int NOT NULL,
    `app` varchar(50) NOT NULL,
    `start` timestamp NOT NULL DEFAULT current_timestamp(),
    `planned_minutes` int NOT NULL,
    `end` timestamp NULL,
    PRIMARY KEY (`sID`),
    FOREIGN KEY (`pID`) REFERENCES `Person`(`pID`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Sample data: one guest with a few app sessions
--
INSERT INTO `Person` (`pID`, `nickname`, `bedtime`) VALUES
(1, 'Cozy Meadow', '23:30');

INSERT INTO `AppSession` (`pID`, `app`, `start`, `planned_minutes`, `end`) VALUES
(1, 'TikTok', '2026-12-08 19:42:00', 15, '2026-12-08 19:59:00'),
(1, 'YouTube Shorts', '2026-12-07 23:58:00', 10, '2026-12-08 00:06:00'),
(1, 'TikTok', '2026-12-07 14:15:00', 10, '2026-12-07 14:24:00');
