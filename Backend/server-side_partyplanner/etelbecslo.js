const pool = require("./db");

// ZERO WASTE becslo: mennyi etel es ital kell egy bulira.
// 1. letszam: az "igen" teljesen, a "talan" aranyosan szamit
// 2. mennyiseg: letszam x fejenkenti atlag x szavazatok aranya x etvagy-szorzo
// 3. tartomany: a becsles es a biztonsagi tartalekkal novelt becsles

// Elore rogzitett ertekek (a fo meres alatt ne valtozzanak!)
const TALAN_ARANY = 0.5; // kiindulas, amig a tarsasagrol nincs adat
const TARTALEK = 1.2;
// ennyi kozos tag kell, hogy ket buli ugyanannak a tarsasagnak szamitson
const HASONLOSAG = 0.5;

// "Maradt?" valaszok es az r ertekuk: a vett mennyiseg mekkora resze kellett valojaban
// (hiany = ido elott elfogyott, tobb is kellett volna; semmi = pont eleg volt)
const MARADEK = { hiany: 1.15, semmi: 1, keves: 0.9, fele: 0.5, sok: 0.3 };
// egyetlen szelsoseges buli se boritsa fel a becslest
const R_MIN = 0.3;
const R_MAX = 1.5;

// Ha az etel_adag tablaban nincs a nevhez illo kulcsszo
const ALAP_ADAG = {
  // atlagos foetel: 420 g (WRAP / FSA Food Portion Sizes 2008)
  etel: { egyseg: "kg", fejadag: 0.42, csoport: "foetel", megjegyzes: "készen" },
  ital: { egyseg: "l", fejadag: 1, csoport: "ital", megjegyzes: null }
};

// Alkohol: csak a 18 ev felettiekre szamolunk, fejenkent 1 egyseggel.
// A magyar taplalkozasi ajanlas napi hatara ferfiaknak 2, noknek 1 egyseg; a nemet nem kerdezzuk,
// ezert mindenkinel a kisebbel szamolunk. Ez felso hatar: nincs ra tartalek, es a kerdoivtol sem nohet.
const ALKOHOL = "alkohol";
// Ha a nevbol nem derul ki, hogy alkohol, a hozzaadaskor lehet jelolni a fajtajat (etel_ital_alkohol).
// Az adagja ugyanannyi, mint az etel_adag tablaban ennek a kulcsszonak.
const ALKOHOL_FAJTAK = { sor: "sor", bor: "bor", tomeny: "palinka", koktel: "koktel" };
const ALKOHOLMENTES = /mentes|(^|[^0-9])0([.,]0)? ?%/;

// a buli napjan betoltotte-e a 18-at (f: felhasznalo, b: buli); hianyzo datumnal nem
const FELNOTT = "COALESCE(TIMESTAMPDIFF(YEAR, f.felhasznalo_szuletesi_datum, b.buli_datum) >= 18, 0)";

// kisbetus, ekezet es kotojel nelkuli szoveg
function normal(szoveg) {
  return String(szoveg || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/-/g, " ").trim();
}

function tipusa(etel) {
  return normal(etel.etel_ital_tipus) === "ital" ? "ital" : "etel";
}

