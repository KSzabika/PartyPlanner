const express = require("express");
const crypto = require("crypto");
const router = express.Router();
const pool = require("../db");
const naploz = require("../naplozas");
const { MARADEK, ajanlas, tanuloErtek, modosito } = require("../etelbecslo");
const { urlbol, csakTag, csakSzervezo } = require("../middleware/jogosultsag");

// Buli utani kerdoiv: a szervezo tolti ki, ebbol tanul a ZERO WASTE becslo.

const veletlenKod = () => crypto.randomBytes(8).toString("hex");
const szamVagyNull = (ertek) => (ertek === null || ertek === undefined ? null : Number(ertek));

async function lezajlott(req, res, next) {
  const [sorok] = await pool.query("SELECT buli_datum < CURDATE() AS lezajlott FROM buli WHERE buli_id = ?", [
    req.params.buliId
  ]);
  if (!sorok[0].lezajlott) {
    return res.status(400).json({ error: "A kerdoivet csak a buli utan lehet kitolteni." });
  }
  next();
}

// A kerdoiv etelei: amit a szervezo valasztott, es amit elore megorzott ajanlassal tudunk osszevetni
async function kerdoivTetelei(buliId) {
  const { letszam, tanult_bulik, tarsasag_kod, tetelek } = await ajanlas(buliId);

  const [mentett] = await pool.query(
    `SELECT l.etel_ital_lehetoseg_id AS id, a.becsult_letszam, a.becsult_mennyiseg, a.ajanlott_min, a.ajanlott_max,
            a.hagyomanyos, m.vett_mennyiseg, m.maradt_mennyiseg,
            (SELECT SUM(v.bevasarlas_mennyiseg) FROM bevasarlas v
             WHERE v.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id) AS vallalt
     FROM etel_ital_lehetoseg l
     LEFT JOIN ajanlas_mentes a ON a.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
     LEFT JOIN etel_maradek m ON m.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
     WHERE l.buli_id = ?`,
    [buliId]
  );

  const lista = tetelek
    // alkohol csak akkor, ha a buli elott volt ra ajanlas (volt 18 ev feletti vendeg)
    .filter((t) => t.szamit && (!t.alkohol || mentett.find((s) => s.id === t.etel_ital_lehetoseg_id).becsult_mennyiseg !== null))
    .map((t) => {
      const m = mentett.find((s) => s.id === t.etel_ital_lehetoseg_id);
      const elore = m.becsult_mennyiseg !== null;
      const forras = elore ? m : { ...t, becsult_mennyiseg: t.mennyiseg, becsult_letszam: letszam.becsult };
      return {
        etel_ital_lehetoseg_id: t.etel_ital_lehetoseg_id,
        etel_ital_nev: t.etel_ital_nev,
        tipus: t.tipus,
        alkohol: t.alkohol,
        egyseg: t.egyseg,
        ajanlas_elore: elore,
        becsult_letszam: Number(forras.becsult_letszam),
        becsult_mennyiseg: Number(forras.becsult_mennyiseg),
        ajanlott_min: Number(forras.ajanlott_min),
        ajanlott_max: Number(forras.ajanlott_max),
        hagyomanyos: Number(forras.hagyomanyos),
        // amig nincs valasz, a bevasarlolistarol toltjuk elo
        vett_mennyiseg: szamVagyNull(m.vett_mennyiseg) ?? szamVagyNull(m.vallalt),
        maradek_valasz: t.maradek_valasz,
        maradt_mennyiseg: szamVagyNull(m.maradt_mennyiseg)
      };
    });

  return { letszam, tanult_bulik, tarsasag_kod, tetelek: lista };
}

