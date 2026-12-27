const express = require("express");
const router = express.Router();
const pool = require("../db");
const naploz = require("../naplozas");
const { ALKOHOL_FAJTAK, alkoholJeloles } = require("../etelbecslo");
const { urlbol, torzsbol, sorbol, csakTag, csakNyitott, csakSzervezo } = require("../middleware/jogosultsag");
const { ellenoriz, szoveg, azonosito, igenNem, valasztek } = require("../middleware/ellenorzes");
const { bulinkent } = require("../middleware/sorban");

// a szavazatnal a torzsben jon a lehetoseg, a kivalasztasnal az URL-ben
const lehetosegBulija = sorbol("etel_ital_lehetoseg", "etel_ital_lehetoseg_id");
const szavazatBulija = sorbol(
  "etel_ital_lehetoseg",
  "etel_ital_lehetoseg_id",
  (req) => req.body?.etel_ital_lehetoseg_id
);

// null: nem alkohol (vagy a nevebol kiderul), kulonben az alkohol fajtaja
const rosszFajta = (fajta) => fajta !== null && !Object.hasOwn(ALKOHOL_FAJTAK, fajta);

//egy buli etel/ital lehetosegei, a szavazatok osszesitesevel
router.get("/buli/:buliId", csakTag(urlbol("buliId")), async (req, res) => {
  try {
    const { buliId } = req.params;
    // sajat szavazat jelolese
    const tagokId = req.tag.tagok_id;
    const [sorok] = await pool.query(
      `SELECT l.etel_ital_lehetoseg_id, l.etel_ital_kivalasztva, l.etel_ital_alkohol, e.etel_ital_id, e.etel_ital_tipus, e.etel_ital_nev,
              COUNT(CASE WHEN s.etel_ital_szavazat = 1 THEN 1 END) AS igen_szavazatok,
              COUNT(CASE WHEN s.etel_ital_szavazat = 1 AND s.tagok_id = ? THEN 1 END) AS sajat_szavazat
       FROM etel_ital_lehetoseg l
       JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
       LEFT JOIN etel_ital_szavazat s ON s.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
       WHERE l.buli_id = ?
       GROUP BY l.etel_ital_lehetoseg_id, l.etel_ital_kivalasztva, l.etel_ital_alkohol, e.etel_ital_id, e.etel_ital_tipus, e.etel_ital_nev`,
      [tagokId, buliId]
    );
    res.json(await alkoholJeloles(sorok));
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba az etel-ital lehetosegek lekerdezesekor." });
  }
});

// uj etel/ital lehetoseg hozzaadasa egy bulihoz
const ujLehetoseg = ellenoriz(szoveg("etel_ital_nev", 100), valasztek("etel_ital_tipus", ["etel", "ital"]));

// "Sonkas  Pizza" es "sonkas pizza" ugyanaz, de a "Pizza" es a "Sonkas pizza" ket kulon etel
const azonosNev = (egyik, masik) => {
  const egyszeru = (nev) => String(nev).trim().replace(/\s+/g, " ").toLowerCase();
  return egyszeru(egyik) === egyszeru(masik);
};

router.post("/lehetoseg", csakTag(torzsbol), csakNyitott, ujLehetoseg, bulinkent, async (req, res) => {
  try {
    const { buli_id, etel_ital_tipus, etel_ital_nev } = req.body;

    const alkohol = (etel_ital_tipus === "ital" && req.body.etel_ital_alkohol) || null;
    if (rosszFajta(alkohol)) {
      return res.status(400).json({ error: "Ervenytelen alkohol fajta." });
    }

    const [felvettek] = await pool.query(
      `SELECT e.etel_ital_nev
       FROM etel_ital_lehetoseg l
       JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
       WHERE l.buli_id = ? AND e.etel_ital_tipus = ?`,
      [buli_id, etel_ital_tipus]
    );
    if (felvettek.some((e) => azonosNev(e.etel_ital_nev, etel_ital_nev))) {
      return res.status(409).json({ error: "Ez mar rajta van a listan!" });
    }

    // az adatbazis az ekezetet es a kis-nagybetut nem kulonbozteti meg, ezert a pontos egyezest itt nezzuk
    const [etelSorok] = await pool.query(
      "SELECT etel_ital_id, etel_ital_nev FROM etel_ital WHERE etel_ital_nev = ? AND etel_ital_tipus = ?",
      [etel_ital_nev, etel_ital_tipus]
    );
    const megvan = etelSorok.find((e) => e.etel_ital_nev === etel_ital_nev);

    let etelItalId;
    if (megvan) {
      etelItalId = megvan.etel_ital_id;
    } else {
      const [uj] = await pool.query(
        "INSERT INTO etel_ital (etel_ital_tipus, etel_ital_nev) VALUES (?, ?)",
        [etel_ital_tipus, etel_ital_nev]
      );
      etelItalId = uj.insertId;
    }

    const [eredmeny] = await pool.query(
      "INSERT INTO etel_ital_lehetoseg (buli_id, etel_ital_id, etel_ital_alkohol) VALUES (?, ?, ?)",
      [buli_id, etelItalId, alkohol]
    );

    res.status(201).json({
      etel_ital_lehetoseg_id: eredmeny.insertId,
      buli_id,
      etel_ital_id: etelItalId,
      etel_ital_nev,
      etel_ital_tipus
    });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a lehetoseg letrehozasakor." });
  }
});