// Egy etel / ital fejadagja: az etel_adag tabla kulcsszavat keresi a nevben.
// Tobb talalatnal a szo vegen allo, azon belul a nev vegehez kozelebbi szamit
// (krumplileves -> leves, nem krumpli)
function adag(etel, adagok) {
  const nev = normal(etel.etel_ital_nev);
  const tipus = tipusa(etel);
  const mentes = ALKOHOLMENTES.test(nev);
  let legjobb = null;
  for (const a of adagok) {
    const szo = normal(a.adag_kulcsszo);
    const hely = szo ? nev.lastIndexOf(szo) : -1;
    if (hely === -1 || (normal(a.adag_tipus) === "ital" ? "ital" : "etel") !== tipus) continue;
    const vege = hely + szo.length;
    // szo vegen all-e: a "Pizza sonkas" pizza, nem sonka
    const szovegi = /^((e|o|a)?k)?([^a-z0-9]|$)/.test(nev.slice(vege));
    // alkohol: csak egesz szoveg vegen (borsmenta != bor), viszont akkor mindent megeloz (gin tonik = gin)
    const alkohol = a.adag_csoport === ALKOHOL;
    if (alkohol && (mentes || !szovegi)) continue;
    // fontossagi sorrend: alkohol, szo vegen all, kozelebb van a nev vegehez, hosszabb kulcsszo
    const rang = [Number(alkohol), Number(szovegi), vege, szo.length];
    const elso = legjobb ? rang.findIndex((r, i) => r !== legjobb.rang[i]) : 0;
    const jobb = !legjobb || (elso !== -1 && rang[elso] > legjobb.rang[elso]);
    if (jobb) {
      legjobb = {
        kulcs: szo,
        egyseg: a.adag_egyseg,
        fejadag: Number(a.adag_fejenkent),
        rang,
        csoport: a.adag_csoport || ALAP_ADAG[tipus].csoport,
        megjegyzes: a.adag_megjegyzes
      };
    }
  }
  // a megjelolt fajta csak akkor szamit, ha a nev alapjan nem alkohol
  const fajta = tipus === "ital" && legjobb?.csoport !== ALKOHOL && ALKOHOL_FAJTAK[etel.etel_ital_alkohol];
  const minta = fajta && adagok.find((a) => a.adag_csoport === ALKOHOL && normal(a.adag_kulcsszo) === fajta);
  if (minta) {
    return {
      kulcs: `${tipus}:${nev}`,
      egyseg: minta.adag_egyseg,
      fejadag: Number(minta.adag_fejenkent),
      csoport: ALKOHOL,
      megjegyzes: minta.adag_megjegyzes,
      ismert: true
    };
  }
  return legjobb ? { ...legjobb, ismert: true } : { kulcs: `${tipus}:${nev}`, ...ALAP_ADAG[tipus], ismert: false };
}

// Kerekites arra, amit a boltban meg lehet venni: darabnal egesz, liternel es kg-nal fel (0,5 / 1 / 1,5...).
// Kis mennyisegnel (fel liter, ill. 1 kg alatt) tizedre, kulonben 20 dkg chipsbol fel kilo lenne.
// Az egesz tartomany ugyanazzal a lepessel keszul, ezert a lepest a becsult mennyiseg donti el.
function lepes(mennyiseg, egyseg) {
  if (egyseg === "db") return 1;
  return mennyiseg < (egyseg === "l" ? 0.5 : 1) ? 0.1 : 0.5;
}

// mod: Math.round (legkozelebbi), Math.ceil (felfele) vagy Math.floor (lefele)
// Amibol kell, abbol legalabb egy lepesnyi lesz.
function kerekit(mennyiseg, egyseg_lepes, mod = Math.round) {
  if (mennyiseg <= 0) return 0;
  const tures = mod === Math.ceil ? -1e-9 : 1e-9; // a tizedes tortek pontatlansaga miatt
  return kerek(Math.max(1, mod(mennyiseg / egyseg_lepes + tures)) * egyseg_lepes, 1);
}

function kerek(szam, tizedes) {
  return Number(szam.toFixed(tizedes));
}

// Hany "talan"-bol lesz vendeg? A tarsasag eddigi kerdoiveibol tanul.
// 1 + 1 kepzeletbeli valasszal indul (= 50%), igy egy-ket ember nem viszi el az aranyt.
function talanArany(kerdoivek) {
  const osszes = kerdoivek.reduce((ossz, k) => ossz + k.talan_osszes, 0);
  const jott = kerdoivek.reduce((ossz, k) => ossz + k.talan_jott, 0);
  return osszes > 0 ? kerek((jott + 1) / (osszes + 2), 2) : TALAN_ARANY;
}

