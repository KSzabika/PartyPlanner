const pool = require("./db");

// ZERO WASTE becslo: mennyi etel es ital kell egy bulira.
// 1. letszam: az "igen" teljesen, a "talan" aranyosan szamit
// 2. mennyiseg: letszam x fejenkenti atlag x szavazatok aranya x etvagy-szorzo
// 3. tartomany: a becsles es a biztonsagi tartalekkal novelt becsles

// Elore rogzitett ertekek (a fo meres alatt ne valtozzanak!)
const TALAN_ARANY = 0.5;
const TARTALEK = 1.2;
// ennyi kozos tag kell, hogy ket buli ugyanannak a tarsasagnak szamitson
const HASONLOSAG = 0.5;

// "Maradt?" valaszok es az r ertekuk
const MARADEK = { semmi: 1.15, keves: 0.9, fele: 0.5, sok: 0.3 };

// Ha az etel_adag tablaban nincs a nevhez illo kulcsszo
const ALAP_ADAG = {
  etel: { egyseg: "kg", fejadag: 0.4 },
  ital: { egyseg: "l", fejadag: 1 }
};

// alkoholra nem adunk ajanlast
const ALKOHOL = /(sor|bor|pezsgo|froccs|palinka|vodka|whisky|whiskey|rum|gin|likor|koktel)$/;

