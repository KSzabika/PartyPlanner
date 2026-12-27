-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Gép: 127.0.0.1
-- Létrehozás ideje: 2026. Sze 25. 13:18
-- Kiszolgáló verziója: 10.4.32-MariaDB
-- PHP verzió: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Adatbázis: `partyplanner`
--

CREATE DATABASE IF NOT EXISTS `partyplanner` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `partyplanner`;

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `buli`
--

CREATE TABLE `buli` (
  `buli_id` int(11) NOT NULL,
  `buli_nev` varchar(150) DEFAULT NULL,
  `felhasznalo_id` int(11) DEFAULT NULL,
  `buli_datum` date DEFAULT NULL,
  `buli_helyszin` varchar(255) DEFAULT NULL,
  `meghivo_kod` varchar(100) DEFAULT NULL,
  `buli_egyenlo_elosztas` tinyint(1) NOT NULL DEFAULT 0,
  `buli_szin` varchar(20) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `buli`
--

INSERT INTO `buli` (`buli_id`, `buli_nev`, `felhasznalo_id`, `buli_datum`, `buli_helyszin`, `meghivo_kod`) VALUES
(1, 'Anna szulinapi bulija', 1, '2026-10-10', 'Budapest, Duna utca 5.', 'ANNA2026'),
(2, 'Osz vege buli', 2, '2026-10-17', 'Szeged, Fo utca 12.', 'OSZ2026'),
(3, 'Halloween buli', 3, '2026-10-31', 'Pecs, Kertvaros 8.', 'HALLOWEEN26'),
(4, 'Karacsonyi osszejovetel', 4, '2026-12-20', 'Gyor, Arany Janos utca 4.', 'KARACSONY26'),
(5, 'Evzaro buli', 5, '2026-12-30', 'Debrecen, Nagyerdei ut 10.', 'EVZARO2026');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `etel_ital`
--

CREATE TABLE `etel_ital` (
  `etel_ital_id` int(11) NOT NULL,
  `etel_ital_tipus` varchar(100) DEFAULT NULL,
  `etel_ital_nev` varchar(150) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `etel_ital`
--

INSERT INTO `etel_ital` (`etel_ital_id`, `etel_ital_tipus`, `etel_ital_nev`) VALUES
(1, 'Etel', 'Pizza'),
(2, 'Etel', 'Hamburger'),
(3, 'Etel', 'Tortilla'),
(4, 'Ital', 'Limonade'),
(5, 'Ital', 'Udito');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `etel_ital_lehetoseg`
--

CREATE TABLE `etel_ital_lehetoseg` (
  `etel_ital_lehetoseg_id` int(11) NOT NULL,
  `buli_id` int(11) DEFAULT NULL,
  `etel_ital_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `etel_ital_lehetoseg`
--

INSERT INTO `etel_ital_lehetoseg` (`etel_ital_lehetoseg_id`, `buli_id`, `etel_ital_id`) VALUES
(1, 1, 1),
(2, 1, 4),
(3, 2, 2),
(4, 3, 3),
(5, 4, 5);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `etel_ital_szavazat`
--

CREATE TABLE `etel_ital_szavazat` (
  `szavazat_id` int(11) NOT NULL,
  `etel_ital_lehetoseg_id` int(11) DEFAULT NULL,
  `tagok_id` int(11) DEFAULT NULL,
  `etel_ital_szavazat` tinyint(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `etel_ital_szavazat`
--

INSERT INTO `etel_ital_szavazat` (`szavazat_id`, `etel_ital_lehetoseg_id`, `tagok_id`, `etel_ital_szavazat`) VALUES
(1, 1, 1, 1),
(2, 2, 2, 1),
(3, 3, 3, 0),
(4, 4, 4, 1),
(5, 5, 5, 1);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `felhasznalo`
--

CREATE TABLE `felhasznalo` (
  `felhasznalo_id` int(11) NOT NULL,
  `felhasznalo_nev` varchar(100) DEFAULT NULL,
  `felhasznalo_email` varchar(150) DEFAULT NULL,
  `felhasznalo_jelszo` varchar(255) DEFAULT NULL,
  `felhasznalo_szuletesi_datum` date DEFAULT NULL,
  `felhasznalo_szin` char(7) DEFAULT NULL,
  `felhasznalo_avatar` varchar(16) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `felhasznalo` (a minta felhasználók jelszava: jelszo123, csak a hash van eltárolva)
--

INSERT INTO `felhasznalo` (`felhasznalo_id`, `felhasznalo_nev`, `felhasznalo_email`, `felhasznalo_jelszo`) VALUES
(1, 'Kovacs Anna', 'anna@example.com', '$2b$10$suBS5a9nARZ3lfDElJicAed4Qj8L64D87qm/p8GYRJwt/be.Qr9PS'),
(2, 'Nagy Bela', 'bela@example.com', '$2b$10$suBS5a9nARZ3lfDElJicAed4Qj8L64D87qm/p8GYRJwt/be.Qr9PS'),
(3, 'Toth Csilla', 'csilla@example.com', '$2b$10$suBS5a9nARZ3lfDElJicAed4Qj8L64D87qm/p8GYRJwt/be.Qr9PS'),
(4, 'Szabo Daniel', 'daniel@example.com', '$2b$10$suBS5a9nARZ3lfDElJicAed4Qj8L64D87qm/p8GYRJwt/be.Qr9PS'),
(5, 'Horvath Eva', 'eva@example.com', '$2b$10$suBS5a9nARZ3lfDElJicAed4Qj8L64D87qm/p8GYRJwt/be.Qr9PS');

-- A mintafiokok (@example.com) szuletesi datuma: az alkoholnal csak a 18 ev felettiek szamitanak, Gergo, Hanna es Imre 17 evesek
UPDATE `felhasznalo` SET `felhasznalo_szuletesi_datum` = CASE
    WHEN `felhasznalo_email` = 'anna@example.com' THEN '2004-03-14'
    WHEN `felhasznalo_email` = 'bela@example.com' THEN '2005-07-02'
    WHEN `felhasznalo_email` = 'csilla@example.com' THEN '2004-11-20'
    WHEN `felhasznalo_email` = 'daniel@example.com' THEN '2003-05-09'
    WHEN `felhasznalo_email` = 'eva@example.com' THEN '2005-01-28'
    WHEN `felhasznalo_email` = 'fanni@example.com' THEN '2004-08-17'
    WHEN `felhasznalo_email` IN ('gergo@example.com', 'hanna@example.com', 'imre@example.com') THEN DATE_SUB(CURDATE(), INTERVAL 17 YEAR)
  END
WHERE `felhasznalo_szuletesi_datum` IS NULL AND `felhasznalo_email` IN ('anna@example.com', 'bela@example.com', 'csilla@example.com', 'daniel@example.com', 'eva@example.com', 'fanni@example.com', 'gergo@example.com', 'hanna@example.com', 'imre@example.com');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `penzugyek`
--

CREATE TABLE `penzugyek` (
  `penzugy_id` int(11) NOT NULL,
  `buli_id` int(11) DEFAULT NULL,
  `tagok_id` int(11) DEFAULT NULL,
  `penzugy_megnevezes` varchar(150) DEFAULT NULL,
  `penzugy_osszeg` int(11) DEFAULT NULL,
  `penzugy_fenntartas` int(11) DEFAULT NULL,
  `penzugy_befizetett` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `penzugyek`
--

INSERT INTO `penzugyek` (`penzugy_id`, `buli_id`, `tagok_id`, `penzugy_megnevezes`, `penzugy_osszeg`, `penzugy_fenntartas`, `penzugy_befizetett`) VALUES
(1, 1, 1, 'Teremberles', 80000, 80000, 80000),
(2, 1, 2, 'Torta', 18000, 18000, 9000),
(3, 2, 3, 'Hangfal berles', 35000, 35000, 35000),
(4, 3, 4, 'Dekoracio', 25000, 25000, 12500),
(5, 4, 5, 'Ajandekok', 50000, 50000, 20000);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `tagok`
--

CREATE TABLE `tagok` (
  `tagok_id` int(11) NOT NULL,
  `buli_id` int(11) DEFAULT NULL,
  `felhasznalo_id` int(11) DEFAULT NULL,
  `tagok_szervezo` tinyint(1) DEFAULT NULL,
  `tagok_statusz` tinyint(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `tagok`
--

INSERT INTO `tagok` (`tagok_id`, `buli_id`, `felhasznalo_id`, `tagok_szervezo`, `tagok_statusz`) VALUES
(1, 1, 1, 1, 1),
(2, 1, 2, 0, 1),
(3, 2, 2, 1, 1),
(4, 2, 3, 0, 1),
(5, 3, 4, 0, 1);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `teendok`
--

CREATE TABLE `teendok` (
  `teendo_id` int(11) NOT NULL,
  `buli_id` int(11) DEFAULT NULL,
  `tagok_id` int(11) DEFAULT NULL,
  `teendo_hatarido` datetime DEFAULT NULL,
  `teendo_statusz` tinyint(1) DEFAULT NULL,
  `teendo_nev` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `teendok`
--

INSERT INTO `teendok` (`teendo_id`, `buli_id`, `tagok_id`, `teendo_hatarido`, `teendo_statusz`, `teendo_nev`) VALUES
(1, 1, 1, '2026-10-05 18:00:00', 1, 'Torta megrendelese'),
(2, 1, 2, '2026-10-08 16:00:00', 0, 'Zene lista osszeallitasa'),
(3, 2, 3, '2026-10-12 17:00:00', 1, 'Hangfal elhozasa'),
(4, 3, 4, '2026-10-25 12:00:00', 0, 'Halloween dekoracio beszerzese'),
(5, 4, 5, '2026-12-15 10:00:00', 0, 'Ajandekok becsomagolasa');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `zenek`
--

CREATE TABLE `zenek` (
  `zene_id` int(11) NOT NULL,
  `zene_mufaj_neve` varchar(100) DEFAULT NULL,
  `buli_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `zenek`
--

INSERT INTO `zenek` (`zene_id`, `zene_mufaj_neve`) VALUES
(1, 'Popzene'),
(2, 'Rockzene'),
(3, 'Diszko'),
(4, 'Magyar zene'),
(5, 'Elektronikus zene');

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `zene_lehetosegek`
--

CREATE TABLE `zene_lehetosegek` (
  `zene_lehetoseg_id` int(11) NOT NULL,
  `zene_id` int(11) DEFAULT NULL,
  `buli_id` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `zene_lehetosegek`
--

INSERT INTO `zene_lehetosegek` (`zene_lehetoseg_id`, `zene_id`, `buli_id`) VALUES
(1, 1, 1),
(2, 2, 1),
(3, 3, 2),
(4, 4, 3),
(5, 5, 4);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `zene_mufaj_szavazas`
--

CREATE TABLE `zene_mufaj_szavazas` (
  `szavazas_id` int(11) NOT NULL,
  `tagok_id` int(11) DEFAULT NULL,
  `zene_lehetoseg_id` int(11) DEFAULT NULL,
  `zene_szavazat` tinyint(1) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- A tábla adatainak kiíratása `zene_mufaj_szavazas`
--

INSERT INTO `zene_mufaj_szavazas` (`szavazas_id`, `tagok_id`, `zene_lehetoseg_id`, `zene_szavazat`) VALUES
(1, 1, 1, 1),
(2, 2, 1, 1),
(3, 3, 3, 0),
(4, 4, 4, 1),
(5, 5, 5, 1);

-- --------------------------------------------------------

--
-- Tábla szerkezet ehhez a táblához `naplo`
--

CREATE TABLE `naplo` (
  `naplo_id` int(11) NOT NULL,
  `felhasznalo_id` int(11) DEFAULT NULL,
  `buli_id` int(11) DEFAULT NULL,
  `muvelet_tipus` varchar(50) DEFAULT NULL,
  `leiras` varchar(255) DEFAULT NULL,
  `datum` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Indexek a kiírt táblákhoz
--

--
-- A tábla indexei `buli`
--
ALTER TABLE `buli`
  ADD PRIMARY KEY (`buli_id`),
  ADD KEY `felhasznalo_id` (`felhasznalo_id`);

--
-- A tábla indexei `etel_ital`
--
ALTER TABLE `etel_ital`
  ADD PRIMARY KEY (`etel_ital_id`);

--
-- A tábla indexei `etel_ital_lehetoseg`
--
ALTER TABLE `etel_ital_lehetoseg`
  ADD PRIMARY KEY (`etel_ital_lehetoseg_id`),
  ADD KEY `buli_id` (`buli_id`),
  ADD KEY `etel_ital_id` (`etel_ital_id`);

--
-- A tábla indexei `etel_ital_szavazat`
--
ALTER TABLE `etel_ital_szavazat`
  ADD PRIMARY KEY (`szavazat_id`),
  ADD KEY `etel_ital_lehetoseg_id` (`etel_ital_lehetoseg_id`),
  ADD KEY `tagok_id` (`tagok_id`);

--
-- A tábla indexei `felhasznalo`
--
ALTER TABLE `felhasznalo`
  ADD PRIMARY KEY (`felhasznalo_id`);

--
-- A tábla indexei `naplo`
--
ALTER TABLE `naplo`
  ADD PRIMARY KEY (`naplo_id`),
  ADD KEY `felhasznalo_id` (`felhasznalo_id`),
  ADD KEY `buli_id` (`buli_id`);

--
-- A tábla indexei `penzugyek`
--
ALTER TABLE `penzugyek`
  ADD PRIMARY KEY (`penzugy_id`),
  ADD KEY `buli_id` (`buli_id`),
  ADD KEY `tagok_id` (`tagok_id`);

--
-- A tábla indexei `tagok`
--
ALTER TABLE `tagok`
  ADD PRIMARY KEY (`tagok_id`),
  ADD KEY `buli_id` (`buli_id`),
  ADD KEY `felhasznalo_id` (`felhasznalo_id`);

--
-- A tábla indexei `teendok`
--
ALTER TABLE `teendok`
  ADD PRIMARY KEY (`teendo_id`),
  ADD KEY `buli_id` (`buli_id`),
  ADD KEY `tagok_id` (`tagok_id`);

--
-- A tábla indexei `zenek`
--
ALTER TABLE `zenek`
  ADD PRIMARY KEY (`zene_id`),
  ADD KEY `buli_id` (`buli_id`);

--
-- A tábla indexei `zene_lehetosegek`
--
ALTER TABLE `zene_lehetosegek`
  ADD PRIMARY KEY (`zene_lehetoseg_id`),
  ADD KEY `zene_id` (`zene_id`),
  ADD KEY `buli_id` (`buli_id`);

--
-- A tábla indexei `zene_mufaj_szavazas`
--
ALTER TABLE `zene_mufaj_szavazas`
  ADD PRIMARY KEY (`szavazas_id`),
  ADD KEY `tagok_id` (`tagok_id`),
  ADD KEY `zene_lehetoseg_id` (`zene_lehetoseg_id`);

--
-- A kiírt táblák AUTO_INCREMENT értéke
--

--
-- AUTO_INCREMENT a táblához `buli`
--
ALTER TABLE `buli`
  MODIFY `buli_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `etel_ital`
--
ALTER TABLE `etel_ital`
  MODIFY `etel_ital_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `etel_ital_lehetoseg`
--
ALTER TABLE `etel_ital_lehetoseg`
  MODIFY `etel_ital_lehetoseg_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `etel_ital_szavazat`
--
ALTER TABLE `etel_ital_szavazat`
  MODIFY `szavazat_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `felhasznalo`
--
ALTER TABLE `felhasznalo`
  MODIFY `felhasznalo_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `naplo`
--
ALTER TABLE `naplo`
  MODIFY `naplo_id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT a táblához `penzugyek`
--
ALTER TABLE `penzugyek`
  MODIFY `penzugy_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `tagok`
--
ALTER TABLE `tagok`
  MODIFY `tagok_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `teendok`
--
ALTER TABLE `teendok`
  MODIFY `teendo_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `zenek`
--
ALTER TABLE `zenek`
  MODIFY `zene_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `zene_lehetosegek`
--
ALTER TABLE `zene_lehetosegek`
  MODIFY `zene_lehetoseg_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT a táblához `zene_mufaj_szavazas`
--
ALTER TABLE `zene_mufaj_szavazas`
  MODIFY `szavazas_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Megkötések a kiírt táblákhoz
--

--
-- Megkötések a táblához `buli`
--
ALTER TABLE `buli`
  ADD CONSTRAINT `buli_ibfk_1` FOREIGN KEY (`felhasznalo_id`) REFERENCES `felhasznalo` (`felhasznalo_id`);

--
-- Megkötések a táblához `etel_ital_lehetoseg`
--
ALTER TABLE `etel_ital_lehetoseg`
  ADD CONSTRAINT `etel_ital_lehetoseg_ibfk_1` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`),
  ADD CONSTRAINT `etel_ital_lehetoseg_ibfk_2` FOREIGN KEY (`etel_ital_id`) REFERENCES `etel_ital` (`etel_ital_id`);

--
-- Megkötések a táblához `etel_ital_szavazat`
--
ALTER TABLE `etel_ital_szavazat`
  ADD CONSTRAINT `etel_ital_szavazat_ibfk_1` FOREIGN KEY (`etel_ital_lehetoseg_id`) REFERENCES `etel_ital_lehetoseg` (`etel_ital_lehetoseg_id`),
  ADD CONSTRAINT `etel_ital_szavazat_ibfk_2` FOREIGN KEY (`tagok_id`) REFERENCES `tagok` (`tagok_id`);

--
-- Megkötések a táblához `naplo`
--
ALTER TABLE `naplo`
  ADD CONSTRAINT `naplo_ibfk_1` FOREIGN KEY (`felhasznalo_id`) REFERENCES `felhasznalo` (`felhasznalo_id`),
  ADD CONSTRAINT `naplo_ibfk_2` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`);

--
-- Megkötések a táblához `penzugyek`
--
ALTER TABLE `penzugyek`
  ADD CONSTRAINT `penzugyek_ibfk_1` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`),
  ADD CONSTRAINT `penzugyek_ibfk_2` FOREIGN KEY (`tagok_id`) REFERENCES `tagok` (`tagok_id`);

--
-- Megkötések a táblához `tagok`
--
ALTER TABLE `tagok`
  ADD CONSTRAINT `tagok_ibfk_1` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`),
  ADD CONSTRAINT `tagok_ibfk_2` FOREIGN KEY (`felhasznalo_id`) REFERENCES `felhasznalo` (`felhasznalo_id`);

--
-- Megkötések a táblához `teendok`
--
ALTER TABLE `teendok`
  ADD CONSTRAINT `teendok_ibfk_1` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`),
  ADD CONSTRAINT `teendok_ibfk_2` FOREIGN KEY (`tagok_id`) REFERENCES `tagok` (`tagok_id`);

--
-- Megkötések a táblához `zene_lehetosegek`
--
ALTER TABLE `zene_lehetosegek`
  ADD CONSTRAINT `zene_lehetosegek_ibfk_1` FOREIGN KEY (`zene_id`) REFERENCES `zenek` (`zene_id`),
  ADD CONSTRAINT `zene_lehetosegek_ibfk_2` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`);

--
-- Megkötések a táblához `zenek`
--
ALTER TABLE `zenek`
  ADD CONSTRAINT `zenek_ibfk_1` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`);

--
-- Megkötések a táblához `zene_mufaj_szavazas`
--
ALTER TABLE `zene_mufaj_szavazas`
  ADD CONSTRAINT `zene_mufaj_szavazas_ibfk_1` FOREIGN KEY (`tagok_id`) REFERENCES `tagok` (`tagok_id`),
  ADD CONSTRAINT `zene_mufaj_szavazas_ibfk_2` FOREIGN KEY (`zene_lehetoseg_id`) REFERENCES `zene_lehetosegek` (`zene_lehetoseg_id`);

--
-- Playlist: dalok es szavazatok
--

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

--
-- Etelajanlo: fejenkenti adagok, "Maradt?" valaszok es bevasarlolista
--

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

--
-- Fejenkenti alapadagok (313 kulcsszo), forrassal es csoporttal
--
-- adag_csoport: az azonos csoportbeli etelek osztoznak a vendegeken (pizza + hamburger egyutt eleg mindenkinek),
-- a kulonbozo csoportok nem (a torta nem vesz el a pizzabol).
-- alkohol: a fejadag egy egyseg (a napi felso hatar), es csak a 18 ev felettiekre szamol.
-- adag_megjegyzes: mire vonatkozik a mennyiseg (nyersen / szarazon / keszen).

ALTER TABLE `etel_adag`
  ADD COLUMN IF NOT EXISTS `adag_csoport` varchar(20) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS `adag_megjegyzes` varchar(40) DEFAULT NULL;

-- Amit ti mar atirtatok (a forrasa nem "sajat becsles"), ahhoz nem nyul, csak a csoportjat allitja be.
INSERT INTO `etel_adag` (`adag_kulcsszo`, `adag_tipus`, `adag_egyseg`, `adag_fejenkent`, `adag_csoport`, `adag_megjegyzes`, `adag_forras`) VALUES
('pizza', 'Etel', 'db', 0.50, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('burger', 'Etel', 'db', 1.50, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('tortilla', 'Etel', 'db', 1.50, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('wrap', 'Etel', 'db', 1.50, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('gyros', 'Etel', 'db', 1.50, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('lángos', 'Etel', 'db', 1.50, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('burrito', 'Etel', 'db', 1.50, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('quesadilla', 'Etel', 'db', 1.50, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('calzone', 'Etel', 'db', 1.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('döner', 'Etel', 'db', 1.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('pita', 'Etel', 'db', 1.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('szendvics', 'Etel', 'db', 3.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('melegszendvics', 'Etel', 'db', 3.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('virsli', 'Etel', 'db', 3.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('hot dog', 'Etel', 'db', 1.50, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party (1 db, jó étvágyúaknak 2)'),
('hotdog', 'Etel', 'db', 1.50, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party (1 db, jó étvágyúaknak 2)'),
('taco', 'Etel', 'db', 2.50, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party (2-3 db)'),
('lasagne', 'Etel', 'kg', 0.42, 'foetel', 'készen', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('lasagna', 'Etel', 'kg', 0.42, 'foetel', 'készen', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('lazanya', 'Etel', 'kg', 0.42, 'foetel', 'készen', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('bolognai', 'Etel', 'kg', 0.47, 'foetel', 'készen', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('bolognese', 'Etel', 'kg', 0.47, 'foetel', 'készen', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('milánói', 'Etel', 'kg', 0.47, 'foetel', 'készen', 'hasonló étel alapján: WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('carbonara', 'Etel', 'kg', 0.47, 'foetel', 'készen', 'hasonló étel alapján: WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('muszaka', 'Etel', 'kg', 0.33, 'foetel', 'készen', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('rakott krumpli', 'Etel', 'kg', 0.31, 'foetel', 'készen', 'hasonló étel alapján: WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('rakott burgonya', 'Etel', 'kg', 0.31, 'foetel', 'készen', 'hasonló étel alapján: WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('rakott tészta', 'Etel', 'kg', 0.31, 'foetel', 'készen', 'hasonló étel alapján: WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('rakott karfiol', 'Etel', 'kg', 0.31, 'foetel', 'készen', 'hasonló étel alapján: WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('rakott zöldbab', 'Etel', 'kg', 0.31, 'foetel', 'készen', 'hasonló étel alapján: WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('chili', 'Etel', 'kg', 0.22, 'foetel', 'készen, köret nélkül', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('chilis bab', 'Etel', 'kg', 0.22, 'foetel', 'készen, köret nélkül', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('csilis bab', 'Etel', 'kg', 0.22, 'foetel', 'készen, köret nélkül', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('curry', 'Etel', 'kg', 0.20, 'foetel', 'készen, köret nélkül', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('tikka masala', 'Etel', 'kg', 0.20, 'foetel', 'készen, köret nélkül', 'WRAP / FSA Food Portion Sizes 2008, felnőtt adag'),
('tészta', 'Etel', 'kg', 0.09, 'foetel', 'szárazon', 'NÉBIH Adagkalkulátor (15 év felett)'),
('spagetti', 'Etel', 'kg', 0.09, 'foetel', 'szárazon', 'NÉBIH Adagkalkulátor (15 év felett)'),
('makaróni', 'Etel', 'kg', 0.09, 'foetel', 'szárazon', 'NÉBIH Adagkalkulátor (15 év felett)'),
('penne', 'Etel', 'kg', 0.09, 'foetel', 'szárazon', 'NÉBIH Adagkalkulátor (15 év felett)'),
('pörkölt', 'Etel', 'kg', 0.15, 'foetel', 'nyers hús', 'NÉBIH Adagkalkulátor (15 év felett)'),
('paprikás', 'Etel', 'kg', 0.15, 'foetel', 'nyers hús', 'NÉBIH Adagkalkulátor (15 év felett)'),
('tokány', 'Etel', 'kg', 0.15, 'foetel', 'nyers hús', 'NÉBIH Adagkalkulátor (15 év felett)'),
('ragu', 'Etel', 'kg', 0.15, 'foetel', 'nyers hús', 'NÉBIH Adagkalkulátor (15 év felett)'),
('stroganoff', 'Etel', 'kg', 0.15, 'foetel', 'nyers hús', 'NÉBIH Adagkalkulátor (15 év felett)'),
('hús', 'Etel', 'kg', 0.11, 'foetel', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('rántott hús', 'Etel', 'kg', 0.11, 'foetel', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('rántott szelet', 'Etel', 'kg', 0.11, 'foetel', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('bécsi szelet', 'Etel', 'kg', 0.11, 'foetel', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('csirkemell', 'Etel', 'kg', 0.11, 'foetel', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('pulyka', 'Etel', 'kg', 0.11, 'foetel', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('hal', 'Etel', 'kg', 0.11, 'foetel', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('lazac', 'Etel', 'kg', 0.11, 'foetel', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('gulyás', 'Etel', 'l', 0.42, 'foetel', 'készen', 'Cooking For Crowds For Dummies (leves főételként 1,5-2 csésze)'),
('gulyásleves', 'Etel', 'l', 0.42, 'foetel', 'készen', 'Cooking For Crowds For Dummies (leves főételként 1,5-2 csésze)'),
('babgulyás', 'Etel', 'l', 0.42, 'foetel', 'készen', 'Cooking For Crowds For Dummies (leves főételként 1,5-2 csésze)'),
('halászlé', 'Etel', 'l', 0.42, 'foetel', 'készen', 'Cooking For Crowds For Dummies (leves főételként 1,5-2 csésze)'),
('főzelék', 'Etel', 'l', 0.35, 'foetel', 'készen', '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('lecsó', 'Etel', 'l', 0.35, 'foetel', 'készen', '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('töltött káposzta', 'Etel', 'kg', 0.40, 'foetel', 'készen', 'saját becslés, ellenőrizendő'),
('töltött paprika', 'Etel', 'kg', 0.40, 'foetel', 'készen', 'saját becslés, ellenőrizendő'),
('székelykáposzta', 'Etel', 'kg', 0.40, 'foetel', 'készen', 'saját becslés, ellenőrizendő'),
('rizses hús', 'Etel', 'kg', 0.40, 'foetel', 'készen', 'saját becslés, ellenőrizendő'),
('rizottó', 'Etel', 'kg', 0.40, 'foetel', 'készen', 'saját becslés, ellenőrizendő'),
('paella', 'Etel', 'kg', 0.40, 'foetel', 'készen', 'saját becslés, ellenőrizendő'),
('csirke', 'Etel', 'kg', 0.23, 'foetel', 'nyersen', 'Almanac: How Much Food to Serve at a Party'),
('csirkecomb', 'Etel', 'kg', 0.23, 'foetel', 'nyersen', 'Almanac: How Much Food to Serve at a Party'),
('grillhús', 'Etel', 'kg', 0.23, 'foetel', 'nyersen', 'Almanac: How Much Food to Serve at a Party'),
('grill hús', 'Etel', 'kg', 0.23, 'foetel', 'nyersen', 'Almanac: How Much Food to Serve at a Party'),
('tarja', 'Etel', 'kg', 0.23, 'foetel', 'nyersen', 'Almanac: How Much Food to Serve at a Party'),
('karaj', 'Etel', 'kg', 0.23, 'foetel', 'nyersen', 'Almanac: How Much Food to Serve at a Party'),
('szűzpecsenye', 'Etel', 'kg', 0.23, 'foetel', 'nyersen', 'Almanac: How Much Food to Serve at a Party'),
('steak', 'Etel', 'kg', 0.25, 'foetel', 'nyersen', 'Almanac: How Much Food to Serve at a Party'),
('tépett hús', 'Etel', 'kg', 0.23, 'foetel', 'készen', 'Almanac: How Much Food to Serve at a Party'),
('pulled pork', 'Etel', 'kg', 0.23, 'foetel', 'készen', 'Almanac: How Much Food to Serve at a Party'),
('oldalas', 'Etel', 'kg', 0.45, 'foetel', 'nyersen, csonttal', 'Almanac: How Much Food to Serve at a Party'),
('borda', 'Etel', 'kg', 0.45, 'foetel', 'nyersen, csonttal', 'Almanac: How Much Food to Serve at a Party'),
('csirkeszárny', 'Etel', 'db', 5.00, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party (4-6 db)'),
('szárnyak', 'Etel', 'db', 5.00, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party (4-6 db)'),
('wings', 'Etel', 'db', 5.00, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party (4-6 db)'),
('nugget', 'Etel', 'db', 6.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('nuggets', 'Etel', 'db', 6.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('csirkefalat', 'Etel', 'db', 6.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('kolbász', 'Etel', 'kg', 0.18, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party'),
('hurka', 'Etel', 'kg', 0.18, 'foetel', NULL, 'hasonló étel alapján: Almanac: How Much Food to Serve at a Party'),
('csevap', 'Etel', 'kg', 0.18, 'foetel', NULL, 'hasonló étel alapján: Almanac: How Much Food to Serve at a Party'),
('csevapcsicsa', 'Etel', 'kg', 0.18, 'foetel', NULL, 'hasonló étel alapján: Almanac: How Much Food to Serve at a Party'),
('kebab', 'Etel', 'kg', 0.18, 'foetel', NULL, 'hasonló étel alapján: Almanac: How Much Food to Serve at a Party'),
('fasírt', 'Etel', 'kg', 0.13, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party'),
('húsgolyó', 'Etel', 'kg', 0.13, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party'),
('húsgombóc', 'Etel', 'kg', 0.13, 'foetel', NULL, 'Almanac: How Much Food to Serve at a Party'),
('garnéla', 'Etel', 'kg', 0.17, 'foetel', 'tisztítva', 'Almanac: How Much Food to Serve at a Party'),
('rántott sajt', 'Etel', 'kg', 0.15, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('grillsajt', 'Etel', 'kg', 0.15, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('rántotta', 'Etel', 'kg', 0.11, 'foetel', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('omlett', 'Etel', 'kg', 0.11, 'foetel', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('quiche', 'Etel', 'kg', 0.14, 'foetel', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('sushi', 'Etel', 'db', 12.00, 'foetel', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('nudli', 'Etel', 'kg', 0.35, 'foetel', 'készen', 'saját becslés, ellenőrizendő'),
('gombóc', 'Etel', 'kg', 0.35, 'foetel', 'készen', 'saját becslés, ellenőrizendő'),
('csusza', 'Etel', 'kg', 0.35, 'foetel', 'készen', 'saját becslés, ellenőrizendő'),
('krumpli', 'Etel', 'kg', 0.12, 'koret', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('burgonya', 'Etel', 'kg', 0.12, 'koret', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('sült krumpli', 'Etel', 'kg', 0.12, 'koret', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('krumplipüré', 'Etel', 'kg', 0.12, 'koret', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('burgonyapüré', 'Etel', 'kg', 0.12, 'koret', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('püré', 'Etel', 'kg', 0.12, 'koret', 'nyersen', 'NÉBIH Adagkalkulátor (15 év felett)'),
('rizs', 'Etel', 'kg', 0.09, 'koret', 'szárazon', 'NÉBIH Adagkalkulátor (15 év felett)'),
('bulgur', 'Etel', 'kg', 0.09, 'koret', 'szárazon', 'NÉBIH Adagkalkulátor (15 év felett)'),
('kuszkusz', 'Etel', 'kg', 0.09, 'koret', 'szárazon', 'NÉBIH Adagkalkulátor (15 év felett)'),
('tarhonya', 'Etel', 'kg', 0.09, 'koret', 'szárazon', 'NÉBIH Adagkalkulátor (15 év felett)'),
('galuska', 'Etel', 'kg', 0.25, 'koret', 'készen', '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('nokedli', 'Etel', 'kg', 0.25, 'koret', 'készen', '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('párolt zöldség', 'Etel', 'kg', 0.20, 'koret', 'készen', '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('grillzöldség', 'Etel', 'kg', 0.20, 'koret', 'készen', '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('sült zöldség', 'Etel', 'kg', 0.20, 'koret', 'készen', '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('zöldségköret', 'Etel', 'kg', 0.20, 'koret', 'készen', '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('kukorica', 'Etel', 'db', 1.00, 'koret', NULL, 'Cooking For Crowds For Dummies (1 cső)'),
('sült bab', 'Etel', 'kg', 0.13, 'koret', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('baked beans', 'Etel', 'kg', 0.13, 'koret', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('kenyér', 'Etel', 'kg', 0.05, 'koret', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('bagett', 'Etel', 'kg', 0.05, 'koret', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('zsemle', 'Etel', 'db', 2.00, 'koret', NULL, 'Almanac: How Much Food to Serve at a Party (2 db)'),
('kifli', 'Etel', 'db', 2.00, 'koret', NULL, 'Almanac: How Much Food to Serve at a Party (2 db)'),
('leves', 'Etel', 'l', 0.30, 'leves', 'készen', '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('saláta', 'Etel', 'kg', 0.15, 'salata', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('nyers zöldség', 'Etel', 'kg', 0.15, 'salata', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('zöldségtál', 'Etel', 'kg', 0.15, 'salata', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('krumplisaláta', 'Etel', 'kg', 0.14, 'salata', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('burgonyasaláta', 'Etel', 'kg', 0.14, 'salata', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('tésztasaláta', 'Etel', 'kg', 0.14, 'salata', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('majonézes krumpli', 'Etel', 'kg', 0.14, 'salata', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('savanyúság', 'Etel', 'kg', 0.10, 'salata', NULL, '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('uborka', 'Etel', 'kg', 0.10, 'salata', NULL, '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('csalamádé', 'Etel', 'kg', 0.10, 'salata', NULL, '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('coleslaw', 'Etel', 'kg', 0.10, 'salata', NULL, '37/2014. (IV. 30.) EMMI rendelet, 4. melléklet (15. évtől)'),
('pogácsa', 'Etel', 'kg', 0.10, 'falatok', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('sajtos rúd', 'Etel', 'kg', 0.10, 'falatok', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('sós süti', 'Etel', 'kg', 0.10, 'falatok', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('sós sütemény', 'Etel', 'kg', 0.10, 'falatok', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('sajtos tallér', 'Etel', 'kg', 0.10, 'falatok', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('falatka', 'Etel', 'db', 7.00, 'falatok', NULL, 'Cooking For Crowds For Dummies (étkezés előtt 6-8 falat)'),
('szendvicsfalat', 'Etel', 'db', 7.00, 'falatok', NULL, 'Cooking For Crowds For Dummies (étkezés előtt 6-8 falat)'),
('kanapé', 'Etel', 'db', 7.00, 'falatok', NULL, 'Cooking For Crowds For Dummies (étkezés előtt 6-8 falat)'),
('canapé', 'Etel', 'db', 7.00, 'falatok', NULL, 'Cooking For Crowds For Dummies (étkezés előtt 6-8 falat)'),
('finger food', 'Etel', 'db', 7.00, 'falatok', NULL, 'Cooking For Crowds For Dummies (étkezés előtt 6-8 falat)'),
('pizzás csiga', 'Etel', 'db', 2.00, 'falatok', NULL, 'saját becslés, ellenőrizendő'),
('minipizza', 'Etel', 'db', 2.00, 'falatok', NULL, 'saját becslés, ellenőrizendő'),
('mini pizza', 'Etel', 'db', 2.00, 'falatok', NULL, 'saját becslés, ellenőrizendő'),
('hagymakarika', 'Etel', 'kg', 0.09, 'falatok', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('tavaszi tekercs', 'Etel', 'kg', 0.09, 'falatok', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('mozzarella rúd', 'Etel', 'kg', 0.09, 'falatok', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('sajttál', 'Etel', 'kg', 0.09, 'falatok', NULL, 'Almanac: How Much Food to Serve at a Party'),
('sajt', 'Etel', 'kg', 0.09, 'falatok', NULL, 'Almanac: How Much Food to Serve at a Party'),
('felvágott', 'Etel', 'kg', 0.06, 'falatok', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('sonka', 'Etel', 'kg', 0.06, 'falatok', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('szalámi', 'Etel', 'kg', 0.06, 'falatok', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('hidegtál', 'Etel', 'kg', 0.20, 'falatok', NULL, 'saját becslés, ellenőrizendő'),
('sonkatál', 'Etel', 'kg', 0.20, 'falatok', NULL, 'saját becslés, ellenőrizendő'),
('húsostál', 'Etel', 'kg', 0.20, 'falatok', NULL, 'saját becslés, ellenőrizendő'),
('chips', 'Etel', 'kg', 0.05, 'ragcsa', NULL, 'LoveToKnow: 10 vendégre 1 font (kb. 0,45 kg)'),
('nachos', 'Etel', 'kg', 0.05, 'ragcsa', NULL, 'hasonló étel alapján: LoveToKnow: 10 vendégre 1 font (kb. 0,45 kg)'),
('ropi', 'Etel', 'kg', 0.05, 'ragcsa', NULL, 'hasonló étel alapján: LoveToKnow: 10 vendégre 1 font (kb. 0,45 kg)'),
('perec', 'Etel', 'kg', 0.05, 'ragcsa', NULL, 'hasonló étel alapján: LoveToKnow: 10 vendégre 1 font (kb. 0,45 kg)'),
('popcorn', 'Etel', 'kg', 0.05, 'ragcsa', NULL, 'hasonló étel alapján: LoveToKnow: 10 vendégre 1 font (kb. 0,45 kg)'),
('pattogatott kukorica', 'Etel', 'kg', 0.05, 'ragcsa', NULL, 'hasonló étel alapján: LoveToKnow: 10 vendégre 1 font (kb. 0,45 kg)'),
('kréker', 'Etel', 'kg', 0.05, 'ragcsa', NULL, 'hasonló étel alapján: LoveToKnow: 10 vendégre 1 font (kb. 0,45 kg)'),
('puffancs', 'Etel', 'kg', 0.05, 'ragcsa', NULL, 'hasonló étel alapján: LoveToKnow: 10 vendégre 1 font (kb. 0,45 kg)'),
('mogyoró', 'Etel', 'kg', 0.03, 'ragcsa', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('dió', 'Etel', 'kg', 0.03, 'ragcsa', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('mandula', 'Etel', 'kg', 0.03, 'ragcsa', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('pisztácia', 'Etel', 'kg', 0.03, 'ragcsa', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('kesudió', 'Etel', 'kg', 0.03, 'ragcsa', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('magkeverék', 'Etel', 'kg', 0.03, 'ragcsa', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('guacamole', 'Etel', 'kg', 0.03, 'szosz', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('humusz', 'Etel', 'kg', 0.03, 'szosz', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('salsa', 'Etel', 'kg', 0.03, 'szosz', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('mártogatós', 'Etel', 'kg', 0.03, 'szosz', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('szósz', 'Etel', 'kg', 0.03, 'szosz', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('ketchup', 'Etel', 'kg', 0.03, 'szosz', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('majonéz', 'Etel', 'kg', 0.03, 'szosz', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('mustár', 'Etel', 'kg', 0.03, 'szosz', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('tejföl', 'Etel', 'kg', 0.03, 'szosz', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('zsíros kenyér', 'Etel', 'db', 3.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('pirítós', 'Etel', 'db', 3.00, 'foetel', NULL, 'saját becslés, ellenőrizendő'),
('tojás', 'Etel', 'db', 2.00, 'falatok', NULL, 'saját becslés, ellenőrizendő'),
('torta', 'Etel', 'kg', 0.13, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('sajttorta', 'Etel', 'kg', 0.13, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('cheesecake', 'Etel', 'kg', 0.13, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('pite', 'Etel', 'kg', 0.13, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('rétes', 'Etel', 'kg', 0.13, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('tiramisu', 'Etel', 'kg', 0.13, 'desszert', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('kürtőskalács', 'Etel', 'kg', 0.13, 'desszert', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('süti', 'Etel', 'kg', 0.10, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('sütemény', 'Etel', 'kg', 0.10, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('aprósütemény', 'Etel', 'kg', 0.10, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('linzer', 'Etel', 'kg', 0.10, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('zserbó', 'Etel', 'kg', 0.10, 'desszert', NULL, 'hasonló étel alapján: NÉBIH Adagkalkulátor (15 év felett)'),
('mézeskalács', 'Etel', 'kg', 0.10, 'desszert', NULL, 'hasonló étel alapján: NÉBIH Adagkalkulátor (15 év felett)'),
('bejgli', 'Etel', 'kg', 0.08, 'desszert', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('kalács', 'Etel', 'kg', 0.08, 'desszert', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('piskóta', 'Etel', 'kg', 0.06, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('brownie', 'Etel', 'db', 1.50, 'desszert', NULL, 'Cooking For Crowds For Dummies (1-2 db)'),
('keksz', 'Etel', 'db', 2.50, 'desszert', NULL, 'Cooking For Crowds For Dummies (2-3 db)'),
('cookie', 'Etel', 'db', 2.50, 'desszert', NULL, 'Cooking For Crowds For Dummies (2-3 db)'),
('muffin', 'Etel', 'db', 1.00, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag (kb. 1 db)'),
('croissant', 'Etel', 'db', 1.00, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag (kb. 1 db)'),
('gofri', 'Etel', 'db', 1.00, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag (kb. 1 db)'),
('cupcake', 'Etel', 'db', 1.00, 'desszert', NULL, 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('fánk', 'Etel', 'db', 1.50, 'desszert', NULL, 'saját becslés, ellenőrizendő'),
('csiga', 'Etel', 'db', 1.50, 'desszert', NULL, 'saját becslés, ellenőrizendő'),
('bukta', 'Etel', 'db', 1.50, 'desszert', NULL, 'saját becslés, ellenőrizendő'),
('palacsinta', 'Etel', 'db', 3.00, 'desszert', NULL, 'saját becslés, ellenőrizendő'),
('macaron', 'Etel', 'db', 2.00, 'desszert', NULL, 'saját becslés, ellenőrizendő'),
('jégkrém', 'Etel', 'db', 1.00, 'desszert', NULL, 'saját becslés, ellenőrizendő'),
('túró rudi', 'Etel', 'db', 1.00, 'desszert', NULL, 'saját becslés, ellenőrizendő'),
('fagyi', 'Etel', 'l', 0.16, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('fagylalt', 'Etel', 'l', 0.16, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('puding', 'Etel', 'l', 0.12, 'desszert', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('zselé', 'Etel', 'l', 0.12, 'desszert', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('gyümölcs', 'Etel', 'kg', 0.12, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('gyümölcstál', 'Etel', 'kg', 0.12, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('gyümölcssaláta', 'Etel', 'kg', 0.12, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('alma', 'Etel', 'kg', 0.12, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('szőlő', 'Etel', 'kg', 0.12, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('mandarin', 'Etel', 'kg', 0.12, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('eper', 'Etel', 'kg', 0.12, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('banán', 'Etel', 'kg', 0.12, 'desszert', NULL, 'NÉBIH Adagkalkulátor (15 év felett)'),
('dinnye', 'Etel', 'kg', 0.28, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('csoki', 'Etel', 'kg', 0.03, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('csokoládé', 'Etel', 'kg', 0.03, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('gumicukor', 'Etel', 'kg', 0.03, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('cukorka', 'Etel', 'kg', 0.03, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('bonbon', 'Etel', 'kg', 0.03, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('pillecukor', 'Etel', 'kg', 0.03, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('gesztenyepüré', 'Etel', 'kg', 0.12, 'desszert', 'készen', 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('somlói galuska', 'Etel', 'kg', 0.12, 'desszert', 'készen', 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('aranygaluska', 'Etel', 'kg', 0.12, 'desszert', 'készen', 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('tejbegríz', 'Etel', 'kg', 0.12, 'desszert', 'készen', 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('rizskoch', 'Etel', 'kg', 0.12, 'desszert', 'készen', 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('madártej', 'Etel', 'kg', 0.12, 'desszert', 'készen', 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('joghurt', 'Etel', 'kg', 0.17, 'desszert', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('majonézes kukorica', 'Etel', 'kg', 0.14, 'koret', 'készen', 'hasonló étel alapján: FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('tej', 'Ital', 'l', 0.24, 'ital', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('üdítő', 'Ital', 'l', 1.00, 'ital', NULL, 'Cooking For Crowds For Dummies (óránként 1-2 pohár, 3 órás bulira)'),
('kóla', 'Ital', 'l', 1.00, 'ital', NULL, 'Cooking For Crowds For Dummies (óránként 1-2 pohár, 3 órás bulira)'),
('cola', 'Ital', 'l', 1.00, 'ital', NULL, 'Cooking For Crowds For Dummies (óránként 1-2 pohár, 3 órás bulira)'),
('fanta', 'Ital', 'l', 1.00, 'ital', NULL, 'Cooking For Crowds For Dummies (óránként 1-2 pohár, 3 órás bulira)'),
('sprite', 'Ital', 'l', 1.00, 'ital', NULL, 'Cooking For Crowds For Dummies (óránként 1-2 pohár, 3 órás bulira)'),
('pepsi', 'Ital', 'l', 1.00, 'ital', NULL, 'Cooking For Crowds For Dummies (óránként 1-2 pohár, 3 órás bulira)'),
('limonádé', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('víz', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('ásványvíz', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('szóda', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('szörp', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('jeges tea', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('ice tea', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('tonik', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('gyömbér', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('narancslé', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('almalé', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('gyümölcslé', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('rostos lé', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('juice', 'Ital', 'l', 1.00, 'ital', NULL, 'hasonló étel alapján: Cooking For Crowds For Dummies'),
('puncs', 'Ital', 'l', 0.50, 'ital', NULL, 'Cooking For Crowds For Dummies (óránként 1-2 kis pohár)'),
('smoothie', 'Ital', 'l', 0.24, 'ital', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('turmix', 'Ital', 'l', 0.24, 'ital', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('shake', 'Ital', 'l', 0.24, 'ital', NULL, 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('energiaital', 'Ital', 'l', 0.25, 'ital', NULL, 'saját becslés, ellenőrizendő'),
('sör', 'Ital', 'l', 0.35, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('dreher', 'Ital', 'l', 0.35, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('soproni', 'Ital', 'l', 0.35, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('borsodi', 'Ital', 'l', 0.35, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('heineken', 'Ital', 'l', 0.35, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('kőbányai', 'Ital', 'l', 0.35, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('cider', 'Ital', 'l', 0.35, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('radler', 'Ital', 'l', 0.35, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('hard seltzer', 'Ital', 'l', 0.35, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('bor', 'Ital', 'l', 0.15, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('rozé', 'Ital', 'l', 0.15, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('pezsgő', 'Ital', 'l', 0.15, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('prosecco', 'Ital', 'l', 0.15, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('forralt bor', 'Ital', 'l', 0.15, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('vermut', 'Ital', 'l', 0.10, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('martini', 'Ital', 'l', 0.10, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('fröccs', 'Ital', 'l', 0.30, 'alkohol', 'készen', 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('pálinka', 'Ital', 'l', 0.04, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('vodka', 'Ital', 'l', 0.04, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('whisky', 'Ital', 'l', 0.04, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('whiskey', 'Ital', 'l', 0.04, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('rum', 'Ital', 'l', 0.04, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('gin', 'Ital', 'l', 0.04, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('tequila', 'Ital', 'l', 0.04, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('konyak', 'Ital', 'l', 0.04, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('brandy', 'Ital', 'l', 0.04, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('jägermeister', 'Ital', 'l', 0.04, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('jäger', 'Ital', 'l', 0.04, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('unicum', 'Ital', 'l', 0.04, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('hubertus', 'Ital', 'l', 0.04, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('fütyülős', 'Ital', 'l', 0.04, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('bacardi', 'Ital', 'l', 0.04, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('jack daniels', 'Ital', 'l', 0.04, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('jim beam', 'Ital', 'l', 0.04, 'alkohol', NULL, 'hasonló étel alapján: NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('likőr', 'Ital', 'l', 0.07, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('baileys', 'Ital', 'l', 0.07, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('aperol', 'Ital', 'l', 0.07, 'alkohol', NULL, 'NIAAA: 1 egység alkohol (5%-os sör 355 ml, 12%-os bor 148 ml, 40%-os tömény 44 ml)'),
('koktél', 'Ital', 'db', 1.00, 'alkohol', NULL, 'saját becslés, ellenőrizendő'),
('mojito', 'Ital', 'db', 1.00, 'alkohol', NULL, 'saját becslés, ellenőrizendő'),
('alkoholmentes sör', 'Ital', 'l', 0.50, 'ital', NULL, 'saját becslés, ellenőrizendő'),
('sör 0%', 'Ital', 'l', 0.50, 'ital', NULL, 'saját becslés, ellenőrizendő'),
('tea', 'Ital', 'l', 0.36, 'meleg_ital', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('kakaó', 'Ital', 'l', 0.24, 'meleg_ital', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('forró csoki', 'Ital', 'l', 0.24, 'meleg_ital', 'készen', 'FDA 21 CFR 101.12, egy alkalomra szokásos adag'),
('kávé', 'Ital', 'l', 0.20, 'meleg_ital', 'készen', 'saját becslés, ellenőrizendő')
ON DUPLICATE KEY UPDATE
  `adag_csoport` = VALUES(`adag_csoport`),
  `adag_egyseg` = IF(`adag_forras` LIKE 'saját becslés%', VALUES(`adag_egyseg`), `adag_egyseg`),
  `adag_fejenkent` = IF(`adag_forras` LIKE 'saját becslés%', VALUES(`adag_fejenkent`), `adag_fejenkent`),
  `adag_megjegyzes` = IF(`adag_forras` LIKE 'saját becslés%', VALUES(`adag_megjegyzes`), `adag_megjegyzes`),
  `adag_forras` = IF(`adag_forras` LIKE 'saját becslés%', VALUES(`adag_forras`), `adag_forras`);

COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
