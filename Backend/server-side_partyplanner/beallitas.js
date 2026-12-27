// Elokeszites inditas elott (az inditas.bat hivja, de kezzel is futtathato: npm run beallitas)
// 1. .env letrehozasa, ha nincs   2. adatbazis letrehozasa vagy frissitese   3. jelszavak hash-elese
// Tobbszor is futtathato: ami mar kesz, ahhoz nem nyul.
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const itt = (nev) => path.join(__dirname, nev);

function envKeszites() {
  if (!fs.existsSync(itt(".env"))) {
    fs.copyFileSync(itt(".env.minta"), itt(".env"));
    console.log("- .env letrehozva");
  }
  let env = fs.readFileSync(itt(".env"), "utf8");
  const titok = env.match(/^JWT_SECRET=(.*)$/m)?.[1].trim() ?? "";
  if (titok.length < 32) {
    const uj = `JWT_SECRET=${crypto.randomBytes(32).toString("hex")}`;
    env = /^JWT_SECRET=.*$/m.test(env) ? env.replace(/^JWT_SECRET=.*$/m, uj) : `${env.trimEnd()}\n${uj}\n`;
    fs.writeFileSync(itt(".env"), env);
    console.log("- JWT_SECRET beallitva");
  }
}

// A MySQL az inditas utan par masodpercig meg nem valaszol
async function kapcsolodas(mysql, beallitasok) {
  for (let i = 1; ; i++) {
    try {
      return await mysql.createConnection(beallitasok);
    } catch (hiba) {
      if (hiba.code !== "ECONNREFUSED" || i === 15) throw hiba;
      if (i === 1) console.log("- Varok az adatbazis-szerverre...");
      await new Promise((kesz) => setTimeout(kesz, 2000));
    }
  }
}

async function oszlopLetezik(db, nev, tabla, oszlop) {
  const [sorok] = await db.query(
    "SELECT 1 FROM information_schema.columns WHERE table_schema = ? AND table_name = ? AND column_name = ?",
    [nev, tabla, oszlop]
  );
  return sorok.length > 0;
}

// Van-e barmi az adatbazis.sql tablai es oszlopai kozul, ami itt meg hianyzik?
async function hianyzik(db, nev) {
  const [sorok] = await db.query(
    "SELECT table_name AS tabla, column_name AS oszlop FROM information_schema.columns WHERE table_schema = ?",
    [nev]
  );
  const megvan = new Set(sorok.map((s) => `${s.tabla}.${s.oszlop}`.toLowerCase()));
  const sql = fs.readFileSync(itt("adatbazis.sql"), "utf8");
  const kell = [];
  for (const [, tabla, torzs] of sql.matchAll(/^CREATE TABLE (?:IF NOT EXISTS )?`(\w+)` \(([\s\S]*?)^\)/gm)) {
    for (const [, oszlop] of torzs.matchAll(/^\s+`(\w+)`/gm)) kell.push(`${tabla}.${oszlop}`);
  }
  for (const [, tabla, torzs] of sql.matchAll(/^ALTER TABLE `(\w+)`\s+(ADD COLUMN[\s\S]*?);/gm)) {
    for (const [, oszlop] of torzs.matchAll(/ADD COLUMN IF NOT EXISTS `(\w+)`/g)) kell.push(`${tabla}.${oszlop}`);
  }
  return kell.filter((k) => !megvan.has(k.toLowerCase()));
}

// SQL fajl futtatasa. Az "ADD COLUMN IF NOT EXISTS"-et csak a MariaDB ismeri,
// ezert mi nezzuk meg, melyik oszlop hianyzik: igy MySQL-lel is mukodik.
async function sqlFajl(db, nev, fajl) {
  const sql = fs
    .readFileSync(itt(fajl), "utf8")
    .replace(/^CREATE DATABASE.*;$/m, "")
    .replace(/^USE .*;$/m, "");

  const reszek = sql.split(/^(ALTER TABLE `\w+`\s+ADD COLUMN IF NOT EXISTS[\s\S]*?;)$/m);
  for (const resz of reszek) {
    const tabla = resz.match(/^ALTER TABLE `(\w+)`\s+ADD COLUMN IF NOT EXISTS/)?.[1];
    if (!tabla) {
      if (resz.trim()) await db.query(resz);
      continue;
    }
    for (const [, oszlop, tipus] of resz.matchAll(/ADD COLUMN IF NOT EXISTS `(\w+)` ([^\n]*?)[,;]$/gm)) {
      if (!(await oszlopLetezik(db, nev, tabla, oszlop))) {
        await db.query(`ALTER TABLE \`${tabla}\` ADD COLUMN \`${oszlop}\` ${tipus}`);
      }
    }
  }
}

