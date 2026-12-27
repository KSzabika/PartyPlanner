const express = require("express");
const router = express.Router();
const pool = require("../db");
const naploz = require("../naplozas");
const { urlbol, torzsbol, sorbol, csakTag, csakNyitott, buliTagja } = require("../middleware/jogosultsag");
const { ellenoriz, szoveg, egesz, nemKotelezoAzonosito } = require("../middleware/ellenorzes");
const { body } = require("express-validator");

const kiadasBulija = sorbol("penzugyek", "penzugy_id");

// Csak az modosithatja, aki fizeti, vagy a szervezo
async function sajatVagySzervezo(req, res, next) {
  const [sorok] = await pool.query("SELECT tagok_id FROM penzugyek WHERE penzugy_id = ?", [req.params.id]);
  if (!req.tag.tagok_szervezo && sorok[0]?.tagok_id !== req.tag.tagok_id) {
    return res.status(403).json({ error: "Csak a sajat kiadasodat modosithatod." });
  }
  next();
}


router.get("/buli/:buliId", csakTag(urlbol("buliId")), async (req, res) => {
  try {
    const { buliId } = req.params;
    const [sorok] = await pool.query("SELECT * FROM penzugyek WHERE buli_id = ?", [buliId]);
    res.json(sorok);
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a penzugyek lekerdezesekor." });
  }
});

// teljes koltseg / befizetett / hatralek
router.get("/buli/:buliId/osszesites", csakTag(urlbol("buliId")), async (req, res) => {
  try {
    const { buliId } = req.params;
    const [sorok] = await pool.query(
      `SELECT SUM(penzugy_osszeg) AS teljes_koltseg, SUM(penzugy_befizetett) AS teljes_befizetett
       FROM penzugyek WHERE buli_id = ?`,
      [buliId]
    );

    const teljes = sorok[0].teljes_koltseg || 0;
    const befizetett = sorok[0].teljes_befizetett || 0;

    res.json({ teljes_koltseg: teljes, teljes_befizetett: befizetett, hatralek: teljes - befizetett });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba az osszesites lekerdezesekor." });
  }
});

const LEGTOBB = 100000000; // Ft
const kiadasAdatok = [
  szoveg("penzugy_megnevezes", 150),
  egesz("penzugy_osszeg", 1, LEGTOBB),
  nemKotelezoAzonosito("tagok_id") // tagok_id nelkul vallalhato
];
const nemTobbAzArnal = body("penzugy_befizetett")
  .custom((befizetett, { req }) => (befizetett ?? 0) <= req.body.penzugy_osszeg)
  .withMessage("A befizetett osszeg nem lehet tobb a kiadasnal.");
const ujKiadas = ellenoriz(
  ...kiadasAdatok,
  body("penzugy_befizetett").optional({ values: "null" }).isInt({ min: 0 }).withMessage("Ervenytelen befizetett osszeg."),
  nemTobbAzArnal
);

