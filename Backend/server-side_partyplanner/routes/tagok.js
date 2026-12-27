const express = require("express");
const router = express.Router();
const pool = require("../db");
const naploz = require("../naplozas");
const { urlbol, sorbol, csakTag, csakNyitott, csakSzervezo } = require("../middleware/jogosultsag");
const { ellenoriz, valasztek, igenNem } = require("../middleware/ellenorzes");

const tagBulija = sorbol("tagok", "tagok_id");


const statuszSzoveg = { 0: "nem jön", 1: "jön", 2: "talán" };

// A buli letrehozojat nem lehet eltavolitani, es a szervezoi jogat sem lehet elvenni
async function nemALetrehozo(req, res, next) {
  const [sorok] = await pool.query(
    "SELECT t.tagok_id FROM tagok t JOIN buli b ON b.buli_id = t.buli_id AND b.felhasznalo_id = t.felhasznalo_id WHERE t.tagok_id = ?",
    [req.params.id]
  );
  if (sorok.length > 0) {
    return res.status(403).json({ error: "A buli letrehozojat nem lehet eltavolitani vagy lefokozni." });
  }
  next();
}

//egy buli osszes tagja, a felhasznalo nevevel egyutt
router.get("/buli/:buliId", csakTag(urlbol("buliId")), async (req, res) => {
  try {
    const { buliId } = req.params;
    const [sorok] = await pool.query(
      `SELECT t.tagok_id, t.buli_id, t.felhasznalo_id, t.tagok_szervezo, t.tagok_statusz,
              f.felhasznalo_nev, f.felhasznalo_email, f.felhasznalo_szin, f.felhasznalo_avatar
       FROM tagok t
       JOIN felhasznalo f ON t.felhasznalo_id = f.felhasznalo_id
       WHERE t.buli_id = ?`,
      [buliId]
    );
    res.json(sorok);
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a tagok lekerdezesekor." });
  }
});

// reszveteli statusz modositasa (ott leszek / nem leszek ott / talan)

router.put("/:id/statusz", csakTag(tagBulija), csakNyitott, ellenoriz(valasztek("tagok_statusz", [0, 1, 2])), async (req, res) => {
  try {
    const { id } = req.params;

    // mindenki csak a sajat valaszat allithatja
    if (req.tag.tagok_id !== Number(id)) {
      return res.status(403).json({ error: "Csak a sajat reszveteledet modosithatod." });
    }

    const { tagok_statusz } = req.body;

    const [regiSorok] = await pool.query(
      `SELECT t.tagok_statusz, t.buli_id, t.felhasznalo_id, f.felhasznalo_nev, b.buli_nev
       FROM tagok t
       JOIN felhasznalo f ON t.felhasznalo_id = f.felhasznalo_id
       JOIN buli b ON t.buli_id = b.buli_id
       WHERE t.tagok_id = ?`,
      [id]
    );

    if (regiSorok.length === 0) {
      return res.status(404).json({ error: "A tag nem talalhato!" });
    }

    const regi = regiSorok[0];

    const [eredmeny] = await pool.query(
      "UPDATE tagok SET tagok_statusz = ? WHERE tagok_id = ?",
      [tagok_statusz, id]
    );

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A tag nem talalhato!" });
    }

    const regiSzoveg = statuszSzoveg[regi.tagok_statusz] ?? "még nem válaszolt";
    const ujSzoveg = statuszSzoveg[tagok_statusz] ?? tagok_statusz;
    const leiras = `${regi.felhasznalo_nev} részvétele: ${regiSzoveg} → ${ujSzoveg}`;

    await naploz(regi.felhasznalo_id, regi.buli_id, "statusz_valtas", leiras);

    res.json({ tagok_id: Number(id), tagok_statusz });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a statusz modositasakor." });
  }
});

// szervezove kinevezes / visszavonas
router.put("/:id/szervezo", csakTag(tagBulija), csakNyitott, csakSzervezo, nemALetrehozo, ellenoriz(igenNem("tagok_szervezo")), async (req, res) => {
  try {
    const { id } = req.params;
    const { tagok_szervezo } = req.body;

    const [eredmeny] = await pool.query(
      "UPDATE tagok SET tagok_szervezo = ? WHERE tagok_id = ?",
      [tagok_szervezo ? 1 : 0, id]
    );

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A tag nem talalhato!" });
    }

    res.json({ tagok_id: Number(id), tagok_szervezo: tagok_szervezo ? 1 : 0 });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a szervezo modositasakor." });
  }
});

// tag eltavolitasa (csak a host)

router.delete("/:id", csakTag(tagBulija), csakNyitott, csakSzervezo, nemALetrehozo, async (req, res) => {
  try {
    const { id } = req.params;

    // szavazatai torlodnek, teendoi es kiadasai gazdatlanok lesznek
    await pool.query("DELETE FROM etel_ital_szavazat WHERE tagok_id = ?", [id]);
    await pool.query("DELETE FROM zene_mufaj_szavazas WHERE tagok_id = ?", [id]);
    await pool.query("UPDATE teendok SET tagok_id = NULL WHERE tagok_id = ?", [id]);
    await pool.query("UPDATE penzugyek SET tagok_id = NULL WHERE tagok_id = ?", [id]);

    const [eredmeny] = await pool.query("DELETE FROM tagok WHERE tagok_id = ?", [id]);

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A tag nem talalhato!" });
    }

    res.json({ uzenet: "A tag sikeresen eltavolitva lett." });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a tag eltavolitasakor." });
  }
});

module.exports = router;
