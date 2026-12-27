const express = require("express");
const router = express.Router();
const pool = require("../db");
const naploz = require("../naplozas");
const { urlbol, torzsbol, sorbol, csakTag, csakNyitott } = require("../middleware/jogosultsag");
const { ellenoriz, szoveg, valasztek } = require("../middleware/ellenorzes");
const { bulinkent } = require("../middleware/sorban");
const { kereses } = require("../zenekereso");

const TIPUSOK = ["track", "album"];

const dalBulija = sorbol("playlist_dalok", "dal_id", (req) => req.params.dalId ?? req.body?.dal_id);

function vagas(szoveg, hossz) {
  return szoveg == null ? null : String(szoveg).slice(0, hossz);
}

// kereses a Deezer-en (dalok + albumok)
router.get("/kereses", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    if (q.length < 2) {
      return res.json({ dalok: [], albumok: [] });
    }
    res.json(await kereses(q.slice(0, 100)));
  } catch (hiba) {
    console.error(hiba);
    // sajat hibauzenetunk (status) mehet a felhasznalonak, a technikai (pl. "fetch failed") nem
    res.status(hiba.status || 502).json({ error: hiba.status ? hiba.message : "Most nem érjük el a Deezert, próbáld újra később." });
  }
});

// egy buli playlistje, szavazatok szerint rendezve, sajat szavazat jelolessel
router.get("/buli/:buliId", csakTag(urlbol("buliId")), async (req, res) => {
  try {
    const { buliId } = req.params;
    const tagokId = req.tag.tagok_id;
    const [sorok] = await pool.query(
      `SELECT d.dal_id, d.buli_id, d.tagok_id, d.forras_id, d.dal_tipus, d.dal_cim, d.dal_eloado,
              d.borito_url, d.dal_url, d.hozzaadva, f.felhasznalo_nev AS hozzaado_nev,
              (SELECT COUNT(*) FROM playlist_szavazat s WHERE s.dal_id = d.dal_id) AS igen_szavazatok,
              (SELECT COUNT(*) FROM playlist_szavazat s WHERE s.dal_id = d.dal_id AND s.tagok_id = ?) AS sajat_szavazat
       FROM playlist_dalok d
       LEFT JOIN tagok t ON t.tagok_id = d.tagok_id
       LEFT JOIN felhasznalo f ON f.felhasznalo_id = t.felhasznalo_id
       WHERE d.buli_id = ?
       ORDER BY igen_szavazatok DESC, d.dal_id ASC`,
      [tagokId, buliId]
    );
    res.json(sorok);
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a playlist lekerdezesekor." });
  }
});

// dal/album hozzaadasa a buli playlistjehez (a hozzaado automatikusan ra is szavaz)
const ujDal = ellenoriz(szoveg("dal_cim", 255), valasztek("dal_tipus", TIPUSOK));

router.post("/", csakTag(torzsbol), csakNyitott, ujDal, bulinkent, async (req, res) => {
  try {
    const { buli_id, forras_id, dal_tipus, dal_cim, dal_eloado, borito_url, dal_url } = req.body;
    const { tagok_id } = req.tag;

    if (!forras_id) {
      return res.status(400).json({ error: "A forras_id mezo kotelezo!" });
    }

    const [tag] = await pool.query(
      `SELECT t.tagok_id, f.felhasznalo_id, f.felhasznalo_nev
       FROM tagok t LEFT JOIN felhasznalo f ON f.felhasznalo_id = t.felhasznalo_id
       WHERE t.tagok_id = ? AND t.buli_id = ?`,
      [tagok_id, buli_id]
    );

    const [mar] = await pool.query(
      "SELECT dal_id FROM playlist_dalok WHERE buli_id = ? AND dal_tipus = ? AND forras_id = ?",
      [buli_id, dal_tipus, forras_id]
    );
    if (mar.length > 0) {
      return res.status(409).json({ error: "Ez mar rajta van a playlisten!", dal_id: mar[0].dal_id });
    }

    const [uj] = await pool.query(
      `INSERT INTO playlist_dalok
         (buli_id, tagok_id, forras_id, dal_tipus, dal_cim, dal_eloado, borito_url, dal_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        buli_id,
        tagok_id,
        vagas(forras_id, 64),
        dal_tipus,
        vagas(dal_cim, 255),
        vagas(dal_eloado, 255),
        vagas(borito_url, 500),
        vagas(dal_url, 500)
      ]
    );

    await pool.query("INSERT INTO playlist_szavazat (dal_id, tagok_id) VALUES (?, ?)", [uj.insertId, tagok_id]);

    await naploz(
      tag[0].felhasznalo_id,
      buli_id,
      "playlist",
      vagas(`${tag[0].felhasznalo_nev} hozzáadta a playlisthez: ${dal_cim}`, 255)
    );

    res.status(201).json({ dal_id: uj.insertId });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a zene hozzaadasakor." });
  }
});

// szavazat leadasa / visszavonasa (kapcsolo)
router.post("/szavazat", csakTag(dalBulija), csakNyitott, bulinkent, async (req, res) => {
  try {
    const { dal_id } = req.body;
    const { tagok_id } = req.tag;

    const [mar] = await pool.query(
      "SELECT szavazat_id FROM playlist_szavazat WHERE dal_id = ? AND tagok_id = ?",
      [dal_id, tagok_id]
    );

    if (mar.length > 0) {
      await pool.query("DELETE FROM playlist_szavazat WHERE szavazat_id = ?", [mar[0].szavazat_id]);
      return res.json({ dal_id, tagok_id, szavazott: false });
    }

    await pool.query("INSERT INTO playlist_szavazat (dal_id, tagok_id) VALUES (?, ?)", [dal_id, tagok_id]);
    res.status(201).json({ dal_id, tagok_id, szavazott: true });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a szavazas soran." });
  }
});

// torles: a hozzaado vagy a szervezo
router.delete("/:dalId", csakTag(dalBulija), csakNyitott, async (req, res) => {
  try {
    const { dalId } = req.params;

    const [sorok] = await pool.query("SELECT tagok_id FROM playlist_dalok WHERE dal_id = ?", [dalId]);
    if (sorok[0].tagok_id !== req.tag.tagok_id && !req.tag.tagok_szervezo) {
      return res.status(403).json({ error: "Csak a hozzaado vagy a szervezo torolheti." });
    }

    await pool.query("DELETE FROM playlist_dalok WHERE dal_id = ?", [dalId]);
    res.json({ torolve: true });
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba a torleskor." });
  }
});

module.exports = router;