// a kerdoiv adatai, es ha mar kitoltottek, a valaszok meg az eredmeny
router.get("/buli/:buliId", csakTag(urlbol("buliId")), csakSzervezo, lezajlott, async (req, res) => {
  const { buliId } = req.params;
  const [kerdoivek] = await pool.query("SELECT * FROM buli_kerdoiv WHERE buli_id = ?", [buliId]);
  const kerdoiv = kerdoivek[0];
  const [tagok] = await pool.query(
    `SELECT t.tagok_id, t.tagok_statusz, t.tagok_ott_volt, f.felhasznalo_nev
     FROM tagok t
     JOIN felhasznalo f ON t.felhasznalo_id = f.felhasznalo_id
     WHERE t.buli_id = ?
     ORDER BY f.felhasznalo_nev`,
    [buliId]
  );
  const { letszam, tetelek } = await kerdoivTetelei(buliId);

  res.json({
    kitoltve: !!kerdoiv,
    tovabbi_vendegek: kerdoiv?.tovabbi_vendegek ?? 0,
    kutatasi_hozzajarulas: !!kerdoiv?.kutatasi_hozzajarulas,
    letszam_becsult: letszam.becsult,
    letszam_tenyleges: kerdoiv?.letszam_tenyleges ?? null,
    // elso kitolteskor azok vannak bejelolve, akik biztosra igertek
    tagok: tagok.map((t) => ({
      tagok_id: t.tagok_id,
      felhasznalo_nev: t.felhasznalo_nev,
      tagok_statusz: t.tagok_statusz,
      ott_volt: kerdoiv ? !!t.tagok_ott_volt : t.tagok_statusz === 1
    })),
    tetelek: tetelek.map((t) => ({
      ...t,
      // ennyi szazalekkal valtozik emiatt a kovetkezo ajanlas (ugyanennyi vendegnel)
      valtozas:
        kerdoiv && t.maradek_valasz
          ? Math.round((modosito(tanuloErtek({ ...t, letszam_tenyleges: kerdoiv.letszam_tenyleges })) - 1) * 100)
          : null
    }))
  });
});

// Ellenorzes: null, ha minden rendben, kulonben hibauzenet
function ellenoriz(torzs, tetelek) {
  const { ott_voltak, tovabbi_vendegek, valaszok } = torzs;
  if (!Array.isArray(ott_voltak) || !Array.isArray(valaszok)) return "Az ott_voltak es a valaszok mezo kotelezo!";
  if (!Number.isInteger(tovabbi_vendegek) || tovabbi_vendegek < 0 || tovabbi_vendegek > 1000) {
    return "A tovabbi vendegek szama 0 es 1000 kozotti egesz szam legyen.";
  }
  for (const t of tetelek) {
    const v = valaszok.find((e) => e.etel_ital_lehetoseg_id === t.etel_ital_lehetoseg_id);
    if (!v) return `Hianyzik a valasz: ${t.etel_ital_nev}`;
    if (!Number.isFinite(v.vett_mennyiseg) || v.vett_mennyiseg < 0 || v.vett_mennyiseg > 99999) {
      return `Hibas vett mennyiseg: ${t.etel_ital_nev}`;
    }
    if (v.vett_mennyiseg === 0) continue; // ebbol vegul nem vettek
    if (!Object.hasOwn(MARADEK, v.maradek_valasz)) return `Valaszd ki, mennyi maradt: ${t.etel_ital_nev}`;
    const m = v.maradt_mennyiseg;
    if (m !== null && m !== undefined && (!Number.isFinite(m) || m < 0 || m > v.vett_mennyiseg)) {
      return `A maradek nem lehet tobb, mint amennyit vettetek: ${t.etel_ital_nev}`;
    }
  }
  return null;
}

