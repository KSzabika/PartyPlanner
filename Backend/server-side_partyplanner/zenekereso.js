// Zenekereses a Deezer nyilvanos API-javal.
// Ingyenes, nem kell hozza kulcs, regisztracio vagy elofizetes.
// Dokumentacio: https://developers.deezer.com/api/search

const DEEZER = "https://api.deezer.com";

async function deezerKeres(utvonal, szoveg) {
  const params = new URLSearchParams({ q: szoveg, limit: "8" });
  const valasz = await fetch(`${DEEZER}${utvonal}?${params}`);

  if (!valasz.ok) {
    const hiba = new Error(`Deezer keresesi hiba (${valasz.status}).`);
    hiba.status = 502;
    throw hiba;
  }

  const adat = await valasz.json();
  // a Deezer a hibat is 200-as valasszal kuldi, egy "error" mezoben
  if (adat.error) {
    const hiba = new Error(`Deezer keresesi hiba: ${adat.error.message || adat.error.type}`);
    hiba.status = 502;
    throw hiba;
  }
  return adat.data || [];
}

// Dalok es albumok keresese, egyseges formaban
async function kereses(szoveg) {
  const [dalTalalatok, albumTalalatok] = await Promise.all([
    deezerKeres("/search", szoveg),
    deezerKeres("/search/album", szoveg)
  ]);

  const dalok = dalTalalatok.map((d) => ({
    forras_id: String(d.id),
    dal_tipus: "track",
    dal_cim: d.title,
    dal_eloado: d.artist?.name || "",
    borito_url: d.album?.cover_medium || d.album?.cover_small || null,
    dal_url: d.link || null
  }));

  const albumok = albumTalalatok.map((a) => ({
    forras_id: String(a.id),
    dal_tipus: "album",
    dal_cim: a.title,
    dal_eloado: a.artist?.name || "",
    borito_url: a.cover_medium || a.cover_small || null,
    dal_url: a.link || null
  }));

  return { dalok, albumok };
}

module.exports = { kereses };