//uj kiadas rogzitese
router.post("/", csakTag(torzsbol), csakNyitott, ujKiadas, async (req, res) => {
  try {
    const { buli_id, tagok_id, penzugy_megnevezes, penzugy_osszeg, penzugy_befizetett } = req.body;

    if (tagok_id && !(await buliTagja(tagok_id, buli_id))) {
      return res.status(400).json({ error: "A fizeto nem tagja ennek a bulinak!" });
    }

    const [eredmeny] = await pool.query(
      `INSERT INTO penzugyek (buli_id, tagok_id, penzugy_megnevezes, penzugy_osszeg, penzugy_fenntartas, penzugy_befizetett)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [buli_id, tagok_id || null, penzugy_megnevezes, penzugy_osszeg, penzugy_osszeg, penzugy_befizetett || 0]
    );

    // az kerul a naploba, aki felvette (nem az, aki fizeti)
    await naploz(
      req.felhasznaloId,
      buli_id,
      "koltseg_rogzites",
      `Rögzített egy kiadást: ${penzugy_megnevezes} (${penzugy_osszeg} Ft)`
    );

    res.status(201).json({ penzugy_id: eredmeny.insertId, buli_id, tagok_id, penzugy_megnevezes, penzugy_osszeg });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a kiadas rogzitesekor." });
  }
});

// kiadas modositasa
router.put("/:id", csakTag(kiadasBulija), csakNyitott, sajatVagySzervezo, ellenoriz(...kiadasAdatok), async (req, res) => {
  try {
    const { id } = req.params;
    const { penzugy_megnevezes, penzugy_osszeg, tagok_id } = req.body;

    if (tagok_id && !(await buliTagja(tagok_id, req.tag.buli_id))) {
      return res.status(400).json({ error: "A fizeto nem tagja ennek a bulinak!" });
    }

    const [eredmeny] = await pool.query(
      `UPDATE penzugyek
       SET penzugy_megnevezes = ?, penzugy_osszeg = ?, penzugy_fenntartas = ?, tagok_id = ?,
           penzugy_befizetett = LEAST(penzugy_befizetett, ?)
       WHERE penzugy_id = ?`,
      [penzugy_megnevezes, penzugy_osszeg, penzugy_osszeg, tagok_id || null, penzugy_osszeg, id]
    );

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A kiadas nem talalhato!" });
    }

    res.json({ penzugy_id: Number(id), penzugy_megnevezes, penzugy_osszeg, tagok_id: tagok_id || null });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a kiadas modositasakor." });
  }
});

// kiadas vallalasa
router.put("/:id/vallalas", csakTag(kiadasBulija), csakNyitott, async (req, res) => {
  try {
    const { id } = req.params;
    const { tagok_id } = req.tag; // mindenki csak a sajat neveben vallalhat

    const [eredmeny] = await pool.query(
      "UPDATE penzugyek SET tagok_id = ? WHERE penzugy_id = ? AND tagok_id IS NULL",
      [tagok_id, id]
    );

    if (eredmeny.affectedRows === 0) {
      return res.status(400).json({ error: "Ezt a kiadast mar valaki vallalta!" });
    }

    res.json({ penzugy_id: Number(id), tagok_id });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a vallalaskor." });
  }
});

// "megsem vallalom": csak a sajatjat, es csak ha meg nem fizetett bele
router.delete("/:id/vallalas", csakTag(kiadasBulija), csakNyitott, async (req, res) => {
  const { id } = req.params;
  const [eredmeny] = await pool.query(
    "UPDATE penzugyek SET tagok_id = NULL WHERE penzugy_id = ? AND tagok_id = ? AND COALESCE(penzugy_befizetett, 0) = 0",
    [id, req.tag.tagok_id]
  );
  if (eredmeny.affectedRows === 0) {
    return res.status(400).json({ error: "Ezt nem te vallaltad, vagy mar fizettel bele." });
  }
  res.json({ penzugy_id: Number(id), tagok_id: null });
});

//befizetett osszeg frissitese
router.put("/:id/befizetes", csakTag(kiadasBulija), csakNyitott, sajatVagySzervezo, ellenoriz(egesz("penzugy_befizetett", 0, LEGTOBB)), async (req, res) => {
  try {
    const { id } = req.params;
    const { penzugy_befizetett } = req.body;

    const [[kiadas]] = await pool.query("SELECT penzugy_osszeg FROM penzugyek WHERE penzugy_id = ?", [id]);
    if (penzugy_befizetett > kiadas.penzugy_osszeg) {
      return res.status(422).json({ error: "A befizetett osszeg nem lehet tobb a kiadasnal." });
    }

    await pool.query("UPDATE penzugyek SET penzugy_befizetett = ? WHERE penzugy_id = ?", [penzugy_befizetett, id]);

    res.json({ penzugy_id: Number(id), penzugy_befizetett });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a befizetes rogzitesekor." });
  }
});

// kiadas torlese: aki fizeti, vagy a szervezo
router.delete("/:id", csakTag(kiadasBulija), csakNyitott, sajatVagySzervezo, async (req, res) => {
  const { id } = req.params;
  const [[kiadas]] = await pool.query("SELECT penzugy_megnevezes FROM penzugyek WHERE penzugy_id = ?", [id]);
  await pool.query("DELETE FROM penzugyek WHERE penzugy_id = ?", [id]);

  await naploz(req.felhasznaloId, req.tag.buli_id, "koltseg_torles", `Törölt egy kiadást: ${kiadas.penzugy_megnevezes}`);
  res.json({ uzenet: "A kiadas torolve." });
});

module.exports = router;
