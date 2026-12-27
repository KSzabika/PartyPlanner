// A mintafiokok (anna, bela, csilla, daniel, eva @example.com) hozzaadasa egy bulihoz:
//   npm run vendegek -- MEGHIVOKOD
// Aki mar tag, ahhoz nem nyul. Jelszavuk: jelszo123
require("dotenv").config({ quiet: true });
const pool = require("./db");

// statusz: 1 = jon, 2 = talan, null = meg nem valaszolt; szavazat: hanyadik etelre es italra szavaz (0 = az elso)
const VENDEGEK = [
  { email: "anna@example.com", statusz: 1, etel: [0], ital: [0] },
  { email: "bela@example.com", statusz: 1, etel: [0, 1], ital: [0] },
  { email: "csilla@example.com", statusz: 1, etel: [1], ital: [] },
  { email: "daniel@example.com", statusz: 2, etel: [0], ital: [0] },
  { email: "eva@example.com", statusz: null, etel: [], ital: [] }
];

async function hozzaadas() {
  const kod = (process.argv[2] || "").trim();
  if (!kod) throw new Error("Add meg a meghivokodot: npm run vendegek -- MEGHIVOKOD");
  const [bulik] = await pool.query("SELECT buli_id, buli_nev FROM buli WHERE meghivo_kod = ?", [kod]);
  if (bulik.length === 0) throw new Error(`Nincs buli ezzel a koddal: ${kod}`);
  const { buli_id, buli_nev } = bulik[0];

  const [lehetosegek] = await pool.query(
    `SELECT l.etel_ital_lehetoseg_id AS id, LOWER(e.etel_ital_tipus) AS tipus
     FROM etel_ital_lehetoseg l JOIN etel_ital e ON l.etel_ital_id = e.etel_ital_id
     WHERE l.buli_id = ? ORDER BY l.etel_ital_lehetoseg_id`,
    [buli_id]
  );
  const italok = lehetosegek.filter((l) => l.tipus === "ital");
  const etelek = lehetosegek.filter((l) => l.tipus !== "ital");

  console.log(`Buli: ${buli_nev}`);
  for (const v of VENDEGEK) {
    const [[f]] = await pool.query("SELECT felhasznalo_id, felhasznalo_nev FROM felhasznalo WHERE felhasznalo_email = ?", [v.email]);
    if (!f) {
      console.log(`- Nincs ilyen fiok: ${v.email}`);
      continue;
    }
    const [mar] = await pool.query("SELECT 1 FROM tagok WHERE buli_id = ? AND felhasznalo_id = ?", [buli_id, f.felhasznalo_id]);
    if (mar.length > 0) {
      console.log(`- Mar tag: ${f.felhasznalo_nev}`);
      continue;
    }
    const [tag] = await pool.query(
      "INSERT INTO tagok (buli_id, felhasznalo_id, tagok_szervezo, tagok_statusz) VALUES (?, ?, 0, ?)",
      [buli_id, f.felhasznalo_id, v.statusz]
    );
    const mire = [...v.etel.map((i) => etelek[i]), ...v.ital.map((i) => italok[i])].filter(Boolean);
    for (const l of mire) {
      await pool.query(
        "INSERT INTO etel_ital_szavazat (etel_ital_lehetoseg_id, tagok_id, etel_ital_szavazat) VALUES (?, ?, 1)",
        [l.id, tag.insertId]
      );
    }
    console.log(`- Hozzaadva: ${f.felhasznalo_nev} (${v.email} / jelszo123)`);
  }
  console.log("Frissitsd az oldalt (F5).");
}

hozzaadas()
  .catch((hiba) => {
    console.error("HIBA:", hiba.code === "ECONNREFUSED" ? "nem fut a MySQL (XAMPP > MySQL > Start)" : hiba.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
