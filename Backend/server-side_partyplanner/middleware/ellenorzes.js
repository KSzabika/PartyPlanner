const { body, validationResult } = require("express-validator");

// Beerkezo adatok ellenorzese. Hasznalat: router.post("/", ellenoriz(szoveg("nev", 100), ...), async (req, res) => ...
// Hibas adatnal 422-t valaszol, es a vegpont mar le sem fut.
function ellenoriz(...szabalyok) {
  return [
    ...szabalyok,
    (req, res, next) => {
      const hibak = validationResult(req);
      if (!hibak.isEmpty()) {
        return res.status(422).json({ error: hibak.array()[0].msg, errors: hibak.array() });
      }
      next();
    }
  ];
}

// ---------- Gyakori szabalyok ----------

// kotelezo szoveg, a szelen levo szokozok nelkul
const szoveg = (mezo, max, min = 1) =>
  body(mezo)
    .isString()
    .withMessage(`A(z) ${mezo} mezo kotelezo!`)
    .bail()
    .trim()
    .isLength({ min, max })
    .withMessage(`A(z) ${mezo} ${min}-${max} karakter legyen.`);

const nemKotelezoSzoveg = (mezo, max) =>
  body(mezo)
    .optional({ values: "falsy" })
    .isString()
    .trim()
    .isLength({ max })
    .withMessage(`A(z) ${mezo} legfeljebb ${max} karakter lehet.`);

const egesz = (mezo, min, max) =>
  body(mezo).isInt({ min, max }).withMessage(`A(z) ${mezo} ${min} es ${max} kozotti egesz szam legyen.`).toInt();

const azonosito = (mezo) => body(mezo).isInt({ min: 1 }).withMessage(`A(z) ${mezo} mezo kotelezo!`);

// ures is lehet (null: senki)
const nemKotelezoAzonosito = (mezo) =>
  body(mezo).optional({ values: "null" }).isInt({ min: 1 }).withMessage(`Ervenytelen ${mezo}.`);

// 0 vagy 1 (true / false is jo)
const igenNem = (mezo) =>
  body(mezo).isIn([0, 1, true, false]).withMessage(`A(z) ${mezo} mezo 0 vagy 1 lehet.`);

const valasztek = (mezo, ertekek) =>
  body(mezo).isIn(ertekek).withMessage(`A(z) ${mezo} csak ez lehet: ${ertekek.join(", ")}.`);

// ---------- Datumok ----------

// a mai nap EEEE-HH-NN alakban, a szerver idozonaja szerint
function ma() {
  const d = new Date();
  const ketto = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${ketto(d.getMonth() + 1)}-${ketto(d.getDate())}`;
}

const datum = (mezo) =>
  body(mezo)
    .isDate({ format: "YYYY-MM-DD", strictMode: true, delimiters: ["-"] })
    .withMessage(`Ervenytelen datum: ${mezo}.`)
    .bail();

const maiVagyKesobbi = (mezo) =>
  datum(mezo)
    .custom((ertek) => ertek >= ma())
    .withMessage("A buli napja nem lehet a multban.");

const multbeli = (mezo) =>
  datum(mezo)
    .custom((ertek) => ertek < ma() && ertek > "1900-01-01")
    .withMessage("Ervenytelen szuletesi datum.");

module.exports = {
  ellenoriz, szoveg, nemKotelezoSzoveg, egesz, azonosito, nemKotelezoAzonosito, igenNem, valasztek, maiVagyKesobbi, multbeli
};