function letszamBecsles(tagok, talan_arany) {
  const igen = tagok.filter((t) => t.tagok_statusz === 1).length;
  const talan = tagok.filter((t) => t.tagok_statusz === 2).length;
  const nincs_valasz = tagok.filter((t) => t.tagok_statusz === null).length;
  // a buli napjan mar 18 evesek; akinek nincs megadva a szuletesi datuma, az nem szamit bele
  const igen18 = tagok.filter((t) => t.tagok_statusz === 1 && t.felnott).length;
  const talan18 = tagok.filter((t) => t.tagok_statusz === 2 && t.felnott).length;
  return {
    igen,
    talan,
    nincs_valasz,
    talan_arany,
    becsult: kerek(igen + talan * talan_arany, 1),
    felnott: kerek(igen18 + talan18 * talan_arany, 1),
    felnott_mind: igen18 + talan18
  };
}

// Ugyanaz a tarsasag: a kozos tagok aranya az osszes taghoz kepest
function hasonloTarsasag(egyik, masik) {
  const kozos = egyik.filter((id) => masik.includes(id)).length;
  const osszes = new Set([...egyik, ...masik]).size;
  return osszes > 0 && kozos / osszes >= HASONLOSAG;
}

// Egy kerdoiv-valasz r erteke: mennyi kellett valojaban a becsleshez kepest?
// - ha a javasoltnal tobbet (kevesebbet) vettek, a maradekot ahhoz merjuk
// - ha tobben (kevesebben) jottek a vartnal, az nem etvagy kerdese, ezert kiszamoljuk belole
// - ha ido elott elfogyott, csak annyit tudunk, hogy LEGALABB ennyi kellett: ettol az ajanlas nem csokkenhet
// Ha pont a javasoltat vettek es a vart letszam jott, akkor r = a valasz erteke.
function tanuloErtek(sor) {
  // alkoholbol sosem ajanlunk tobbet a hatarnal, legfeljebb kevesebbet
  if (sor.alkohol) return Math.min(1, tanuloErtek({ ...sor, alkohol: false }));

  const valasz = MARADEK[sor.maradek_valasz];

  // "Semmi, pont eleg volt": ha a javasolt tartomanyban vettek, akkor a javaslat jo volt, nem valtozik.
  // Csak akkor modosul, ha a tartomanyon kivul vettek, es ugy volt pont eleg.
  if (sor.maradek_valasz === "semmi") {
    const [vett, also, felso] = [sor.vett_mennyiseg, sor.ajanlott_min, sor.ajanlott_max].map(Number);
    if (!(also > 0)) return 1;
    if (vett > felso) return Math.min(R_MAX, vett / felso);
    if (vett < also) return Math.max(R_MIN, vett / also);
    return 1;
  }

  const vart = Number(sor.becsult_mennyiseg) * (Number(sor.letszam_tenyleges) / Number(sor.becsult_letszam));
  if (!(vart > 0) || !Number.isFinite(vart)) return valasz;
  const also = sor.maradek_valasz === "hiany" ? 1 : R_MIN;
  // ha a javasolt mennyisegbol maradt, abbol nem kovetkezhet, hogy tobb kell
  const maradt = sor.maradek_valasz !== "hiany" && Number(sor.vett_mennyiseg) <= Number(sor.ajanlott_max);
  return Math.min(maradt ? 1 : R_MAX, Math.max(also, (Number(sor.vett_mennyiseg) * valasz) / vart));
}

// ennyiszeresere valtozik a szorzo egy valasztol
function modosito(r) {
  return 0.7 + 0.3 * r;
}

// Etvagy-szorzo etelenkent a tarsasag korabbi buliibol:
// uj szorzo = regi szorzo x (0,7 + 0,3 x r)
// korabbi: idorendben, soronkent egy etel a kerdoivekbol
function etvagySzorzok(korabbi, adagok) {
  const bulik = new Map();
  for (const sor of korabbi) {
    if (!bulik.has(sor.buli_id)) bulik.set(sor.buli_id, {});
    const valaszok = bulik.get(sor.buli_id);
    const { kulcs, csoport } = adag(sor, adagok);
    valaszok[kulcs] = [...(valaszok[kulcs] || []), tanuloErtek({ ...sor, alkohol: csoport === ALKOHOL })];
  }

  const szorzok = {};
  for (const valaszok of bulik.values()) {
    for (const [kulcs, ertekek] of Object.entries(valaszok)) {
      // egy bulin tobb hasonlo etel (pl. ket fajta pizza): az atlaguk szamit
      const r = ertekek.reduce((ossz, e) => ossz + e, 0) / ertekek.length;
      szorzok[kulcs] = (szorzok[kulcs] || 1) * modosito(r);
    }
  }
  return szorzok;
}

