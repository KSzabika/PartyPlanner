const express = require("express");
const router = express.Router();
const pool = require("../db");
const crypto = require("crypto");
const naploz = require("../naplozas");
const { urlbol, csakTag, csakSzervezo, csakNyitott } = require("../middleware/jogosultsag");
const { ellenoriz, szoveg, nemKotelezoSzoveg, igenNem, valasztek, maiVagyKesobbi } = require("../middleware/ellenorzes");
const { sorban } = require("../middleware/sorban");

// Egyszeru, veletlenszeru meghivo kod generalasa
function kodGeneralas() {
  // a Math.random() kitalalhato lenne
  const betuk = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 8 }, () => betuk[crypto.randomInt(betuk.length)]).join("");
}

// valaszthato jegyszinek (a frontenden: segedek.ts, BULI_SZINEK)
const SZINEK = ["lila", "rozsaszin", "piros", "narancs", "zold", "turkiz", "kek", "ejfel"];

const buliAdatok = ellenoriz(
  szoveg("buli_nev", 150),
  maiVagyKesobbi("buli_datum"),
  nemKotelezoSzoveg("buli_helyszin", 255),
  valasztek("buli_szin", SZINEK).optional({ values: "null" })
);

// Var-e kitoltesre a kerdoiv? A szervezonek, lezajlott bulinal, ha volt etel vagy ital
const KERDOIV_VAR = `(t.tagok_szervezo = 1 AND b.buli_datum < CURDATE()
  AND NOT EXISTS (SELECT 1 FROM buli_kerdoiv k WHERE k.buli_id = b.buli_id)
  AND EXISTS (SELECT 1 FROM etel_ital_lehetoseg l WHERE l.buli_id = b.buli_id)) AS kerdoiv_var`;

// a bejelentkezett felhasznalo bulijai (szervezo vagy tag)
router.get("/sajat", async (req, res) => {
  try {
    const [sorok] = await pool.query(
      `SELECT b.*, ${KERDOIV_VAR}
       FROM buli b
       JOIN tagok t ON t.buli_id = b.buli_id
       WHERE t.felhasznalo_id = ?
       ORDER BY b.buli_datum ASC`,
      [req.felhasznaloId]
    );
    res.json(sorok);
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a felhasznalo bulijainak lekerdezesekor." });
  }
});

router.get("/:id", csakTag(urlbol("id")), async (req, res) => {
  try {
    const { id } = req.params;
    const [sorok] = await pool.query(
      `SELECT b.*, ${KERDOIV_VAR} FROM buli b JOIN tagok t ON t.buli_id = b.buli_id AND t.tagok_id = ? WHERE b.buli_id = ?`,
      [req.tag.tagok_id, id]
    );

    if (sorok.length === 0) {
      return res.status(404).json({ error: "A buli nem talalhato!" });
    }

    res.json(sorok[0]);
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a buli lekerdezesekor." });
  }
});

// uj buli letrehozasa

