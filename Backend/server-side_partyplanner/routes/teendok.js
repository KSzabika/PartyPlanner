const express = require("express");
const router = express.Router();
const pool = require("../db");
const naploz = require("../naplozas");
const { urlbol, torzsbol, sorbol, csakTag, csakNyitott, csakSzervezo, buliTagja } = require("../middleware/jogosultsag");
const { ellenoriz, szoveg, nemKotelezoAzonosito, igenNem } = require("../middleware/ellenorzes");
const { body } = require("express-validator");
const { bevasarlasTeendo } = require("../bevasarlolista");

const teendoBulija = sorbol("teendok", "teendo_id");

router.get("/buli/:buliId", csakTag(urlbol("buliId")), async (req, res) => {
  try {
    const { buliId } = req.params;
    const [sorok] = await pool.query(
      "SELECT * FROM teendok WHERE buli_id = ? ORDER BY teendo_hatarido ASC",
      [buliId]
    );

    // a bevasarlas is teendo, a lista elejen
    const bevasarlas = await bevasarlasTeendo(buliId);
    res.json(bevasarlas ? [bevasarlas, ...sorok] : sorok);
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a teendok lekerdezesekor." });
  }
});

const ujTeendo = ellenoriz(
  szoveg("teendo_nev", 255),
  body("teendo_hatarido")
    .optional({ values: "falsy" })
    .custom((ertek) => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(ertek) && !Number.isNaN(new Date(ertek).getTime()))
    .withMessage("Ervenytelen hatarido."),
  nemKotelezoAzonosito("tagok_id")
);

//uj teendo letrehozasa
router.post("/", csakTag(torzsbol), csakNyitott, ujTeendo, async (req, res) => {
  try {
    const { buli_id, teendo_nev, teendo_hatarido, tagok_id } = req.body;

    if (tagok_id && !(await buliTagja(tagok_id, buli_id))) {
      return res.status(400).json({ error: "A felelos nem tagja ennek a bulinak!" });
    }

    const [eredmeny] = await pool.query(
      `INSERT INTO teendok (buli_id, tagok_id, teendo_hatarido, teendo_statusz, teendo_nev)
       VALUES (?, ?, ?, 0, ?)`,
      [buli_id, tagok_id || null, teendo_hatarido || null, teendo_nev]
    );

    res.status(201).json({
      teendo_id: eredmeny.insertId,
      buli_id,
      tagok_id: tagok_id || null,
      teendo_hatarido: teendo_hatarido || null,
      teendo_statusz: 0,
      teendo_nev
    });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a teendo letrehozasakor." });
  }
});

//valaki elvallalja a teendot
router.put("/:id/vallalas", csakTag(teendoBulija), csakNyitott, async (req, res) => {
  try {
    const { id } = req.params;
    const { tagok_id } = req.tag; // mindenki csak a sajat neveben vallalhat

    const [teendoSorok] = await pool.query("SELECT * FROM teendok WHERE teendo_id = ?", [id]);

    if (teendoSorok.length === 0) {
      return res.status(404).json({ error: "A teendo nem talalhato!" });
    }

    // csak a gazdatlan teendo vallalhato el (a szervezo a kiosztassal adhatja masnak)
    const [eredmeny] = await pool.query("UPDATE teendok SET tagok_id = ? WHERE teendo_id = ? AND tagok_id IS NULL", [
      tagok_id,
      id
    ]);
    if (eredmeny.affectedRows === 0) {
      return res.status(409).json({ error: "Ezt a teendot mar valaki elvallalta!" });
    }

    const [infoSorok] = await pool.query(
      `SELECT f.felhasznalo_id, f.felhasznalo_nev, t.buli_id
       FROM tagok t
       JOIN felhasznalo f ON t.felhasznalo_id = f.felhasznalo_id
       WHERE t.tagok_id = ?`,
      [tagok_id]
    );

    if (infoSorok.length > 0) {
      const info = infoSorok[0];
      await naploz(
        info.felhasznalo_id,
        info.buli_id,
        "teendo_vallalas",
        `${info.felhasznalo_nev} elvállalta a teendőt: ${teendoSorok[0].teendo_nev}`
      );
    }

    res.json({ teendo_id: Number(id), tagok_id });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a teendo vallalasakor." });
  }
});

