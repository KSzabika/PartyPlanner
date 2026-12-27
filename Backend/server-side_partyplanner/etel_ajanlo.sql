-- Etelajanlo: fejenkenti adagok, "Maradt?" valaszok es bevasarlolista
-- Meglevo adatbazishoz: futtasd le egyszer (phpMyAdmin > partyplanner > SQL).
-- Az adatbazis.sql vegen ugyanez benne van, uj telepitesnel nem kell kulon.

SET NAMES utf8mb4;
USE `partyplanner`;

-- A hazigazda valasztasa a szavazas alapjan: ezek lesznek a bulin
ALTER TABLE `etel_ital_lehetoseg`
  ADD COLUMN IF NOT EXISTS `etel_ital_kivalasztva` tinyint(1) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `etel_ital_alkohol` varchar(10) DEFAULT NULL;

CREATE TABLE IF NOT EXISTS `etel_maradek` (
  `maradek_id` int(11) NOT NULL AUTO_INCREMENT,
  `etel_ital_lehetoseg_id` int(11) NOT NULL,
  `maradek_valasz` varchar(10) NOT NULL,
  `ajanlott_min` decimal(8,2) DEFAULT NULL,
  `ajanlott_max` decimal(8,2) DEFAULT NULL,
  `hagyomanyos` decimal(8,2) DEFAULT NULL,
  `datum` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`maradek_id`),
  UNIQUE KEY `etel_ital_lehetoseg_id` (`etel_ital_lehetoseg_id`),
  CONSTRAINT `etel_maradek_ibfk_1` FOREIGN KEY (`etel_ital_lehetoseg_id`) REFERENCES `etel_ital_lehetoseg` (`etel_ital_lehetoseg_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Fejenkenti adagok: mennyi kell egy fore, ha csak ez az egy etel / ital van.
-- A kulcsszo az etel nevenek egy resze is lehet (pl. pizza -> "Sonkas pizza").
CREATE TABLE IF NOT EXISTS `etel_adag` (
  `adag_id` int(11) NOT NULL AUTO_INCREMENT,
  `adag_kulcsszo` varchar(100) NOT NULL,
  `adag_tipus` varchar(100) NOT NULL,
  `adag_egyseg` varchar(10) NOT NULL,
  `adag_fejenkent` decimal(6,2) NOT NULL,
  `adag_forras` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`adag_id`),
  UNIQUE KEY `kulcsszo_tipus` (`adag_kulcsszo`, `adag_tipus`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT IGNORE INTO `etel_adag` (`adag_kulcsszo`, `adag_tipus`, `adag_egyseg`, `adag_fejenkent`, `adag_forras`) VALUES
('pizza', 'Etel', 'db', 0.50, 'saját becslés, ellenőrizendő'),
('burger', 'Etel', 'db', 1.50, 'saját becslés, ellenőrizendő'),
('hot dog', 'Etel', 'db', 2.00, 'saját becslés, ellenőrizendő'),
('hotdog', 'Etel', 'db', 2.00, 'saját becslés, ellenőrizendő'),
('tortilla', 'Etel', 'db', 1.50, 'saját becslés, ellenőrizendő'),
('wrap', 'Etel', 'db', 1.50, 'saját becslés, ellenőrizendő'),
('gyros', 'Etel', 'db', 1.50, 'saját becslés, ellenőrizendő'),
('szendvics', 'Etel', 'db', 3.00, 'saját becslés, ellenőrizendő'),
('lángos', 'Etel', 'db', 1.50, 'saját becslés, ellenőrizendő'),
('palacsinta', 'Etel', 'db', 4.00, 'saját becslés, ellenőrizendő'),
('pogácsa', 'Etel', 'db', 5.00, 'saját becslés, ellenőrizendő'),
('virsli', 'Etel', 'db', 3.00, 'saját becslés, ellenőrizendő'),
('leves', 'Etel', 'l', 0.50, 'saját becslés, ellenőrizendő'),
('gulyás', 'Etel', 'l', 0.50, 'saját becslés, ellenőrizendő'),
('pörkölt', 'Etel', 'kg', 0.35, 'saját becslés, ellenőrizendő'),
('csirke', 'Etel', 'kg', 0.35, 'saját becslés, ellenőrizendő'),
('hús', 'Etel', 'kg', 0.35, 'saját becslés, ellenőrizendő'),
('tészta', 'Etel', 'kg', 0.40, 'saját becslés, ellenőrizendő'),
('spagetti', 'Etel', 'kg', 0.40, 'saját becslés, ellenőrizendő'),
('saláta', 'Etel', 'kg', 0.25, 'saját becslés, ellenőrizendő'),
('krumpli', 'Etel', 'kg', 0.30, 'saját becslés, ellenőrizendő'),
('rizs', 'Etel', 'kg', 0.20, 'saját becslés, ellenőrizendő'),
('gyümölcs', 'Etel', 'kg', 0.25, 'saját becslés, ellenőrizendő'),
('torta', 'Etel', 'kg', 0.15, 'saját becslés, ellenőrizendő'),
('süti', 'Etel', 'kg', 0.15, 'saját becslés, ellenőrizendő'),
('sütemény', 'Etel', 'kg', 0.15, 'saját becslés, ellenőrizendő'),
('chips', 'Etel', 'kg', 0.10, 'saját becslés, ellenőrizendő'),
('ropi', 'Etel', 'kg', 0.10, 'saját becslés, ellenőrizendő'),
('popcorn', 'Etel', 'kg', 0.08, 'saját becslés, ellenőrizendő'),
('víz', 'Ital', 'l', 1.00, 'saját becslés, ellenőrizendő'),
('üdítő', 'Ital', 'l', 1.00, 'saját becslés, ellenőrizendő'),
('kóla', 'Ital', 'l', 1.00, 'saját becslés, ellenőrizendő'),
('limonádé', 'Ital', 'l', 1.00, 'saját becslés, ellenőrizendő'),
('tea', 'Ital', 'l', 0.50, 'saját becslés, ellenőrizendő'),
('kávé', 'Ital', 'l', 0.20, 'saját becslés, ellenőrizendő');

-- Bevasarlolista: ki mennyit hoz az ajanlott mennyisegbol
CREATE TABLE IF NOT EXISTS `bevasarlas` (
  `bevasarlas_id` int(11) NOT NULL AUTO_INCREMENT,
  `etel_ital_lehetoseg_id` int(11) NOT NULL,
  `tagok_id` int(11) NOT NULL,
  `bevasarlas_mennyiseg` decimal(8,2) NOT NULL,
  `bevasarlas_megvette` tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (`bevasarlas_id`),
  UNIQUE KEY `lehetoseg_tag` (`etel_ital_lehetoseg_id`, `tagok_id`),
  KEY `tagok_id` (`tagok_id`),
  CONSTRAINT `bevasarlas_ibfk_1` FOREIGN KEY (`etel_ital_lehetoseg_id`) REFERENCES `etel_ital_lehetoseg` (`etel_ital_lehetoseg_id`) ON DELETE CASCADE,
  CONSTRAINT `bevasarlas_ibfk_2` FOREIGN KEY (`tagok_id`) REFERENCES `tagok` (`tagok_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
