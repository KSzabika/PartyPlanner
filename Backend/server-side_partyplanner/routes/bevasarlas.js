const express = require("express");
const router = express.Router();
const pool = require("../db");
const naploz = require("../naplozas");
const { lista } = require("../bevasarlolista");

// a buli bevasarlolistaja
router.get("/buli/:buliId", async (req, res) => {
  try {
    res.json(await lista(req.params.buliId));
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a bevasarlolista lekerdezesekor." });
  }
});

// valaki vallalja, hogy hoz egy mennyiseget
router.post("/", async (req, res) => {
  try {
    const { etel_ital_lehetoseg_id, tagok_id } = req.body;
    const mennyiseg = Number(req.body.bevasarlas_mennyiseg);

    if (!etel_ital_lehetoseg_id || !tagok_id || !(mennyiseg > 0)) {
      return res.status(400).json({
        error: "Az etel_ital_lehetoseg_id, tagok_id es bevasarlas_mennyiseg mezok kotelezok!"
      });
    }

    const [sorok] = await pool.query(
      `SELECT l.buli_id, f.felhasznalo_id, f.felhasznalo_nev
       FROM etel_ital_lehetoseg l
       JOIN tagok t ON t.buli_id = l.buli_id AND t.tagok_id = ?
       JOIN felhasznalo f ON t.felhasznalo_id = f.felhasznalo_id
       WHERE l.etel_ital_lehetoseg_id = ?`,
      [tagok_id, etel_ital_lehetoseg_id]
    );
    if (sorok.length === 0) {
      return res.status(403).json({ error: "Csak a buli tagjai vallalhatnak." });
    }
    const info = sorok[0];

    const tetel = (await lista(info.buli_id)).find((t) => t.etel_ital_lehetoseg_id === Number(etel_ital_lehetoseg_id));
    if (tetel && tetel.vallalasok.some((v) => v.tagok_id === Number(tagok_id))) {
      return res.status(409).json({ error: "Ebbol mar vallaltal, elobb vond vissza!" });
    }
    // ne vegyenek tul sokat
    if (!tetel || mennyiseg > tetel.hianyzik_max) {
      return res.status(400).json({ error: "Ennyi mar nem kell belole!" });
    }

    const [eredmeny] = await pool.query(
      "INSERT INTO bevasarlas (etel_ital_lehetoseg_id, tagok_id, bevasarlas_mennyiseg) VALUES (?, ?, ?)",
      [etel_ital_lehetoseg_id, tagok_id, mennyiseg]
    );

    await naploz(
      info.felhasznalo_id,
      info.buli_id,
      "bevasarlas",
      `${info.felhasznalo_nev} vallalta: ${tetel.etel_ital_nev} (${mennyiseg} ${tetel.egyseg})`
    );

    res.status(201).json({ bevasarlas_id: eredmeny.insertId });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a vallalaskor." });
  }
});

// megvettem / megsem (csak a sajat vallalas)
router.put("/:id/megvette", async (req, res) => {
  try {
    const { id } = req.params;
    const { tagok_id, bevasarlas_megvette } = req.body;

    if (!tagok_id || bevasarlas_megvette === undefined) {
      return res.status(400).json({ error: "A tagok_id es bevasarlas_megvette mezok kotelezok!" });
    }

    const [eredmeny] = await pool.query(
      "UPDATE bevasarlas SET bevasarlas_megvette = ? WHERE bevasarlas_id = ? AND tagok_id = ?",
      [bevasarlas_megvette ? 1 : 0, id, tagok_id]
    );

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A vallalas nem talalhato!" });
    }

    res.json({ bevasarlas_id: Number(id), bevasarlas_megvette: bevasarlas_megvette ? 1 : 0 });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a modositaskor." });
  }
});

// vallalas visszavonasa (csak a sajat)
router.delete("/:id", async (req, res) => {
  try {
    const [eredmeny] = await pool.query("DELETE FROM bevasarlas WHERE bevasarlas_id = ? AND tagok_id = ?", [
      req.params.id,
      req.query.tagok_id || 0
    ]);

    if (eredmeny.affectedRows === 0) {
      return res.status(404).json({ error: "A vallalas nem talalhato!" });
    }

    res.json({ uzenet: "A vallalas visszavonva." });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a visszavonaskor." });
  }
});

module.exports = router;
