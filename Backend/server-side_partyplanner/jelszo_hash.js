// Egyszer kell lefuttatni (npm run jelszavak): a regi, olvashato jelszavakat bcrypt hash-re csereli.
// Tobbszor is futtathato, a mar atalakitott jelszavakhoz nem nyul.
const bcrypt = require("bcryptjs");
const pool = require("./db");

async function atalakit() {
  const [sorok] = await pool.query("SELECT felhasznalo_id, felhasznalo_jelszo FROM felhasznalo");
  let db = 0;
  for (const f of sorok) {
    if (!f.felhasznalo_jelszo || /^\$2[aby]\$\d\d\$/.test(f.felhasznalo_jelszo)) continue;
    const hash = await bcrypt.hash(f.felhasznalo_jelszo, 10);
    await pool.query("UPDATE felhasznalo SET felhasznalo_jelszo = ? WHERE felhasznalo_id = ?", [hash, f.felhasznalo_id]);
    db++;
  }
  console.log(`${db} jelszo atalakitva, ${sorok.length - db} mar rendben volt.`);
}

atalakit()
  .catch((hiba) => {
    console.error("Nem sikerult:", hiba.message);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
