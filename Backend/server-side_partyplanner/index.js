require("dotenv").config();

const express = require("express");
const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

// alairokulcs nelkul nem indulunk el: a tokeneket barki hamisithatna
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("Hianyzik (vagy tul rovid) a JWT_SECRET a .env fajlbol. Minta: .env.minta");
  process.exit(1);
}

const vedett = require("./middleware/vedett");

const felhasznalokRoute = require("./routes/felhasznalok");
const buliRoute = require("./routes/buli");
const tagokRoute = require("./routes/tagok");
const teendokRoute = require("./routes/teendok");
const penzugyekRoute = require("./routes/penzugyek");
const etelitalRoute = require("./routes/etelital");
const zeneRoute = require("./routes/zene");
const naploRoute = require("./routes/naplo");
const playlistRoute = require("./routes/playlist");
const ajanloRoute = require("./routes/ajanlo");
const bevasarlasRoute = require("./routes/bevasarlas");
const kerdoivRoute = require("./routes/kerdoiv");

// a regisztracion es a belepesen kivul mindenhez bejelentkezes kell
app.use("/api/felhasznalok", felhasznalokRoute);
app.use("/api/buli", vedett, buliRoute);
app.use("/api/tagok", vedett, tagokRoute);
app.use("/api/teendok", vedett, teendokRoute);
app.use("/api/penzugyek", vedett, penzugyekRoute);
app.use("/api/etelital", vedett, etelitalRoute);
app.use("/api/zene", vedett, zeneRoute);
app.use("/api/naplo", vedett, naploRoute);
app.use("/api/playlist", vedett, playlistRoute);
app.use("/api/ajanlo", vedett, ajanloRoute);
app.use("/api/bevasarlas", vedett, bevasarlasRoute);
app.use("/api/kerdoiv", vedett, kerdoivRoute);

app.use((req, res) => {
  res.status(404).json({ error: "A keresett végpont nem létezik." });
});

// Hibakezelo: az Express 5 az async utvonalak hibait is ide tovabbitja
app.use((hiba, req, res, next) => {
  if (hiba.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Hibas JSON a keres torzseben." });
  }
  console.error(hiba);
  res.status(500).json({ error: "Szerverhiba." });
});

app.listen(PORT, () => {
  console.log(`A PartyPlanner szerver fut a http://localhost:${PORT} cimen`);
});