// Melyik etelre hany ember "jut"? Mindenki egy embernek szamit:
// - aki tobbre szavazott, az egyenloen oszlik el koztuk (ket etelnel fel-fel ember)
// - aki egyikre sem szavazott a szamito etelek kozul, az a tobbiek aranyat koveti
// - amit a szervezo szavazat nelkul valasztott ki (pl. kesobb tette hozza), az atlagos reszt kap
function sulyok(tarsak, szavazatok) {
  const suly = Object.fromEntries(tarsak.map((t) => [t.etel_ital_lehetoseg_id, 0]));
  const szavazok = new Map();
  for (const s of szavazatok) {
    if (!(s.etel_ital_lehetoseg_id in suly)) continue;
    szavazok.set(s.tagok_id, [...(szavazok.get(s.tagok_id) || []), s.etel_ital_lehetoseg_id]);
  }
  for (const etelek of szavazok.values()) {
    for (const id of etelek) suly[id] += 1 / etelek.length;
  }

  const kapott = Object.values(suly).filter((s) => s > 0);
  const atlag = kapott.length > 0 ? kapott.reduce((ossz, s) => ossz + s, 0) / kapott.length : 1;
  for (const t of tarsak) {
    if (t.etel_ital_kivalasztva && suly[t.etel_ital_lehetoseg_id] === 0) suly[t.etel_ital_lehetoseg_id] = atlag;
  }
  return suly;
}

// A teljes ajanlas egy bulira.
// Ha a szervezo mar valasztott etelt (vagy italt), csak a kivalasztottak szamitanak,
// addig elozetes ajanlas keszul az osszesbol.
function becsles(letszam, lehetosegek, szavazatok, szorzok, adagok) {
  const szamit = (e) => {
    const azonosak = lehetosegek.filter((t) => tipusa(t) === tipusa(e));
    return !!e.etel_ital_kivalasztva || !azonosak.some((t) => t.etel_ital_kivalasztva);
  };

  return lehetosegek.map((e) => {
    const tipus = tipusa(e);
    const { kulcs, egyseg, fejadag, csoport, megjegyzes, ismert } = adag(e, adagok);
    const alkohol = csoport === ALKOHOL;
    // alkoholnal a 18 ev alattiak szavazata sem szamit
    const sajatSzavazatok = alkohol ? szavazatok.filter((s) => s.felnott) : szavazatok;
    const alap = {
      etel_ital_lehetoseg_id: e.etel_ital_lehetoseg_id,
      etel_ital_nev: e.etel_ital_nev,
      tipus,
      egyseg,
      fejadag,
      csoport,
      megjegyzes,
      ismert,
      alkohol,
      szavazatok: alkohol
        ? sajatSzavazatok.filter((s) => s.etel_ital_lehetoseg_id === e.etel_ital_lehetoseg_id).length
        : Number(e.szavazatok),
      kivalasztva: !!e.etel_ital_kivalasztva,
      szamit: szamit(e),
      maradek_valasz: e.maradek_valasz || null
    };

    if (!alap.szamit) {
      return { ...alap, szorzo: 1, fore: 0, mennyiseg: 0, ajanlott_min: 0, ajanlott_max: 0, hagyomanyos: 0 };
    }

    // az azonos csoportbeliek (pl. foetelek) EGYUTT elegek a letszamra, a szavazatok aranyaban elosztva
    // (szavazat nelkul egyenloen); a koret, a desszert vagy a ragcsa nem vesz el a foetelbol
    const tarsak = lehetosegek.filter((t) => tipusa(t) === tipus && szamit(t) && adag(t, adagok).csoport === csoport);
    const suly = sulyok(tarsak, sajatSzavazatok);
    const osszes = Object.values(suly).reduce((ossz, s) => ossz + s, 0);
    const arany = osszes > 0 ? suly[e.etel_ital_lehetoseg_id] / osszes : 1 / tarsak.length;

    const szorzo = szorzok[kulcs] || 1;
    const fore = (alkohol ? letszam.felnott : letszam.becsult) * arany;
    const mennyiseg = fore * fejadag * szorzo;
    const adagLepes = lepes(mennyiseg, egyseg);

    // hagyomanyos szamolas: mindenki, aki nem mondta le biztosan x atlag, egyenloen elosztva
    const mindenki = alkohol ? letszam.felnott_mind : letszam.igen + letszam.talan;
    const hagyomanyos = (mindenki * fejadag) / tarsak.length;

    return {
      ...alap,
      szorzo,
      fore: kerek(fore, 1),
      mennyiseg: kerek(mennyiseg, 2), // kerekites nelkul, ebbol tanul
      // alkoholnal lefele, mert ott ez a felso hatar
      ajanlott_min: kerekit(mennyiseg, adagLepes, alkohol ? Math.floor : Math.round),
      ajanlott_max: alkohol
        ? kerekit(mennyiseg, adagLepes, Math.floor)
        : kerekit(mennyiseg * TARTALEK, adagLepes, Math.ceil),
      // az osszehasonlitashoz pontosabban, a bolti kerekites nelkul
      hagyomanyos: kerekit(hagyomanyos, egyseg === "db" ? 1 : 0.1)
    };
  });
}

