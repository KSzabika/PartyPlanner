const express = require("express");
const router = express.Router();
const pool = require("../db");
const { urlbol, torzsbol, csakTag, csakNyitott, sorbol } = require("../middleware/jogosultsag");
const { ellenoriz, szoveg, igenNem } = require("../middleware/ellenorzes");
const { bulinkent } = require("../middleware/sorban");

// a szavazatnal vagy a lehetoseg, vagy a buli azonositoja jon
const lehetosegBulija = sorbol("zene_lehetosegek", "zene_lehetoseg_id", (req) => req.body?.zene_lehetoseg_id);
const szavazatBulija = (req) => (req.body?.zene_lehetoseg_id ? lehetosegBulija(req) : torzsbol(req));

//egy buli zenei mufajai: a fix mufajok + a buli sajat mufajai, a szavazatok osszesitesevel
router.get("/buli/:buliId", csakTag(urlbol("buliId")), async (req, res) => {
  try {
    const { buliId } = req.params;
    // sajat szavazat jelolese
    const tagokId = req.tag.tagok_id;
    const [sorok] = await pool.query(
      `SELECT z.zene_id, z.zene_mufaj_neve, zl.zene_lehetoseg_id,
              (z.buli_id IS NOT NULL) AS sajat_mufaj,
              COUNT(CASE WHEN s.zene_szavazat = 1 THEN 1 END) AS igen_szavazatok,
              COUNT(CASE WHEN s.zene_szavazat = 1 AND s.tagok_id = ? THEN 1 END) AS sajat_szavazat
       FROM zenek z
       LEFT JOIN zene_lehetosegek zl ON zl.zene_id = z.zene_id AND zl.buli_id = ?
       LEFT JOIN zene_mufaj_szavazas s ON s.zene_lehetoseg_id = zl.zene_lehetoseg_id
       WHERE z.buli_id IS NULL OR z.buli_id = ?
       GROUP BY z.zene_id, z.zene_mufaj_neve, z.buli_id, zl.zene_lehetoseg_id
       ORDER BY z.zene_id`,
      [tagokId, buliId, buliId]
    );
    res.json(sorok);
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a zenei lehetosegek lekerdezesekor." });
  }
});

// uj mufaj, csak ehhez a bulihoz
router.post("/mufaj", csakTag(torzsbol), csakNyitott, ellenoriz(szoveg("zene_mufaj_neve", 100)), bulinkent, async (req, res) => {
  try {
    const { buli_id, zene_mufaj_neve } = req.body;

    if (!buli_id || !zene_mufaj_neve) {
      return res.status(400).json({ error: "A buli_id es zene_mufaj_neve mezok kotelezok!" });
    }

    const [mar] = await pool.query(
      "SELECT zene_id FROM zenek WHERE zene_mufaj_neve = ? AND (buli_id IS NULL OR buli_id = ?)",
      [zene_mufaj_neve, buli_id]
    );

    if (mar.length > 0) {
      return res.status(400).json({ error: "Ez a mufaj mar szerepel a listan!" });
    }

    const [uj] = await pool.query(
      "INSERT INTO zenek (zene_mufaj_neve, buli_id) VALUES (?, ?)",
      [zene_mufaj_neve, buli_id]
    );

    const [eredmeny] = await pool.query(
      "INSERT INTO zene_lehetosegek (zene_id, buli_id) VALUES (?, ?)",
      [uj.insertId, buli_id]
    );

    res.status(201).json({
      zene_id: uj.insertId,
      zene_lehetoseg_id: eredmeny.insertId,
      zene_mufaj_neve,
      buli_id
    });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a mufaj hozzaadasakor." });
  }
});

// szavazas leadasa / visszavonasa
router.post("/szavazat", csakTag(szavazatBulija), csakNyitott, ellenoriz(igenNem("zene_szavazat")), bulinkent, async (req, res) => {
  try {
    const { zene_id, buli_id, zene_szavazat } = req.body;
    const { tagok_id } = req.tag;
    let { zene_lehetoseg_id } = req.body;

    if ((!zene_lehetoseg_id && (!zene_id || !buli_id)) || zene_szavazat === undefined) {
      return res.status(400).json({
        error: "A zene_lehetoseg_id (vagy zene_id es buli_id) es zene_szavazat mezok kotelezok!"
      });
    }

    // fix mufajnal elso szavazatkor jon letre
    if (!zene_lehetoseg_id) {
      const [lehetosegSorok] = await pool.query(
        "SELECT zene_lehetoseg_id FROM zene_lehetosegek WHERE zene_id = ? AND buli_id = ?",
        [zene_id, buli_id]
      );

      if (lehetosegSorok.length > 0) {
        zene_lehetoseg_id = lehetosegSorok[0].zene_lehetoseg_id;
      } else {
        const [uj] = await pool.query(
          "INSERT INTO zene_lehetosegek (zene_id, buli_id) VALUES (?, ?)",
          [zene_id, buli_id]
        );
        zene_lehetoseg_id = uj.insertId;
      }
    }

    const [mar] = await pool.query(
      "SELECT szavazas_id FROM zene_mufaj_szavazas WHERE zene_lehetoseg_id = ? AND tagok_id = ?",
      [zene_lehetoseg_id, tagok_id]
    );

    if (mar.length > 0) {
      await pool.query(
        "UPDATE zene_mufaj_szavazas SET zene_szavazat = ? WHERE szavazas_id = ?",
        [zene_szavazat, mar[0].szavazas_id]
      );
      return res.json({ szavazas_id: mar[0].szavazas_id, zene_lehetoseg_id, tagok_id, zene_szavazat });
    }

    const [eredmeny] = await pool.query(
      "INSERT INTO zene_mufaj_szavazas (tagok_id, zene_lehetoseg_id, zene_szavazat) VALUES (?, ?, ?)",
      [tagok_id, zene_lehetoseg_id, zene_szavazat]
    );

    res.status(201).json({ szavazas_id: eredmeny.insertId, zene_lehetoseg_id, tagok_id, zene_szavazat });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a szavazas soran." });
  }
});

module.exports = router;
