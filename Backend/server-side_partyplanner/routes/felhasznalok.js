const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");
const vedett = require("../middleware/vedett");
const { ellenoriz, szoveg, multbeli } = require("../middleware/ellenorzes");
const { body } = require("express-validator");

// valaszthato profilkepek: figura-01 ... figura-24 (frontend: public/avatarok)
const AVATAR_MINTA = /^figura-(0[1-9]|1[0-9]|2[0-4])$/;

const ujFelhasznalo = ellenoriz(
  szoveg("felhasznalo_nev", 50, 3),
  body("felhasznalo_email", "Ervenytelen e-mail-cim.").isString().trim().toLowerCase().isEmail().isLength({ max: 150 }),
  body("felhasznalo_jelszo", "A jelszo 8-72 karakter legyen.").isString().isLength({ min: 8, max: 72 }),
  multbeli("felhasznalo_szuletesi_datum")
);

const profilAdatok = ellenoriz(
  szoveg("felhasznalo_nev", 50, 3),
  body("felhasznalo_szin").matches(/^#[0-9a-f]{6}$/i).withMessage("Ervenytelen szin.").toLowerCase(),
  body("felhasznalo_avatar").optional({ values: "falsy" }).matches(AVATAR_MINTA).withMessage("Ervenytelen profilkep."),
  multbeli("felhasznalo_szuletesi_datum").optional({ values: "falsy" })
);

function tokenKeszit(id) {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_LEJARAT || "7d" });
}

// a bejelentkezett felhasznalo adatai
router.get("/en", vedett, async (req, res) => {
  try {
    const [sorok] = await pool.query(
      "SELECT felhasznalo_id, felhasznalo_nev, felhasznalo_email, felhasznalo_szin, felhasznalo_avatar, felhasznalo_szuletesi_datum FROM felhasznalo WHERE felhasznalo_id = ?",
      [req.felhasznaloId]
    );

    if (sorok.length === 0) {
      return res.status(404).json({ error: "A felhasznalo nem talalhato!" });
    }

    res.json(sorok[0]);
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a felhasznalo lekerdezesekor." });
  }
});

// profil modositasa: nev, profilkep es szin; a szuletesi datum csak egyszer adhato meg, ha hianyzik
router.put("/en", vedett, profilAdatok, async (req, res) => {
  const { felhasznalo_nev, felhasznalo_szin } = req.body;
  const felhasznalo_avatar = req.body.felhasznalo_avatar || null;
  const szuletes = req.body.felhasznalo_szuletesi_datum || null;

  await pool.query(
    `UPDATE felhasznalo SET felhasznalo_nev = ?, felhasznalo_szin = ?, felhasznalo_avatar = ?,
       felhasznalo_szuletesi_datum = COALESCE(felhasznalo_szuletesi_datum, ?)
     WHERE felhasznalo_id = ?`,
    [felhasznalo_nev, felhasznalo_szin, felhasznalo_avatar, szuletes, req.felhasznaloId]
  );
  res.json({ felhasznalo_nev, felhasznalo_szin, felhasznalo_avatar });
});

// uj felhasznalo letrehozasa
router.post("/regisztracio", ujFelhasznalo, async (req, res) => {
  try {
    const { felhasznalo_nev, felhasznalo_email, felhasznalo_jelszo, felhasznalo_szuletesi_datum } = req.body;

    const [letezik] = await pool.query(
      "SELECT felhasznalo_id FROM felhasznalo WHERE felhasznalo_email = ?",
      [felhasznalo_email]
    );

    if (letezik.length > 0) {
      return res.status(409).json({ error: "Ez az email cim mar regisztralva van!" });
    }

    // csak a hash kerul az adatbazisba, a jelszo sosem
    const jelszoHash = await bcrypt.hash(felhasznalo_jelszo, 10);

    const [eredmeny] = await pool.query(
      `INSERT INTO felhasznalo (felhasznalo_nev, felhasznalo_email, felhasznalo_jelszo, felhasznalo_szuletesi_datum)
       VALUES (?, ?, ?, ?)`,
      [felhasznalo_nev, felhasznalo_email, jelszoHash, felhasznalo_szuletesi_datum]
    );

    res.status(201).json({
      felhasznalo_id: eredmeny.insertId,
      felhasznalo_nev,
      felhasznalo_email,
      felhasznalo_szuletesi_datum,
      token: tokenKeszit(eredmeny.insertId)
    });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a regisztracio soran." });
  }
});


router.post("/bejelentkezes", async (req, res) => {
  try {
    const felhasznalo_email = String(req.body.felhasznalo_email ?? "").trim();
    const felhasznalo_jelszo = String(req.body.felhasznalo_jelszo ?? "");

    if (!felhasznalo_email || !felhasznalo_jelszo) {
      return res.status(400).json({ error: "A felhasznalo_email es felhasznalo_jelszo mezok kotelezok!" });
    }

    const [sorok] = await pool.query(
      "SELECT felhasznalo_id, felhasznalo_nev, felhasznalo_email, felhasznalo_szin, felhasznalo_avatar, felhasznalo_jelszo FROM felhasznalo WHERE felhasznalo_email = ?",
      [felhasznalo_email]
    );

    // rossz emailre es rossz jelszora ugyanaz az uzenet: ne deruljon ki, melyik cim letezik
    if (sorok.length === 0 || !(await bcrypt.compare(felhasznalo_jelszo, sorok[0].felhasznalo_jelszo ?? ""))) {
      return res.status(401).json({ error: "Hibas email cim vagy jelszo!" });
    }

    const felhasznalo = sorok[0];
    delete felhasznalo.felhasznalo_jelszo;

    res.json({ ...felhasznalo, token: tokenKeszit(felhasznalo.felhasznalo_id) });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a bejelentkezes soran." });
  }
});

module.exports = router;
