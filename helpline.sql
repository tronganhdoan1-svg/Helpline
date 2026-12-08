--
-- Table `Person` for user info
--
CREATE TABLE `Person` (
    `pID` int(11) NOT NULL AUTO_INCREMENT,
    `firstName` varchar(50) NOT NULL,
    `lastName` varchar(50) NOT NULL,
    `username` varchar(255) NOT NULL UNIQUE,
    `DOB` date,
    `profession` varchar(50),
    `bedtime` time,
    PRIMARY KEY (`pID`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

LOCK TABLES `Person` WRITE;
INSERT INTO `Person` VALUES
(1,'John','Smith','JSmith1','2026-12-01', 'Engineer', '23:30'),
(2,'Sir','Arthur','SArthur2','1078-01-01', '', '');
UNLOCK TABLES;
--
-- Table `Session` for sessions info
--
CREATE TABLE `Session` (
    `sID` int(11) NOT NULL AUTO_INCREMENT,
    `pID` int(11) NOT NULL,
    `start` timestamp NOT NULL DEFAULT current_timestamp(),
    `app` varchar(50) NOT NULL,
    `end` timestamp NOT NULL
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