// A tarsasag korabbi, kitoltott kerdoivei: azok a bulik, ahol a tagok legalabb fele kozos
async function tarsasagKerdoivei(buliId, sajatTagok) {
  const [korabbi] = await pool.query(
    `SELECT k.*
     FROM buli_kerdoiv k
     JOIN buli b ON k.buli_id = b.buli_id
     WHERE b.buli_datum < (SELECT buli_datum FROM buli WHERE buli_id = ?)
     ORDER BY b.buli_datum, b.buli_id`,
    [buliId]
  );

  const hasonlok = [];
  for (const k of korabbi) {
    const [masik] = await pool.query("SELECT felhasznalo_id FROM tagok WHERE buli_id = ?", [k.buli_id]);
    if (hasonloTarsasag(sajatTagok, masik.map((t) => t.felhasznalo_id))) hasonlok.push(k);
  }
  return hasonlok;
}

// a buli ajanlasa: letszam + etelek, italok mennyisege
async function ajanlas(buliId) {
  const [tagok] = await pool.query(
    `SELECT t.tagok_id, t.felhasznalo_id, t.tagok_statusz, ${FELNOTT} AS felnott
     FROM tagok t
     JOIN felhasznalo f ON f.felhasznalo_id = t.felhasznalo_id
     JOIN buli b ON b.buli_id = t.buli_id
     WHERE t.buli_id = ?`,
    [buliId]
  );

  // aki lemondta, annak a szavazata nem szamit
  const [lehetosegek] = await pool.query(
    `SELECT l.etel_ital_lehetoseg_id, l.etel_ital_kivalasztva, l.etel_ital_alkohol, e.etel_ital_nev, e.etel_ital_tipus, m.maradek_valasz,
            COUNT(CASE WHEN s.etel_ital_szavazat = 1 AND (t.tagok_statusz IS NULL OR t.tagok_statusz <> 0) THEN 1 END) AS szavazatok
     FROM etel_ital_lehetoseg l
     JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
     LEFT JOIN etel_maradek m ON m.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
     LEFT JOIN etel_ital_szavazat s ON s.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
     LEFT JOIN tagok t ON t.tagok_id = s.tagok_id
     WHERE l.buli_id = ?
     GROUP BY l.etel_ital_lehetoseg_id, l.etel_ital_kivalasztva, l.etel_ital_alkohol, e.etel_ital_nev, e.etel_ital_tipus, m.maradek_valasz
     ORDER BY szavazatok DESC, l.etel_ital_lehetoseg_id`,
    [buliId]
  );

  // ki mire szavazott (aki lemondta, az itt sem szamit)
  const [szavazatok] = await pool.query(
    `SELECT DISTINCT s.tagok_id, s.etel_ital_lehetoseg_id, ${FELNOTT} AS felnott
     FROM etel_ital_szavazat s
     JOIN etel_ital_lehetoseg l ON l.etel_ital_lehetoseg_id = s.etel_ital_lehetoseg_id
     JOIN tagok t ON t.tagok_id = s.tagok_id
     JOIN felhasznalo f ON f.felhasznalo_id = t.felhasznalo_id
     JOIN buli b ON b.buli_id = l.buli_id
     WHERE l.buli_id = ? AND s.etel_ital_szavazat = 1 AND (t.tagok_statusz IS NULL OR t.tagok_statusz <> 0)`,
    [buliId]
  );

  // csak ugyanannak a tarsasagnak a bulijaibol tanul
  const kerdoivek = await tarsasagKerdoivei(buliId, tagok.map((t) => t.felhasznalo_id));

  // a kerdoivek etelei, idorendben
  let korabbi = [];
  if (kerdoivek.length > 0) {
    [korabbi] = await pool.query(
      `SELECT b.buli_id, e.etel_ital_nev, e.etel_ital_tipus, l.etel_ital_alkohol, m.maradek_valasz, m.vett_mennyiseg,
              m.becsult_mennyiseg, m.becsult_letszam, m.ajanlott_min, m.ajanlott_max, k.letszam_tenyleges
       FROM etel_maradek m
       JOIN etel_ital_lehetoseg l ON m.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
       JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
       JOIN buli b ON l.buli_id = b.buli_id
       JOIN buli_kerdoiv k ON k.buli_id = b.buli_id
       WHERE b.buli_id IN (?)
       ORDER BY b.buli_datum, b.buli_id`,
      [kerdoivek.map((k) => k.buli_id)]
    );
  }

  const [adagok] = await pool.query("SELECT * FROM etel_adag");
  const letszam = letszamBecsles(tagok, talanArany(kerdoivek));
  const szorzok = etvagySzorzok(korabbi, adagok);
  return {
    letszam,
    tanult_bulik: kerdoivek.length,
    tarsasag_kod: kerdoivek.at(-1)?.tarsasag_kod ?? null,
    tetelek: becsles(letszam, lehetosegek, szavazatok, szorzok, adagok)
  };
}

