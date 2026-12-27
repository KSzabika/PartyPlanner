// Azonos kulcsu kereseket egymas utan enged vegre (a kovetkezo megvarja, amig az elozo valaszolt).
// Kell, mert pl. dupla kattintasnal ket keres egyszerre nezne meg, hogy "van-e mar ilyen", es mindketto nemet kapna.
const utolso = new Map();

function sorban(kulcs) {
  return (req, res, next) => {
    const k = kulcs(req);
    const elozo = utolso.get(k) ?? Promise.resolve();
    const enyem = elozo.then(() => new Promise((kesz) => (res.closed ? kesz() : res.once("close", kesz))));

    utolso.set(k, enyem);
    enyem.then(() => {
      if (utolso.get(k) === enyem) utolso.delete(k);
    });
    elozo.then(() => next());
  };
}

// a csakTag utan: egy bulin belul egyszerre csak egy
const bulinkent = sorban((req) => `buli-${req.tag.buli_id}`);

module.exports = { sorban, bulinkent };
