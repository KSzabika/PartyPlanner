const express = require("express");
const router = express.Router();
const { ajanlas, ajanlasMentes } = require("../etelbecslo");
const { urlbol, csakTag } = require("../middleware/jogosultsag");

// mennyi etel es ital kell a bulira
router.get("/buli/:buliId", csakTag(urlbol("buliId")), async (req, res) => {
  try {
    // a buli elott utoljara mutatott ajanlast megorizzuk a kerdoivhez
    await ajanlasMentes(req.params.buliId);
    res.json(await ajanlas(req.params.buliId));
  } catch (hiba) {
    console.error(hiba);
    res.status(500).json({ error: "Szerverhiba az ajanlas kiszamolasakor." });
  }
});

module.exports = router;
