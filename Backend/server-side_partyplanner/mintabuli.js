// Mintabulik kiprobalashoz: npm run mintabuli -- a.te@emailed.hu
// Ket bulit keszit, mindkettonek te vagy a hazigazdaja:
//   1. egy lezajlottat (ehhez kitoltheto a kerdoiv)   2. egy kesobbit (ugyanazzal a tarsasaggal, ez mar tanul belole)
require("dotenv").config({ quiet: true });
const bcrypt = require("bcryptjs");
const pool = require("./db");
const { ajanlas, ajanlasMentes } = require("./etelbecslo");

const LEZAJLOTT = "Karácsonyi osztálybuli (minta)";
const KESOBBI = "Farsangi buli (minta)";

const nap = (eltolas, ora = "") => {
  const d = new Date();
  d.setDate(d.getDate() + eltolas);
  const ketto = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${ketto(d.getMonth() + 1)}-${ketto(d.getDate())}${ora ? ` ${ora}` : ""}`;
};

// a harom utolso 17 eves: az alkoholnal ok nem szamitanak
const VENDEGEK = [
  ["Kovács Anna", "anna@example.com", "2004-03-14"],
  ["Nagy Béla", "bela@example.com", "2005-07-02"],
  ["Tóth Csilla", "csilla@example.com", "2004-11-20"],
  ["Szabó Dániel", "daniel@example.com", "2003-05-09"],
  ["Horváth Éva", "eva@example.com", "2005-01-28"],
  ["Varga Fanni", "fanni@example.com", "2004-08-17"],
  ["Molnár Gergő", "gergo@example.com", nap(-17 * 365)],
  ["Balogh Hanna", "hanna@example.com", nap(-17 * 365)],
  ["Farkas Imre", "imre@example.com", nap(-17 * 365)]
];

async function beszur(tabla, sor) {
  const [eredmeny] = await pool.query("INSERT INTO ?? SET ?", [tabla, sor]);
  return eredmeny.insertId;
}

async function vendegIdk() {
  const hash = await bcrypt.hash("jelszo123", 10);
  const idk = [];
  for (const [nev, email, szuletes] of VENDEGEK) {
    const [sorok] = await pool.query("SELECT felhasznalo_id FROM felhasznalo WHERE felhasznalo_email = ?", [email]);
    idk.push(
      sorok[0]?.felhasznalo_id ??
        (await beszur("felhasznalo", { felhasznalo_nev: nev, felhasznalo_email: email, felhasznalo_jelszo: hash, felhasznalo_szuletesi_datum: szuletes }))
    );
  }
  return idk;
}

// statuszok: 1 = jon, 2 = talan, 0 = nem jon, null = meg nem valaszolt. A 0. tag mindig te vagy.
async function buli(hostId, vendegek, nev, datum, helyszin, statuszok) {
  const kod = `MINTA${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
  const buli_id = await beszur("buli", {
    buli_nev: nev, felhasznalo_id: hostId, buli_datum: datum, buli_helyszin: helyszin, meghivo_kod: kod
  });
  const tagok = [await beszur("tagok", { buli_id, felhasznalo_id: hostId, tagok_szervezo: 1, tagok_statusz: 1 })];
  for (const [i, id] of vendegek.entries()) {
    tagok.push(await beszur("tagok", { buli_id, felhasznalo_id: id, tagok_szervezo: 0, tagok_statusz: statuszok[i] }));
  }
  await beszur("naplo", { felhasznalo_id: hostId, buli_id, muvelet_tipus: "buli_letrehozas", leiras: `Létrehozta a bulit: ${nev}` });
  return { buli_id, tagok };
}

// szavazok: a tagok sorszamai
async function etel(b, tipus, nev, szavazok, kivalasztva = false) {
  const [sorok] = await pool.query("SELECT etel_ital_id FROM etel_ital WHERE etel_ital_nev = ? AND etel_ital_tipus = ?", [nev, tipus]);
  const etel_ital_id = sorok[0]?.etel_ital_id ?? (await beszur("etel_ital", { etel_ital_tipus: tipus, etel_ital_nev: nev }));
  const id = await beszur("etel_ital_lehetoseg", {
    buli_id: b.buli_id, etel_ital_id, etel_ital_kivalasztva: kivalasztva ? 1 : 0
  });
  for (const i of szavazok) {
    await beszur("etel_ital_szavazat", { etel_ital_lehetoseg_id: id, tagok_id: b.tagok[i], etel_ital_szavazat: 1 });
  }
  return id;
}

const teendo = (b, nev, hatarido, felelos = null, kesz = 0) =>
  beszur("teendok", {
    buli_id: b.buli_id, teendo_nev: nev, teendo_hatarido: hatarido,
    tagok_id: felelos === null ? null : b.tagok[felelos], teendo_statusz: kesz
  });

const kiadas = (b, nev, osszeg, fizeto = null, befizetett = 0) =>
  beszur("penzugyek", {
    buli_id: b.buli_id, penzugy_megnevezes: nev, penzugy_osszeg: osszeg, penzugy_fenntartas: osszeg,
    tagok_id: fizeto === null ? null : b.tagok[fizeto], penzugy_befizetett: befizetett
  });

async function dal(b, sorszam, cim, eloado, hozzaado, szavazok) {
  const dal_id = await beszur("playlist_dalok", {
    buli_id: b.buli_id, tagok_id: b.tagok[hozzaado], forras_id: `minta-${sorszam}`, dal_cim: cim, dal_eloado: eloado
  });
  for (const i of szavazok) await beszur("playlist_szavazat", { dal_id, tagok_id: b.tagok[i] });
}

async function lezajlottBuli(hostId, vendegek) {
  // elobb jovobeli datummal, hogy az ajanlas a "buli elott" elmentodjon, a vegen allitjuk vissza
  const b = await buli(hostId, vendegek, LEZAJLOTT, nap(1), "Iskola, aula", [1, 1, 1, 1, 1, 1, 2, 2, 0]);
  const pizza = await etel(b, "etel", "Pizza", [0, 1, 2, 3, 4, 7], true);
  const burger = await etel(b, "etel", "Hamburger", [4, 5, 6], true);
  await etel(b, "etel", "Saláta", [6]);
  const kola = await etel(b, "ital", "Kóla", [0, 1, 2, 3, 5], true);
  await ajanlasMentes(b.buli_id);

  const { tetelek } = await ajanlas(b.buli_id);
  const kell = (id) => tetelek.find((t) => t.etel_ital_lehetoseg_id === id).ajanlott_max;
  for (const [id, ki] of [[pizza, 1], [burger, 5], [kola, 2]]) {
    await beszur("bevasarlas", {
      etel_ital_lehetoseg_id: id, tagok_id: b.tagok[ki], bevasarlas_mennyiseg: kell(id), bevasarlas_megvette: 1
    });
  }

  await teendo(b, "Terem lefoglalása", nap(-14, "16:00"), 0, 1);
  await teendo(b, "Díszítés", nap(-7, "12:00"), 3, 1);
  await teendo(b, "Hangfal elhozása", nap(-6, "15:00"), 4, 1);
  await kiadas(b, "Étel, ital", 32000, 1, 32000);
  await kiadas(b, "Díszek", 6500, 3, 6500);
  await dal(b, 1, "Last Christmas", "Wham!", 1, [1, 2, 5]);
  await pool.query("UPDATE buli SET buli_datum = ? WHERE buli_id = ?", [nap(-6), b.buli_id]);
}

async function kesobbiBuli(hostId, vendegek) {
  const b = await buli(hostId, vendegek, KESOBBI, nap(26), "Béla kertje", [1, 1, 1, 1, 1, 2, 2, 2, null]);
  // meg nincs kivalasztva semmi: ezt a hazigazda (te) teszi meg a Szavazas fulon
  await etel(b, "etel", "Pizza", [1, 2, 3, 4]);
  await etel(b, "etel", "Hamburger", [4, 5, 6]);
  await etel(b, "etel", "Tortilla", [7]);
  await etel(b, "ital", "Kóla", [1, 2, 3, 6]);
  await etel(b, "ital", "Limonádé", [4, 5]);
  await etel(b, "ital", "Sör", [2, 3]);

  await teendo(b, "Meghívók kiküldése", nap(-1, "18:00"), 0, 1);
  await teendo(b, "Zene összeállítása", nap(20, "18:00"), 2);
  await teendo(b, "Hangfal kölcsönzése", nap(2, "17:00"));
  await teendo(b, "Lufik és díszek beszerzése", nap(12, "16:00"));
  await teendo(b, "Takarítás a buli után", nap(27, "10:00"));
  await kiadas(b, "Hangfal bérlés", 12000, 0, 5000);
  await kiadas(b, "Díszek", 8000, 4, 8000);
  await kiadas(b, "Jelmezverseny díja", 4000);
  await dal(b, 1, "Dancing Queen", "ABBA", 1, [1, 3, 4, 5]);
  await dal(b, 2, "Uptown Funk", "Mark Ronson", 2, [2, 6]);
}

async function keszites() {
  const email = (process.argv[2] || "").trim();
  if (!email) throw new Error("Add meg az e-mail-cimedet: npm run mintabuli -- a.te@emailed.hu");
  const [sorok] = await pool.query("SELECT felhasznalo_id FROM felhasznalo WHERE felhasznalo_email = ?", [email]);
  if (sorok.length === 0) throw new Error(`Nincs ilyen fiok: ${email}. Elobb regisztralj vele az oldalon.`);
  const hostId = sorok[0].felhasznalo_id;

  const [megvan] = await pool.query("SELECT buli_nev FROM buli WHERE felhasznalo_id = ? AND buli_nev IN (?)", [
    hostId, [LEZAJLOTT, KESOBBI]
  ]);
  const vanMar = (nev) => megvan.some((b) => b.buli_nev === nev);
  const vendegek = (await vendegIdk()).filter((id) => id !== hostId);

  for (const [nev, keszit] of [[LEZAJLOTT, lezajlottBuli], [KESOBBI, kesobbiBuli]]) {
    if (vanMar(nev)) {
      console.log(`- Mar megvan: ${nev} (ha ujat szeretnel, elobb torold az oldalon)`);
    } else {
      await keszit(hostId, vendegek);
      console.log(`- Elkeszult: ${nev}`);
    }
  }
  console.log("Frissitsd az oldalt (F5). Vendegkent is kiprobalhatod: anna@example.com / jelszo123");
}

keszites()
  .catch((hiba) => {
    console.error("HIBA:", hiba.code === "ECONNREFUSED" ? "nem fut a MySQL (XAMPP > MySQL > Start)" : hiba.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
