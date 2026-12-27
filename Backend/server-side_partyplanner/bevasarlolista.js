const pool = require("./db");
const { ajanlas } = require("./etelbecslo");

// ket tizedesre, negativ nelkul
function maradek(mennyiseg) {
  return Math.max(0, Math.round(mennyiseg * 100) / 100);
}

// a buli bevasarlolistaja: az ajanlott mennyisegek es ki mennyit vallalt beloluk
async function lista(buliId) {
  const { tetelek } = await ajanlas(buliId);

  const [vallalasok] = await pool.query(
    `SELECT v.bevasarlas_id, v.etel_ital_lehetoseg_id, v.tagok_id, v.bevasarlas_mennyiseg, v.bevasarlas_megvette,
            f.felhasznalo_id, f.felhasznalo_nev, f.felhasznalo_szin, f.felhasznalo_avatar
     FROM bevasarlas v
     JOIN etel_ital_lehetoseg l ON v.etel_ital_lehetoseg_id = l.etel_ital_lehetoseg_id
     JOIN tagok t ON v.tagok_id = t.tagok_id
     JOIN felhasznalo f ON t.felhasznalo_id = f.felhasznalo_id
     WHERE l.buli_id = ?
     ORDER BY v.bevasarlas_id`,
    [buliId]
  );

  return tetelek
    .map((t) => {
      const sajat = vallalasok
        .filter((v) => v.etel_ital_lehetoseg_id === t.etel_ital_lehetoseg_id)
        .map((v) => ({ ...v, bevasarlas_mennyiseg: Number(v.bevasarlas_mennyiseg) }));
      const vallalt = maradek(sajat.reduce((ossz, v) => ossz + v.bevasarlas_mennyiseg, 0));
      return {
        etel_ital_lehetoseg_id: t.etel_ital_lehetoseg_id,
        etel_ital_nev: t.etel_ital_nev,
        tipus: t.tipus,
        kivalasztva: t.kivalasztva,
        egyseg: t.egyseg,
        csoport: t.csoport,
        alkohol: t.alkohol,
        ajanlott_min: t.ajanlott_min,
        ajanlott_max: t.ajanlott_max,
        vallalt,
        hianyzik_min: maradek(t.ajanlott_min - vallalt),
        hianyzik_max: maradek(t.ajanlott_max - vallalt),
        vallalasok: sajat
      };
    })
    // csak az kerul ra, amit a szervezo kivalasztott (vagy amit valaki mar vallalt)
    .filter((t) => (t.kivalasztva && t.ajanlott_max > 0) || t.vallalasok.length > 0);
}

// a bevasarlas teendokent: az allapota a listabol jon, nincs kulon sora a teendok tablaban
async function bevasarlasTeendo(buliId) {
  const tetelek = (await lista(buliId)).filter((t) => t.ajanlott_max > 0);
  if (tetelek.length === 0) return null;

  const vallalt = tetelek.filter((t) => t.hianyzik_min === 0);
  const megvett = vallalt.filter((t) => t.vallalasok.every((v) => v.bevasarlas_megvette));

  return {
    teendo_id: 0,
    buli_id: Number(buliId),
    tagok_id: null,
    teendo_hatarido: null,
    teendo_statusz: megvett.length === tetelek.length ? 1 : 0,
    teendo_nev: "Bevásárlás",
    bevasarlas: { osszes: tetelek.length, vallalt: vallalt.length, megvett: megvett.length }
  };
}

module.exports = { lista, bevasarlasTeendo };