// kisbetus, ekezet nelkuli szoveg
function normal(szoveg) {
  return String(szoveg || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").trim();
}

function tipusa(etel) {
  return normal(etel.etel_ital_tipus) === "ital" ? "ital" : "etel";
}

// Egy etel / ital fejadagja: az etel_adag tabla kulcsszavat keresi a nevben.
// Tobb talalatnal a nev vegehez kozelebbi szamit (krumplileves -> leves, nem krumpli)
function adag(etel, adagok) {
  const nev = normal(etel.etel_ital_nev);
  const tipus = tipusa(etel);
  let legjobb = null;
  for (const a of adagok) {
    const szo = normal(a.adag_kulcsszo);
    const hely = szo ? nev.lastIndexOf(szo) : -1;
    if (hely === -1 || (normal(a.adag_tipus) === "ital" ? "ital" : "etel") !== tipus) continue;
    const vege = hely + szo.length;
    if (!legjobb || vege > legjobb.vege || (vege === legjobb.vege && szo.length > legjobb.kulcs.length)) {
      legjobb = { kulcs: szo, egyseg: a.adag_egyseg, fejadag: Number(a.adag_fejenkent), vege };
    }
  }
  return legjobb || { kulcs: `${tipus}:${nev}`, ...ALAP_ADAG[tipus] };
}

function alkoholos(etel) {
  const nev = normal(etel.etel_ital_nev);
  if (tipusa(etel) !== "ital" || nev.includes("mentes")) return false;
  return nev.split(/[^a-z0-9]+/).some((szo) => ALKOHOL.test(szo));
}

// Kerekites: darabnal egeszre, kg-nal es liternel tizedre.
// A legkozelebbi ertekre kerekit, kulonben sok etelnel az osszes egyutt tul sok lenne;
// a tartomany felso hatara felfele kerekit. Amibol kell, abbol legalabb egy egyseg lesz.
function kerekit(mennyiseg, egyseg, felfele = false) {
  if (mennyiseg <= 0) return 0;
  const oszto = egyseg === "db" ? 1 : 10;
  const ertek = felfele ? Math.ceil(mennyiseg * oszto - 1e-9) : Math.round(mennyiseg * oszto);
  return Math.max(1, ertek) / oszto;
}

function letszamBecsles(tagok) {
  const igen = tagok.filter((t) => t.tagok_statusz === 1).length;
  const talan = tagok.filter((t) => t.tagok_statusz === 2).length;
  const nincs_valasz = tagok.filter((t) => t.tagok_statusz === null).length;
  return { igen, talan, nincs_valasz, talan_arany: TALAN_ARANY, becsult: igen + talan * TALAN_ARANY };
}

// Ugyanaz a tarsasag: a kozos tagok aranya az osszes taghoz kepest
function hasonloTarsasag(egyik, masik) {
  const kozos = egyik.filter((id) => masik.includes(id)).length;
  const osszes = new Set([...egyik, ...masik]).size;
  return osszes > 0 && kozos / osszes >= HASONLOSAG;
}

// Etvagy-szorzo etelenkent a tarsasag korabbi buliibol:
// uj szorzo = regi szorzo x (0,7 + 0,3 x r)
// korabbi: idorendben [{ buli_id, etel_ital_nev, etel_ital_tipus, maradek_valasz }]
function etvagySzorzok(korabbi, adagok) {
  const bulik = new Map();
  for (const sor of korabbi) {
    if (!bulik.has(sor.buli_id)) bulik.set(sor.buli_id, {});
    const valaszok = bulik.get(sor.buli_id);
    const { kulcs } = adag(sor, adagok);
    valaszok[kulcs] = [...(valaszok[kulcs] || []), MARADEK[sor.maradek_valasz]];
  }

  const szorzok = {};
  for (const valaszok of bulik.values()) {
    for (const [kulcs, ertekek] of Object.entries(valaszok)) {
      // egy bulin tobb hasonlo etel (pl. ket fajta pizza): az atlaguk szamit
      const r = ertekek.reduce((ossz, e) => ossz + e, 0) / ertekek.length;
      szorzok[kulcs] = (szorzok[kulcs] || 1) * (0.7 + 0.3 * r);
    }
  }
  return szorzok;
}

// A teljes ajanlas egy bulira.
// Ha a szervezo mar valasztott etelt (vagy italt), csak a kivalasztottak szamitanak,
// addig elozetes ajanlas keszul az osszesbol.
function becsles(letszam, lehetosegek, szorzok, adagok) {
  const szamit = (e) => {
    const azonosak = lehetosegek.filter((t) => tipusa(t) === tipusa(e));
    return !!e.etel_ital_kivalasztva || !azonosak.some((t) => t.etel_ital_kivalasztva);
  };
  // amit a szervezo szavazat nelkul valasztott ki, az egy szavazatot er
  const suly = (e) => Number(e.szavazatok) || (e.etel_ital_kivalasztva ? 1 : 0);

  return lehetosegek.map((e) => {
    const tipus = tipusa(e);
    const { kulcs, egyseg, fejadag } = adag(e, adagok);
    const alap = {
      etel_ital_lehetoseg_id: e.etel_ital_lehetoseg_id,
      etel_ital_nev: e.etel_ital_nev,
      tipus,
      egyseg,
      fejadag,
      szavazatok: Number(e.szavazatok),
      kivalasztva: !!e.etel_ital_kivalasztva,
      szamit: szamit(e),
      maradek_valasz: e.maradek_valasz || null
    };

    if (alkoholos(e)) {
      return { ...alap, alkohol: true, szorzo: 1, fore: 0, ajanlott_min: null, ajanlott_max: null, hagyomanyos: null };
    }

    if (!alap.szamit) {
      return { ...alap, alkohol: false, szorzo: 1, fore: 0, ajanlott_min: 0, ajanlott_max: 0, hagyomanyos: 0 };
    }

    // az azonos tipusuak EGYUTT elegek a letszamra, a szavazatok aranyaban elosztva
    // (szavazat nelkul egyenloen)
    const tarsak = lehetosegek.filter((t) => tipusa(t) === tipus && szamit(t) && !alkoholos(t));
    const osszes = tarsak.reduce((ossz, t) => ossz + suly(t), 0);
    const arany = osszes > 0 ? suly(e) / osszes : 1 / tarsak.length;

    const szorzo = szorzok[kulcs] || 1;
    const fore = letszam.becsult * arany;
    const mennyiseg = fore * fejadag * szorzo;

    // hagyomanyos szamolas: mindenki, aki nem mondta le biztosan x atlag, egyenloen elosztva
    const hagyomanyos = ((letszam.igen + letszam.talan) * fejadag) / tarsak.length;

    return {
      ...alap,
      alkohol: false,
      szorzo,
      fore: Math.round(fore * 10) / 10,
      ajanlott_min: kerekit(mennyiseg, egyseg),
      ajanlott_max: kerekit(mennyiseg * TARTALEK, egyseg, true),
      hagyomanyos: kerekit(hagyomanyos, egyseg)
    };
  });
}

// a buli ajanlasa: letszam + etelek, italok mennyisege
async function ajanlas(buliId) {
  const [tagok] = await pool.query("SELECT felhasznalo_id, tagok_statusz FROM tagok WHERE buli_id = ?", [buliId]);

  // aki lemondta, annak a szavazata nem szamit
  const [lehetosegek] = await pool.query(
    `SELECT l.etel_ital_lehetoseg_id, l.etel_ital_kivalasztva, e.etel_ital_nev, e.etel_ital_tipus, m.maradek_valasz,
            COUNT(CASE WHEN s.etel_ital_szavazat = 1 AND (t.tagok_statusz IS NULL OR t.tagok_statusz <> 0) THEN 1 END) AS szavazatok
     FROM etel_ital_lehetoseg l
     JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
     LEFT JOIN etel_maradek m ON m.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
     LEFT JOIN etel_ital_szavazat s ON s.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
     LEFT JOIN tagok t ON t.tagok_id = s.tagok_id
     WHERE l.buli_id = ?
     GROUP BY l.etel_ital_lehetoseg_id, l.etel_ital_kivalasztva, e.etel_ital_nev, e.etel_ital_tipus, m.maradek_valasz
     ORDER BY szavazatok DESC, l.etel_ital_lehetoseg_id`,
    [buliId]
  );

  // korabbi bulik "Maradt?" valaszai, idorendben
  const [korabbi] = await pool.query(
    `SELECT b.buli_id, e.etel_ital_nev, e.etel_ital_tipus, m.maradek_valasz
     FROM etel_maradek m
     JOIN etel_ital_lehetoseg l ON m.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
     JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
     JOIN buli b ON l.buli_id = b.buli_id
     WHERE b.buli_datum < (SELECT buli_datum FROM buli WHERE buli_id = ?)
     ORDER BY b.buli_datum, b.buli_id`,
    [buliId]
  );

  // csak ugyanannak a tarsasagnak a bulijaibol tanul
  const sajatTagok = tagok.map((t) => t.felhasznalo_id);
  const hasonlok = [];
  for (const id of new Set(korabbi.map((k) => k.buli_id))) {
    const [masik] = await pool.query("SELECT felhasznalo_id FROM tagok WHERE buli_id = ?", [id]);
    if (hasonloTarsasag(sajatTagok, masik.map((t) => t.felhasznalo_id))) hasonlok.push(id);
  }

  const [adagok] = await pool.query("SELECT * FROM etel_adag");
  const letszam = letszamBecsles(tagok);
  const szorzok = etvagySzorzok(korabbi.filter((k) => hasonlok.includes(k.buli_id)), adagok);
  return { letszam, tanult_bulik: hasonlok.length, tetelek: becsles(letszam, lehetosegek, szorzok, adagok) };
}

module.exports = { MARADEK, ajanlas };