// a tag neve a naplohoz
async function tagNev(tagokId) {
  const [sorok] = await pool.query(
    "SELECT f.felhasznalo_nev FROM tagok t JOIN felhasznalo f ON t.felhasznalo_id = f.felhasznalo_id WHERE t.tagok_id = ?",
    [tagokId]
  );
  return sorok[0]?.felhasznalo_nev;
}

// "megsem vallalom": csak a sajat vallalasat mondhatja vissza, amig nincs kesz
router.delete("/:id/vallalas", csakTag(teendoBulija), csakNyitott, async (req, res) => {
  const { id } = req.params;
  const { tagok_id, buli_id } = req.tag;
  const [eredmeny] = await pool.query(
    "UPDATE teendok SET tagok_id = NULL WHERE teendo_id = ? AND tagok_id = ? AND teendo_statusz = 0",
    [id, tagok_id]
  );
  if (eredmeny.affectedRows === 0) {
    return res.status(400).json({ error: "Ezt a teendot nem te vallaltad, vagy mar kesz." });
  }

  const [[teendo]] = await pool.query("SELECT teendo_nev FROM teendok WHERE teendo_id = ?", [id]);
  await naploz(req.felhasznaloId, buli_id, "teendo_lemondas", `${await tagNev(tagok_id)} mégsem vállalja: ${teendo.teendo_nev}`);
  res.json({ teendo_id: Number(id), tagok_id: null });
});

// a szervezo barkinek kioszthatja, masnak adhatja, vagy ujra szabadda teheti (tagok_id: null)
router.put("/:id/felelos", csakTag(teendoBulija), csakNyitott, csakSzervezo, ellenoriz(nemKotelezoAzonosito("tagok_id")), async (req, res) => {
  const { id } = req.params;
  const tagok_id = req.body?.tagok_id ?? null;
  const { buli_id } = req.tag;

  if (tagok_id !== null && !(await buliTagja(tagok_id, buli_id))) {
    return res.status(400).json({ error: "A felelos nem tagja ennek a bulinak!" });
  }

  await pool.query("UPDATE teendok SET tagok_id = ? WHERE teendo_id = ?", [tagok_id, id]);

  const [[teendo]] = await pool.query("SELECT teendo_nev FROM teendok WHERE teendo_id = ?", [id]);
  const kinek = tagok_id === null ? "újra szabad" : await tagNev(tagok_id);
  await naploz(req.felhasznaloId, buli_id, "teendo_kiosztas", `Teendő kiosztva: ${teendo.teendo_nev} → ${kinek}`);
  res.json({ teendo_id: Number(id), tagok_id });
});

//elkeszult / nem keszult jelzese: a felelos vagy a szervezo
router.put("/:id/statusz", csakTag(teendoBulija), csakNyitott, ellenoriz(igenNem("teendo_statusz")), async (req, res) => {
  try {
    const { id } = req.params;
    const { teendo_statusz } = req.body;

    const [[teendo]] = await pool.query("SELECT tagok_id FROM teendok WHERE teendo_id = ?", [id]);
    if (!req.tag.tagok_szervezo && teendo.tagok_id !== req.tag.tagok_id) {
      return res.status(403).json({ error: "Csak a sajat teendodet jelolheted kesznek." });
    }

    const [eredmeny] = await pool.query(
      "UPDATE teendok SET teendo_statusz = ? WHERE teendo_id = ?",
      [teendo_statusz, id]
    );

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A teendo nem talalhato!" });
    }

    res.json({ teendo_id: Number(id), teendo_statusz });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a teendo statusz modositasakor." });
  }
});

// torles (csak a szervezo)
router.delete("/:id", csakTag(teendoBulija), csakNyitott, csakSzervezo, async (req, res) => {
  try {
    const { id } = req.params;
    const [eredmeny] = await pool.query("DELETE FROM teendok WHERE teendo_id = ?", [id]);

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A teendo nem talalhato!" });
    }

    res.json({ uzenet: "A teendo sikeresen torolve lett." });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a teendo torlesekor." });
  }
});

module.exports = router;
