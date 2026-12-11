-- Playlist: Deezer-rol keresett dalok/albumok + szavazatok
-- Meglevo adatbazishoz: futtasd le egyszer (phpMyAdmin > partyplanner > SQL).
-- Az adatbazis.sql vegen ugyanez benne van, uj telepitesnel nem kell kulon.

USE `partyplanner`;

CREATE TABLE IF NOT EXISTS `playlist_dalok` (
  `dal_id` int(11) NOT NULL AUTO_INCREMENT,
  `buli_id` int(11) NOT NULL,
  `tagok_id` int(11) DEFAULT NULL,
  `forras_id` varchar(64) NOT NULL,
  `dal_tipus` varchar(10) NOT NULL DEFAULT 'track',
  `dal_cim` varchar(255) NOT NULL,
  `dal_eloado` varchar(255) DEFAULT NULL,
  `borito_url` varchar(500) DEFAULT NULL,
  `dal_url` varchar(500) DEFAULT NULL,
  `hozzaadva` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`dal_id`),
  UNIQUE KEY `buli_forras` (`buli_id`, `dal_tipus`, `forras_id`),
  KEY `tagok_id` (`tagok_id`),
  CONSTRAINT `playlist_dalok_ibfk_1` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`) ON DELETE CASCADE,
  CONSTRAINT `playlist_dalok_ibfk_2` FOREIGN KEY (`tagok_id`) REFERENCES `tagok` (`tagok_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS `playlist_szavazat` (
  `szavazat_id` int(11) NOT NULL AUTO_INCREMENT,
  `dal_id` int(11) NOT NULL,
  `tagok_id` int(11) NOT NULL,
  PRIMARY KEY (`szavazat_id`),
  UNIQUE KEY `dal_tag` (`dal_id`, `tagok_id`),
  KEY `tagok_id` (`tagok_id`),
  CONSTRAINT `playlist_szavazat_ibfk_1` FOREIGN KEY (`dal_id`) REFERENCES `playlist_dalok` (`dal_id`) ON DELETE CASCADE,
  CONSTRAINT `playlist_szavazat_ibfk_2` FOREIGN KEY (`tagok_id`) REFERENCES `tagok` (`tagok_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
