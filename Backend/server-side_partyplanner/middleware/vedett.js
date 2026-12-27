const jwt = require("jsonwebtoken");

// Csak bejelentkezett felhasznalot enged tovabb.
// A frontend a tokent igy kuldi: Authorization: Bearer <token>
function vedett(req, res, next) {
  const fejlec = req.headers.authorization || "";
  const [tipus, token] = fejlec.split(" ");

  if (tipus !== "Bearer" || !token) {
    return res.status(401).json({ error: "Hianyzo token. Jelentkezz be!" });
  }

  try {
    const adat = jwt.verify(token, process.env.JWT_SECRET);
    req.felhasznaloId = adat.id; // a tovabbi utvonalak innen tudjak, ki kerdez
    next();
  } catch {
    return res.status(401).json({ error: "Ervenytelen vagy lejart token." });
  }
}

module.exports = vedett;
