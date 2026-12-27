-- Regebbi adatbazis felzarkoztatasa: ami az elso valtozat ota kerult az alaptablakba.
-- Az "npm run beallitas" magatol lefuttatja, az adatbazis.sql-ben mar benne van.

ALTER TABLE `felhasznalo`
  ADD COLUMN IF NOT EXISTS `felhasznalo_szuletesi_datum` date DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `felhasznalo_szin` char(7) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS `felhasznalo_avatar` varchar(16) DEFAULT NULL;

ALTER TABLE `buli`
  ADD COLUMN IF NOT EXISTS `buli_egyenlo_elosztas` tinyint(1) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS `buli_szin` varchar(20) DEFAULT NULL;

ALTER TABLE `zenek`
  ADD COLUMN IF NOT EXISTS `buli_id` int(11) DEFAULT NULL;

CREATE TABLE IF NOT EXISTS `naplo` (
  `naplo_id` int(11) NOT NULL AUTO_INCREMENT,
  `felhasznalo_id` int(11) DEFAULT NULL,
  `buli_id` int(11) DEFAULT NULL,
  `muvelet_tipus` varchar(50) DEFAULT NULL,
  `leiras` varchar(255) DEFAULT NULL,
  `datum` datetime NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`naplo_id`),
  KEY `felhasznalo_id` (`felhasznalo_id`),
  KEY `buli_id` (`buli_id`),
  CONSTRAINT `naplo_ibfk_1` FOREIGN KEY (`felhasznalo_id`) REFERENCES `felhasznalo` (`felhasznalo_id`),
  CONSTRAINT `naplo_ibfk_2` FOREIGN KEY (`buli_id`) REFERENCES `buli` (`buli_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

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
