const express = require("express");
const router = express.Router();
const pool = require("../db");
const naploz = require("../naplozas");
const { lista } = require("../bevasarlolista");
const { FELNOTT, ajanlasMentes } = require("../etelbecslo");
const { urlbol, sorbol, csakTag, csakNyitott } = require("../middleware/jogosultsag");
const { ellenoriz, azonosito, igenNem } = require("../middleware/ellenorzes");
const { bulinkent } = require("../middleware/sorban");
const { body } = require("express-validator");

const tetelBulija = sorbol(
  "etel_ital_lehetoseg",
  "etel_ital_lehetoseg_id",
  (req) => req.body?.etel_ital_lehetoseg_id
);
const vallalasBulija = async (req) => {
  const [sorok] = await pool.query(
    `SELECT l.buli_id
     FROM bevasarlas v
     JOIN etel_ital_lehetoseg l ON v.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
     WHERE v.bevasarlas_id = ?`,
    [req.params.id]
  );
  return sorok[0]?.buli_id;
};

// a buli bevasarlolistaja
router.get("/buli/:buliId", csakTag(urlbol("buliId")), async (req, res) => {
  try {
    res.json(await lista(req.params.buliId));
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a bevasarlolista lekerdezesekor." });
  }
});

// valaki vallalja, hogy hoz egy mennyiseget
const ujVallalas = ellenoriz(
  azonosito("etel_ital_lehetoseg_id"),
  body("bevasarlas_mennyiseg").isFloat({ gt: 0, max: 99999 }).withMessage("A mennyiseg pozitiv szam legyen.")
);

router.post("/", csakTag(tetelBulija), csakNyitott, ujVallalas, bulinkent, async (req, res) => {
  try {
    const { etel_ital_lehetoseg_id } = req.body;
    const { tagok_id } = req.tag;
    const mennyiseg = Number(req.body.bevasarlas_mennyiseg);

    const [sorok] = await pool.query(
      `SELECT l.buli_id, f.felhasznalo_id, f.felhasznalo_nev, ${FELNOTT} AS felnott
       FROM etel_ital_lehetoseg l
       JOIN tagok t ON t.buli_id = l.buli_id AND t.tagok_id = ?
       JOIN felhasznalo f ON t.felhasznalo_id = f.felhasznalo_id
       JOIN buli b ON b.buli_id = l.buli_id
       WHERE l.etel_ital_lehetoseg_id = ?`,
      [tagok_id, etel_ital_lehetoseg_id]
    );
    const info = sorok[0];

    const tetel = (await lista(info.buli_id)).find((t) => t.etel_ital_lehetoseg_id === Number(etel_ital_lehetoseg_id));
    if (tetel && tetel.vallalasok.some((v) => v.tagok_id === Number(tagok_id))) {
      return res.status(409).json({ error: "Ebbol mar vallaltal, elobb vond vissza!" });
    }
    if (tetel?.alkohol && !info.felnott) {
      return res.status(403).json({ error: "Alkoholt csak 18 ev felett lehet vallalni." });
    }
    // ne vegyenek tul sokat
    if (!tetel || mennyiseg > tetel.hianyzik_max) {
      return res.status(400).json({ error: "Ennyi mar nem kell belole!" });
    }

    // a vasarlas elotti ajanlast megorizzuk, hogy a kerdoivnel ehhez merjunk
    await ajanlasMentes(info.buli_id);

    const [eredmeny] = await pool.query(
      "INSERT INTO bevasarlas (etel_ital_lehetoseg_id, tagok_id, bevasarlas_mennyiseg) VALUES (?, ?, ?)",
      [etel_ital_lehetoseg_id, tagok_id, mennyiseg]
    );

    await naploz(
      info.felhasznalo_id,
      info.buli_id,
      "bevasarlas",
      `${info.felhasznalo_nev} vállalta: ${tetel.etel_ital_nev} (${mennyiseg} ${tetel.egyseg})`
    );

    res.status(201).json({ bevasarlas_id: eredmeny.insertId });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a vallalaskor." });
  }
});

// megvettem / megsem (csak a sajat vallalas)
router.put("/:id/megvette", csakTag(vallalasBulija), csakNyitott, ellenoriz(igenNem("bevasarlas_megvette")), async (req, res) => {
  try {
    const { id } = req.params;
    const { bevasarlas_megvette } = req.body;
    const { tagok_id } = req.tag;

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
router.delete("/:id", csakTag(vallalasBulija), csakNyitott, async (req, res) => {
  try {
    const [eredmeny] = await pool.query("DELETE FROM bevasarlas WHERE bevasarlas_id = ? AND tagok_id = ?", [
      req.params.id,
      req.tag.tagok_id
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
