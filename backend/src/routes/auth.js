const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { eq } = require("drizzle-orm");
const db = require("../db/db");
const { users, roles } = require("../db/schema");
const HttpError = require("../utilities/HttpError");
const renderErrorHandler = require("../utilities/renderErrorHandler");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("A JWT_SECRET környezeti változó nincs beállítva.");
}

const DEFAULT_ROLE = "Diák";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TAKEN = "Ezzel az e-mail címmel már regisztráltak fiókot.";

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true, 
  message: { error: "Túl sok próbálkozás, próbáld újra később." },
});

const signToken = (userId, role) =>
  jwt.sign({ userId, role }, JWT_SECRET, { expiresIn: "7d", algorithm: "HS256" });

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || !email || !password) {
      throw new HttpError(400, "A név, az e-mail cím és a jelszó megadása kötelező.");
    }

    const trimmedName = String(name).trim();
    const normalizedEmail = String(email).trim().toLowerCase();
    const passwordStr = String(password);

    if (!trimmedName || trimmedName.length > 255) {
      throw new HttpError(400, "Érvénytelen név.");
    }
    if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 255) {
      throw new HttpError(400, "Érvénytelen e-mail cím.");
    }
    if (passwordStr.length < 8) {
      throw new HttpError(400, "A jelszónak legalább 8 karakter hosszúnak kell lennie.");
    }
    if (Buffer.byteLength(passwordStr, "utf8") > 72) {
      throw new HttpError(400, "A jelszó legfeljebb 72 bájt hosszú lehet.");
    }

    const [existing] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail));
    if (existing) throw new HttpError(409, TAKEN);

    const [defaultRole] = await db.select().from(roles).where(eq(roles.role, DEFAULT_ROLE));
    if (!defaultRole) {
      throw new HttpError(500, `Hiányzik a '${DEFAULT_ROLE}' szerepkör (futtasd a seed scriptet).`);
    }

    const [{ id }] = await db
      .insert(users)
      .values({
        name: trimmedName,
        email: normalizedEmail,
        password: await bcrypt.hash(passwordStr, 10),
        role_id: defaultRole.id,
      })
      .$returningId();

    return res.status(201).json({
      message: "Sikeres regisztráció!",
      token: signToken(id, defaultRole.role),
      user: { id, name: trimmedName, email: normalizedEmail, role: defaultRole.role },
    });
  } catch (err) {
    if ((err.code ?? err.cause?.code) === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: TAKEN });
    }
    return renderErrorHandler(err, res);
  }
});

router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body ?? {};

    if (!email || !password) {
      throw new HttpError(400, "Az e-mail cím és a jelszó megadása kötelező.");
    }

    const [user] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        password: users.password,
        role: roles.role,
      })
      .from(users)
      .innerJoin(roles, eq(users.role_id, roles.id))
      .where(eq(users.email, String(email).trim().toLowerCase()));

    if (!user || !(await bcrypt.compare(String(password), user.password))) {
      throw new HttpError(401, "Hibás e-mail cím vagy jelszó.");
    }

    const { password: _, ...safeUser } = user;

    return res.status(200).json({
      message: "Sikeres bejelentkezés!",
      token: signToken(user.id, user.role),
      user: safeUser,
    });
  } catch (err) {
    return renderErrorHandler(err, res);
  }
});

module.exports = router;