router.post("/", buliAdatok, async (req, res) => {
  try {
    const { buli_nev, buli_datum, buli_helyszin, buli_szin } = req.body;
    const felhasznalo_id = req.felhasznaloId;

    const meghivo_kod = kodGeneralas();

    const [eredmeny] = await pool.query(
      `INSERT INTO buli (buli_nev, felhasznalo_id, buli_datum, buli_helyszin, buli_szin, meghivo_kod)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [buli_nev, felhasznalo_id, buli_datum, buli_helyszin || null, buli_szin || null, meghivo_kod]
    );

    const buliId = eredmeny.insertId;

    const [tagEredmeny] = await pool.query(
      `INSERT INTO tagok (buli_id, felhasznalo_id, tagok_szervezo, tagok_statusz)
       VALUES (?, ?, 1, 1)`,
      [buliId, felhasznalo_id]
    );

    await naploz(felhasznalo_id, buliId, "buli_letrehozas", `Létrehozta a bulit: ${buli_nev}`);

    res.status(201).json({
      buli_id: buliId,
      buli_nev,
      felhasznalo_id,
      buli_datum,
      buli_helyszin: buli_helyszin || null,
      meghivo_kod,
      tagok_id: tagEredmeny.insertId
    });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a buli letrehozasakor." });
  }
});

//buli adatainak modositasa
router.put("/:id", csakTag(urlbol("id")), csakSzervezo, csakNyitott, buliAdatok, async (req, res) => {
  try {
    const { id } = req.params;
    const { buli_nev, buli_datum, buli_helyszin, buli_szin } = req.body;

    const [eredmeny] = await pool.query(
      "UPDATE buli SET buli_nev = ?, buli_datum = ?, buli_helyszin = ?, buli_szin = COALESCE(?, buli_szin) WHERE buli_id = ?",
      [buli_nev, buli_datum, buli_helyszin || null, buli_szin || null, id]
    );

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A buli nem talalhato!" });
    }

    await naploz(req.felhasznaloId, id, "buli_modositas", `Módosította a bulit: ${buli_nev}`);

    res.json({ buli_id: Number(id), buli_nev, buli_datum, buli_helyszin: buli_helyszin || null });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a buli modositasakor." });
  }
});

// egyenlo elosztas ki/be
router.put("/:id/elosztas", csakTag(urlbol("id")), csakSzervezo, csakNyitott, ellenoriz(igenNem("buli_egyenlo_elosztas")), async (req, res) => {
  try {
    const { id } = req.params;
    const { buli_egyenlo_elosztas } = req.body;

    const [eredmeny] = await pool.query(
      "UPDATE buli SET buli_egyenlo_elosztas = ? WHERE buli_id = ?",
      [buli_egyenlo_elosztas ? 1 : 0, id]
    );

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A buli nem talalhato!" });
    }

    res.json({ buli_id: Number(id), buli_egyenlo_elosztas: buli_egyenlo_elosztas ? 1 : 0 });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba az elosztas modositasakor." });
  }
});


// buli torlese (elobb a hozza tartozo sorok)
// a kutatas_adat tabla nevtelen sorai megmaradnak: azokbol nem derul ki, melyik buli volt
router.delete("/:id", csakTag(urlbol("id")), csakSzervezo, async (req, res) => {
  try {
    const { id } = req.params;

    await pool.query(
      `DELETE s FROM etel_ital_szavazat s
       JOIN etel_ital_lehetoseg l ON s.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
       WHERE l.buli_id = ?`,
      [id]
    );
    await pool.query("DELETE FROM etel_ital_lehetoseg WHERE buli_id = ?", [id]);
    await pool.query(
      `DELETE s FROM zene_mufaj_szavazas s
       JOIN zene_lehetosegek zl ON s.zene_lehetoseg_id = zl.zene_lehetoseg_id
       WHERE zl.buli_id = ?`,
      [id]
    );
    await pool.query("DELETE FROM zene_lehetosegek WHERE buli_id = ?", [id]);
    await pool.query("DELETE FROM zenek WHERE buli_id = ?", [id]);
    await pool.query("DELETE FROM teendok WHERE buli_id = ?", [id]);
    await pool.query("DELETE FROM penzugyek WHERE buli_id = ?", [id]);
    await pool.query("DELETE FROM naplo WHERE buli_id = ?", [id]);
    await pool.query("DELETE FROM tagok WHERE buli_id = ?", [id]);

    const [eredmeny] = await pool.query("DELETE FROM buli WHERE buli_id = ?", [id]);

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A buli nem talalhato!" });
    }

    res.json({ uzenet: "A buli sikeresen torolve lett." });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a buli torlesekor." });
  }
});

// ugyanattol a felhasznalotol egyszerre csak egy (dupla kattintasnal se legyen ketszer tag)
const felhasznalonkent = sorban((req) => `csatlakozas-${req.felhasznaloId}`);

//csatlakozas meghivo kod alapjan
router.post("/csatlakozas", ellenoriz(szoveg("meghivo_kod", 100)), felhasznalonkent, async (req, res) => {
  try {
    const { meghivo_kod } = req.body;
    const felhasznalo_id = req.felhasznaloId;

    const [buliSorok] = await pool.query("SELECT *, buli_datum < CURDATE() AS lezajlott FROM buli WHERE meghivo_kod = ?", [meghivo_kod]);

    if (buliSorok.length === 0) {
      return res.status(404).json({ error: "Ervenytelen meghivo kod!" });
    }

    const { lezajlott, ...buli } = buliSorok[0];
    if (lezajlott) {
      return res.status(409).json({ error: "Ez a buli mar lezajlott." });
    }

    const [mar] = await pool.query(
      "SELECT tagok_id FROM tagok WHERE buli_id = ? AND felhasznalo_id = ?",
      [buli.buli_id, felhasznalo_id]
    );

    if (mar.length > 0) {
      return res.status(400).json({ error: "Mar tagja vagy ennek a bulinak!" });
    }

    const [eredmeny] = await pool.query(
      `INSERT INTO tagok (buli_id, felhasznalo_id, tagok_szervezo, tagok_statusz)
       VALUES (?, ?, 0, NULL)`,
      [buli.buli_id, felhasznalo_id]
    );

    await naploz(felhasznalo_id, buli.buli_id, "csatlakozas", `Csatlakozott a bulihoz: ${buli.buli_nev}`);

    res.status(201).json({ tagok_id: eredmeny.insertId, buli });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a csatlakozas soran." });
  }
});

module.exports = router;
