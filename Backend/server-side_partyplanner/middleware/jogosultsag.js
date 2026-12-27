const pool = require("../db");

// Honnan tudjuk, melyik bulirol van szo?
const urlbol = (nev) => (req) => req.params[nev];
const torzsbol = (req) => req.body?.buli_id;
// egy teendo, kiadas... sorabol (a tabla es az oszlop neve mindig a kodbol jon, sosem a kerestol)
const sorbol = (tabla, oszlop, honnan = (req) => req.params.id) => async (req) => {
  const [sorok] = await pool.query(`SELECT buli_id FROM ${tabla} WHERE ${oszlop} = ?`, [honnan(req) ?? null]);
  return sorok[0]?.buli_id;
};

// Csak a buli tagjat engedi tovabb. A sajat tagsaga a req.tag-be kerul,
// igy a tagok_id-t nem a keres torzsebol vesszuk (azt at lehetne irni).
function csakTag(buliKereses) {
  return async (req, res, next) => {
    const buliId = await buliKereses(req);
    const [sorok] = await pool.query("SELECT * FROM tagok WHERE buli_id = ? AND felhasznalo_id = ?", [
      buliId ?? null,
      req.felhasznaloId
    ]);

    // idegen bulinal is 404: azt sem aruljuk el, hogy letezik
    if (sorok.length === 0) {
      return res.status(404).json({ error: "Nincs ilyen, vagy nem vagy tagja ennek a bulinak." });
    }

    req.tag = sorok[0];
    next();
  };
}

// A csakTag utan: csak a szervezo mehet tovabb
function csakSzervezo(req, res, next) {
  if (!req.tag.tagok_szervezo) {
    return res.status(403).json({ error: "Ezt csak a buli szervezoje teheti meg." });
  }
  next();
}

// A csakTag utan: a lezajlott buli mar csak megtekintheto (a kerdoiv es a torles kivetel)
async function csakNyitott(req, res, next) {
  const [sorok] = await pool.query("SELECT buli_datum < CURDATE() AS lezajlott FROM buli WHERE buli_id = ?", [
    req.tag.buli_id
  ]);
  if (sorok[0].lezajlott) {
    return res.status(409).json({ error: "Ez a buli mar lezajlott, nem modosithato." });
  }
  next();
}

// Ez a tag tenyleg ehhez a bulihoz tartozik? (pl. teendo felelose)
async function buliTagja(tagokId, buliId) {
  const [sorok] = await pool.query("SELECT tagok_id FROM tagok WHERE tagok_id = ? AND buli_id = ?", [tagokId, buliId]);
  return sorok.length > 0;
}

module.exports = { urlbol, torzsbol, sorbol, csakTag, csakSzervezo, csakNyitott, buliTagja };
