-- Buli utani kerdoiv + jogosultsag
-- Meglevo adatbazishoz: futtasd le egyszer (phpMyAdmin > partyplanner > SQL), az etel_ajanlo.sql UTAN.
-- Az adatbazis.sql vegen ugyanez benne van, uj telepitesnel nem kell kulon.

SET NAMES utf8mb4;
USE `partyplanner`;

--
-- Buli utani kerdoiv (ZERO WASTE kutatas)
--

-- Ki volt ott tenylegesen? (a szervezo jeloli a kerdoivben)
ALTER TABLE `tagok`
  ADD COLUMN IF NOT EXISTS `tagok_ott_volt` tinyint(1) DEFAULT NULL;

-- Egy buli kerdoive. A meres_kod es a tarsasag_kod veletlen kod: a nevtelen kutatasi sorokat koti ossze
CREATE TABLE IF NOT EXISTS `buli_kerdoiv` (
  `buli_id` int(11) NOT NULL,
  `meres_kod` char(16) NOT NULL,
  `tarsasag_kod` char(16) NOT NULL,
  `letszam_tenyleges` int(11) NOT NULL,
  `tovabbi_vendegek` int(11) NOT NULL DEFAULT 0,
  `talan_osszes` int(11) NOT NULL DEFAULT 0,
  `talan_jott` int(11) NOT NULL DEFAULT 0,
  `kutatasi_hozzajarulas` tinyint(1) NOT NULL DEFAULT 0,
  `datum` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`buli_id`),
  CONSTRAINT `buli_kerdoiv_ibfk_1` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- Az ajanlas a vasarlas elott, hogy utolag ne valtozzon
CREATE TABLE IF NOT EXISTS `ajanlas_mentes` (
  `etel_ital_lehetoseg_id` int(11) NOT NULL,
  `becsult_letszam` decimal(6,1) NOT NULL,
  `becsult_mennyiseg` decimal(8,2) NOT NULL,
  `ajanlott_min` decimal(8,2) NOT NULL,
  `ajanlott_max` decimal(8,2) NOT NULL,
  `hagyomanyos` decimal(8,2) NOT NULL,
  `datum` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`etel_ital_lehetoseg_id`),
  CONSTRAINT `ajanlas_mentes_ibfk_1` FOREIGN KEY (`etel_ital_lehetoseg_id`) REFERENCES `etel_ital_lehetoseg` (`etel_ital_lehetoseg_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- A kerdoiv valaszai etelenkent (maradt_mennyiseg: csak ha lemertek)
ALTER TABLE `etel_maradek`
  ADD COLUMN IF NOT EXISTS `vett_mennyiseg` decimal(8,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `maradt_mennyiseg` decimal(8,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `becsult_letszam` decimal(6,1) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `becsult_mennyiseg` decimal(8,2) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `ajanlas_elore` tinyint(1) NOT NULL DEFAULT 0;

-- Nevtelen kutatasi adatok: nincs bennuk nev, datum vagy buli-azonosito, es a buli torlese utan is megmaradnak.
-- Csak akkor kerul ide sor, ha a kerdoivben megadtak a hozzajarulast.
CREATE TABLE IF NOT EXISTS `kutatas_adat` (
  `kutatas_id` int(11) NOT NULL AUTO_INCREMENT,
  `meres_kod` char(16) NOT NULL,
  `tarsasag_kod` char(16) NOT NULL,
  `tanult_bulik` int(11) NOT NULL,
  `valasz_igen` int(11) NOT NULL,
  `valasz_talan` int(11) NOT NULL,
  `talan_jott` int(11) NOT NULL,
  `letszam_becsult` decimal(6,1) NOT NULL,
  `letszam_tenyleges` int(11) NOT NULL,
  `etel_nev` varchar(150) NOT NULL,
  `etel_tipus` varchar(10) NOT NULL,
  `egyseg` varchar(10) NOT NULL,
  `ajanlott` decimal(8,2) NOT NULL,
  `ajanlott_min` decimal(8,2) NOT NULL,
  `ajanlott_max` decimal(8,2) NOT NULL,
  `hagyomanyos` decimal(8,2) NOT NULL,
  `ajanlas_elore` tinyint(1) NOT NULL,
  `vett` decimal(8,2) NOT NULL,
  `maradek_valasz` varchar(10) NOT NULL,
  `maradt_mert` decimal(8,2) DEFAULT NULL,
  PRIMARY KEY (`kutatas_id`),
  KEY `meres_kod` (`meres_kod`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- A buli letrehozoja mindig tag is (a jogosultsag ezt nezi)
INSERT INTO `tagok` (`buli_id`, `felhasznalo_id`, `tagok_szervezo`, `tagok_statusz`)
SELECT b.`buli_id`, b.`felhasznalo_id`, 1, 1
FROM `buli` b
WHERE b.`felhasznalo_id` IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM `tagok` t WHERE t.`buli_id` = b.`buli_id` AND t.`felhasznalo_id` = b.`felhasznalo_id`);
