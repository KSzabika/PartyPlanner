const express = require("express");
const router = express.Router();
const pool = require("../db");
const naploz = require("../naplozas");
const { MARADEK, ajanlas } = require("../etelbecslo");

// mennyi etel es ital kell a bulira
router.get("/buli/:buliId", async (req, res) => {
  try {
    res.json(await ajanlas(req.params.buliId));
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba az ajanlas kiszamolasakor." });
  }
});

// "Maradt?" valasz a buli utan (csak a szervezo); valasz nelkul torli a korabbit
router.post("/maradek", async (req, res) => {
  try {
    const { etel_ital_lehetoseg_id, tagok_id, maradek_valasz } = req.body;

    if (!etel_ital_lehetoseg_id || !tagok_id || (maradek_valasz && !Object.keys(MARADEK).includes(maradek_valasz))) {
      return res.status(400).json({
        error: "Az etel_ital_lehetoseg_id, tagok_id es maradek_valasz (semmi/keves/fele/sok) mezok kotelezok!"
      });
    }

    const [sorok] = await pool.query(
      `SELECT l.buli_id, e.etel_ital_nev, t.tagok_szervezo, t.felhasznalo_id, (b.buli_datum < CURDATE()) AS lezajlott
       FROM etel_ital_lehetoseg l
       JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
       JOIN buli b ON l.buli_id = b.buli_id
       LEFT JOIN tagok t ON t.tagok_id = ? AND t.buli_id = l.buli_id
       WHERE l.etel_ital_lehetoseg_id = ?`,
      [tagok_id, etel_ital_lehetoseg_id]
    );

    if (sorok.length === 0) {
      return res.status(404).json({ error: "Az etel vagy ital nem talalhato!" });
    }
    const sor = sorok[0];
    if (!sor.tagok_szervezo) {
      return res.status(403).json({ error: "Csak a szervezo jelezheti a maradekot." });
    }
    if (!sor.lezajlott) {
      return res.status(400).json({ error: "A maradekot csak a buli utan lehet jelezni." });
    }

    if (!maradek_valasz) {
      await pool.query("DELETE FROM etel_maradek WHERE etel_ital_lehetoseg_id = ?", [etel_ital_lehetoseg_id]);
      return res.json({ etel_ital_lehetoseg_id, maradek_valasz: null });
    }

    // a kutatashoz az ajanlast es a hagyomanyos szamolast is elmentjuk
    const { tetelek } = await ajanlas(sor.buli_id);
    const tetel = tetelek.find((t) => t.etel_ital_lehetoseg_id === Number(etel_ital_lehetoseg_id));

    await pool.query(
      `INSERT INTO etel_maradek (etel_ital_lehetoseg_id, maradek_valasz, ajanlott_min, ajanlott_max, hagyomanyos)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE maradek_valasz = VALUES(maradek_valasz)`,
      [etel_ital_lehetoseg_id, maradek_valasz, tetel.ajanlott_min, tetel.ajanlott_max, tetel.hagyomanyos]
    );

    await naploz(sor.felhasznalo_id, sor.buli_id, "maradek", `Maradek jelzese: ${sor.etel_ital_nev} - ${maradek_valasz}`);

    res.status(201).json({ etel_ital_lehetoseg_id, maradek_valasz });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a maradek mentesekor." });
  }
});

module.exports = router;