// kerdoiv mentese (ujra kitoltve felulirja a korabbit)
router.post("/buli/:buliId", csakTag(urlbol("buliId")), csakSzervezo, lezajlott, async (req, res) => {
  const { buliId } = req.params;
  const { letszam, tanult_bulik, tarsasag_kod, tetelek } = await kerdoivTetelei(buliId);

  const hiba = ellenoriz(req.body ?? {}, tetelek);
  if (hiba) return res.status(400).json({ error: hiba });
  const { ott_voltak, tovabbi_vendegek, valaszok } = req.body;
  const hozzajarulas = req.body.kutatasi_hozzajarulas === true;

  const [tagok] = await pool.query("SELECT tagok_id, tagok_statusz FROM tagok WHERE buli_id = ?", [buliId]);
  const jottek = tagok.filter((t) => ott_voltak.includes(t.tagok_id));
  const talan_osszes = tagok.filter((t) => t.tagok_statusz === 2).length;
  const talan_jott = jottek.filter((t) => t.tagok_statusz === 2).length;
  const letszam_tenyleges = jottek.length + tovabbi_vendegek;
  if (letszam_tenyleges === 0) {
    return res.status(400).json({ error: "Jelold be, kik voltak ott." });
  }

  const [regi] = await pool.query("SELECT meres_kod, tarsasag_kod FROM buli_kerdoiv WHERE buli_id = ?", [buliId]);
  const meres = regi[0]?.meres_kod ?? veletlenKod();
  const tarsasag = regi[0]?.tarsasag_kod ?? tarsasag_kod ?? veletlenKod();

  // tranzakcio: vagy minden valasz elmentodik, vagy semmi
  const kapcsolat = await pool.getConnection();
  try {
    await kapcsolat.beginTransaction();

    await kapcsolat.query(
      `INSERT INTO buli_kerdoiv
         (buli_id, meres_kod, tarsasag_kod, letszam_tenyleges, tovabbi_vendegek, talan_osszes, talan_jott, kutatasi_hozzajarulas)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE letszam_tenyleges = VALUES(letszam_tenyleges), tovabbi_vendegek = VALUES(tovabbi_vendegek),
         talan_osszes = VALUES(talan_osszes), talan_jott = VALUES(talan_jott),
         kutatasi_hozzajarulas = VALUES(kutatasi_hozzajarulas)`,
      [buliId, meres, tarsasag, letszam_tenyleges, tovabbi_vendegek, talan_osszes, talan_jott, hozzajarulas ? 1 : 0]
    );

    for (const t of tagok) {
      await kapcsolat.query("UPDATE tagok SET tagok_ott_volt = ? WHERE tagok_id = ?", [
        jottek.includes(t) ? 1 : 0,
        t.tagok_id
      ]);
    }

    // hozzajarulas nelkul a kutatasi tablaba semmi sem kerul (es a korabbi is torlodik)
    await kapcsolat.query("DELETE FROM kutatas_adat WHERE meres_kod = ?", [meres]);

    for (const t of tetelek) {
      const v = valaszok.find((e) => e.etel_ital_lehetoseg_id === t.etel_ital_lehetoseg_id);
      await kapcsolat.query("DELETE FROM etel_maradek WHERE etel_ital_lehetoseg_id = ?", [t.etel_ital_lehetoseg_id]);
      if (v.vett_mennyiseg === 0) continue;

      const maradt = v.maradt_mennyiseg ?? null;
      const elore = t.ajanlas_elore ? 1 : 0;
      await kapcsolat.query(
        `INSERT INTO etel_maradek
           (etel_ital_lehetoseg_id, maradek_valasz, vett_mennyiseg, maradt_mennyiseg, becsult_letszam, becsult_mennyiseg,
            ajanlott_min, ajanlott_max, hagyomanyos, ajanlas_elore)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          t.etel_ital_lehetoseg_id, v.maradek_valasz, v.vett_mennyiseg, maradt, t.becsult_letszam, t.becsult_mennyiseg,
          t.ajanlott_min, t.ajanlott_max, t.hagyomanyos, elore
        ]
      );

      if (hozzajarulas) {
        await kapcsolat.query(
          `INSERT INTO kutatas_adat
             (meres_kod, tarsasag_kod, tanult_bulik, valasz_igen, valasz_talan, talan_jott, letszam_becsult, letszam_tenyleges,
              etel_nev, etel_tipus, egyseg, ajanlott, ajanlott_min, ajanlott_max, hagyomanyos, ajanlas_elore,
              vett, maradek_valasz, maradt_mert)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            meres, tarsasag, tanult_bulik, letszam.igen, talan_osszes, talan_jott, t.becsult_letszam, letszam_tenyleges,
            t.etel_ital_nev, t.tipus, t.egyseg, t.becsult_mennyiseg, t.ajanlott_min, t.ajanlott_max, t.hagyomanyos, elore,
            v.vett_mennyiseg, v.maradek_valasz, maradt
          ]
        );
      }
    }

    await kapcsolat.commit();
  } catch (hiba) {
    await kapcsolat.rollback();
    throw hiba; // a hibakezelo valaszol (index.js)
  } finally {
    kapcsolat.release();
  }

  await naploz(req.felhasznaloId, buliId, "kerdoiv", "Kitöltötte a buli utáni kérdőívet");
  res.status(201).json({ mentve: true });
});

module.exports = router;