// Az ajanlas megorzese a buli ELOTT, hogy a kerdoivnel ne egy utolag ujraszamolt ertekhez merjunk.
// Amibol mar valaki vallalt, ott az elso vallalaskori ajanlas marad meg: az szerint vasaroltak.
async function ajanlasMentes(buliId) {
  const [bulik] = await pool.query("SELECT buli_id FROM buli WHERE buli_id = ? AND buli_datum >= CURDATE()", [buliId]);
  if (bulik.length === 0) return;

  const { letszam, tetelek } = await ajanlas(buliId);
  for (const t of tetelek) {
    if (!t.szamit || t.mennyiseg <= 0) continue;
    const [vallalt] = await pool.query(
      `SELECT m.etel_ital_lehetoseg_id
       FROM ajanlas_mentes m
       JOIN bevasarlas v ON v.etel_ital_lehetoseg_id = m.etel_ital_lehetoseg_id
       WHERE m.etel_ital_lehetoseg_id = ?`,
      [t.etel_ital_lehetoseg_id]
    );
    if (vallalt.length > 0) continue;

    await pool.query(
      `REPLACE INTO ajanlas_mentes
         (etel_ital_lehetoseg_id, becsult_letszam, becsult_mennyiseg, ajanlott_min, ajanlott_max, hagyomanyos)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [t.etel_ital_lehetoseg_id, letszam.becsult, t.mennyiseg, t.ajanlott_min, t.ajanlott_max, t.hagyomanyos]
    );
  }
}

// A szavazas listajahoz: alkohol-e, es ez mar a nevebol kiderul-e
async function alkoholJeloles(etelek) {
  const [adagok] = await pool.query("SELECT * FROM etel_adag");
  return etelek.map((e) => ({
    ...e,
    alkohol: adag(e, adagok).csoport === ALKOHOL,
    alkohol_nevbol: adag({ ...e, etel_ital_alkohol: null }, adagok).csoport === ALKOHOL
  }));
}

module.exports = { ALKOHOL_FAJTAK, alkoholJeloles, FELNOTT, MARADEK, ajanlas, ajanlasMentes, tanuloErtek, modosito };