// a szervezo kivalasztja (vagy visszavonja), hogy ez lesz a bulin
router.put("/lehetoseg/:id/kivalasztas", csakTag(lehetosegBulija), csakNyitott, csakSzervezo, ellenoriz(igenNem("etel_ital_kivalasztva")), async (req, res) => {
  try {
    const { id } = req.params;
    const { etel_ital_kivalasztva } = req.body;

    const [sorok] = await pool.query(
      `SELECT e.etel_ital_nev
       FROM etel_ital_lehetoseg l
       JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
       WHERE l.etel_ital_lehetoseg_id = ?`,
      [id]
    );
    const sor = sorok[0];

    await pool.query("UPDATE etel_ital_lehetoseg SET etel_ital_kivalasztva = ? WHERE etel_ital_lehetoseg_id = ?", [
      etel_ital_kivalasztva ? 1 : 0,
      id
    ]);

    await naploz(
      req.felhasznaloId,
      req.tag.buli_id,
      "etel_valasztas",
      `${etel_ital_kivalasztva ? "Kiválasztva" : "Visszavonva"}: ${sor.etel_ital_nev}`
    );

    res.json({ etel_ital_lehetoseg_id: Number(id), etel_ital_kivalasztva: etel_ital_kivalasztva ? 1 : 0 });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a kivalasztaskor." });
  }
});

// a szervezo utolag jeloli, hogy egy ital alkoholos-e
router.put("/lehetoseg/:id/alkohol", csakTag(lehetosegBulija), csakNyitott, csakSzervezo, async (req, res) => {
  const alkohol = req.body?.etel_ital_alkohol || null;
  if (rosszFajta(alkohol)) {
    return res.status(400).json({ error: "Ervenytelen alkohol fajta." });
  }
  await pool.query("UPDATE etel_ital_lehetoseg SET etel_ital_alkohol = ? WHERE etel_ital_lehetoseg_id = ?", [
    alkohol,
    req.params.id
  ]);
  res.json({ etel_ital_lehetoseg_id: Number(req.params.id), etel_ital_alkohol: alkohol });
});

// opcio torlese (csak a szervezo): a szavazatok es a vallalasok is torlodnek vele
router.delete("/lehetoseg/:id", csakTag(lehetosegBulija), csakNyitott, csakSzervezo, bulinkent, async (req, res) => {
  const { id } = req.params;
  const [[etel]] = await pool.query(
    `SELECT e.etel_ital_nev FROM etel_ital_lehetoseg l JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
     WHERE l.etel_ital_lehetoseg_id = ?`,
    [id]
  );
  await pool.query("DELETE FROM etel_ital_szavazat WHERE etel_ital_lehetoseg_id = ?", [id]);
  await pool.query("DELETE FROM etel_ital_lehetoseg WHERE etel_ital_lehetoseg_id = ?", [id]);

  await naploz(req.felhasznaloId, req.tag.buli_id, "etel_torles", `Törölte a listáról: ${etel.etel_ital_nev}`);
  res.json({ uzenet: "Az opcio torolve." });
});

//szavazas leadasa 
const szavazat = ellenoriz(azonosito("etel_ital_lehetoseg_id"), igenNem("etel_ital_szavazat"));

router.post("/szavazat", csakTag(szavazatBulija), csakNyitott, szavazat, bulinkent, async (req, res) => {
  try {
    const { etel_ital_lehetoseg_id, etel_ital_szavazat } = req.body;
    const { tagok_id } = req.tag;

    const [mar] = await pool.query(
      "SELECT szavazat_id FROM etel_ital_szavazat WHERE etel_ital_lehetoseg_id = ? AND tagok_id = ?",
      [etel_ital_lehetoseg_id, tagok_id]
    );

    if (mar.length > 0) {
      await pool.query(
        "UPDATE etel_ital_szavazat SET etel_ital_szavazat = ? WHERE szavazat_id = ?",
        [etel_ital_szavazat, mar[0].szavazat_id]
      );
      return res.json({ szavazat_id: mar[0].szavazat_id, etel_ital_lehetoseg_id, tagok_id, etel_ital_szavazat });
    }

    const [eredmeny] = await pool.query(
      "INSERT INTO etel_ital_szavazat (etel_ital_lehetoseg_id, tagok_id, etel_ital_szavazat) VALUES (?, ?, ?)",
      [etel_ital_lehetoseg_id, tagok_id, etel_ital_szavazat]
    );

    const [infoSorok] = await pool.query(
      `SELECT f.felhasznalo_id, f.felhasznalo_nev, t.buli_id, e.etel_ital_nev
       FROM tagok t
       JOIN felhasznalo f ON t.felhasznalo_id = f.felhasznalo_id
       JOIN etel_ital_lehetoseg l ON l.etel_ital_lehetoseg_id = ?
       JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
       WHERE t.tagok_id = ?`,
      [etel_ital_lehetoseg_id, tagok_id]
    );

    if (infoSorok.length > 0) {
      const info = infoSorok[0];
      await naploz(info.felhasznalo_id, info.buli_id, "szavazas", `${info.felhasznalo_nev} szavazott: ${info.etel_ital_nev}`);
    }

    res.status(201).json({ szavazat_id: eredmeny.insertId, etel_ital_lehetoseg_id, tagok_id, etel_ital_szavazat });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a szavazas soran." });
  }
});

module.exports = router;