// Biztonsagi mentes a valtoztatas elott (a mentes mappa nem kerul fel Gitre)
async function mentes(db, mysql, tablak) {
  let ki = "SET FOREIGN_KEY_CHECKS=0;\n";
  for (const t of tablak) {
    const [[{ "Create Table": letrehozas }]] = await db.query("SHOW CREATE TABLE ??", [t]);
    ki += `\nDROP TABLE IF EXISTS \`${t}\`;\n${letrehozas};\n`;
    const [sorok] = await db.query({ sql: "SELECT * FROM ??", values: [t], rowsAsArray: true, dateStrings: true });
    for (const sor of sorok) ki += mysql.format("INSERT INTO ?? VALUES (?);\n", [t, sor]);
  }
  ki += "SET FOREIGN_KEY_CHECKS=1;\n";
  fs.mkdirSync(itt("mentes"), { recursive: true });
  const nev = `partyplanner_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.sql`;
  fs.writeFileSync(itt(path.join("mentes", nev)), ki);
  console.log(`- Biztonsagi mentes: Backend/server-side_partyplanner/mentes/${nev}`);
}

// Az Angular 22 hivatalosan ezeket a Node.js verziokat tamogatja (regebbinel csak szolunk, nem allunk meg)
function nodeVerzio() {
  const [fo, al, javitas] = process.versions.node.split(".").map(Number);
  const jo = (fo === 22 && (al > 22 || (al === 22 && javitas >= 3))) || (fo === 24 && al >= 15) || fo >= 26;
  if (!jo) {
    console.log(`- Megjegyzes: a Node.js ${process.versions.node} kicsit regi az Angularhoz, erdemes frissiteni: https://nodejs.org`);
  }
}

async function beallitas() {
  nodeVerzio();
  envKeszites();
  require("dotenv").config({ path: itt(".env"), quiet: true });
  const mysql = require("mysql2/promise");
  const bcrypt = require("bcryptjs");
  const nev = process.env.DB_NAME || "partyplanner";

  const db = await kapcsolodas(mysql, {
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true
  });

  try {
    await db.query("CREATE DATABASE IF NOT EXISTS ?? DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci", [nev]);
    await db.query("USE ??", [nev]);
    const [sorok] = await db.query("SELECT table_name AS nev FROM information_schema.tables WHERE table_schema = ?", [nev]);
    const tablak = sorok.map((s) => s.nev);

    if (tablak.length === 0) {
      await sqlFajl(db, nev, "adatbazis.sql");
      console.log("- Adatbazis letrehozva a mintaadatokkal (pl. anna@example.com / jelszo123)");
      return;
    }

    const [regiek] = await db.query(
      "SELECT felhasznalo_id, felhasznalo_jelszo FROM felhasznalo WHERE felhasznalo_jelszo NOT LIKE '$2%'"
    );
    if (regiek.length === 0 && (await hianyzik(db, nev)).length === 0) {
      console.log("- Az adatbazis mar naprakesz");
      return;
    }

    await mentes(db, mysql, tablak);
    for (const fajl of ["alap_frissites.sql", "playlist_dalok.sql", "etel_ajanlo.sql", "kerdoiv.sql", "etel_adagok.sql"]) await sqlFajl(db, nev, fajl);
    for (const f of regiek) {
      const hash = await bcrypt.hash(f.felhasznalo_jelszo, 10);
      await db.query("UPDATE felhasznalo SET felhasznalo_jelszo = ? WHERE felhasznalo_id = ?", [hash, f.felhasznalo_id]);
    }
    const maradt = await hianyzik(db, nev);
    if (maradt.length > 0) throw new Error(`Ezek meg mindig hianyoznak az adatbazisbol: ${maradt.join(", ")}`);
    console.log(`- Adatbazis frissitve, a meglevo adatok megmaradtak (${regiek.length} jelszo hash-elve)`);
  } finally {
    await db.end();
  }
}

beallitas().catch((hiba) => {
  console.error("\nHIBA:", hiba.message || hiba.code);
  if (hiba.code === "ECONNREFUSED") console.error("Nem fut a MySQL. Inditsd el a XAMPP-ban (MySQL > Start), es probald ujra.");
  if (hiba.code === "ER_ACCESS_DENIED_ERROR") console.error("Rossz DB_USER vagy DB_PASSWORD a Backend/server-side_partyplanner/.env fajlban.");
  process.exitCode = 1;
});
