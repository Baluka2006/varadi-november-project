const express = require("express");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const rateLimit = require("express-rate-limit");
const { eq, and, asc, sql } = require("drizzle-orm");
const db = require("../db/db");
const {
  users,
  roles,
  teachers,
  subjects,
  classrooms,
  lessons,
  lesson_application,
} = require("../db/schema");
const renderErrorHandler = require("../utilities/renderErrorHandler");
const requireAuth = require("../utilities/requireAuth");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  throw new Error("A JWT_SECRET környezeti változó nincs beállítva.");
}

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 8;
const DEFAULT_ROLE = "Diák";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: "Túl sok próbálkozás, próbáld újra később." },
});

function signToken(userId, role) {
  return jwt.sign({ userId, role }, JWT_SECRET, {
    expiresIn: "7d",
    algorithm: "HS256",
  });
}

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        error: "A név, az e-mail cím és a jelszó megadása kötelező.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const trimmedName = String(name).trim();
    const passwordStr = String(password);

    if (trimmedName.length === 0 || trimmedName.length > 255) {
      return res.status(400).json({ error: "Érvénytelen név." });
    }

    if (!EMAIL_REGEX.test(normalizedEmail) || normalizedEmail.length > 255) {
      return res.status(400).json({ error: "Érvénytelen e-mail cím." });
    }

    if (passwordStr.length < MIN_PASSWORD_LENGTH) {
      return res.status(400).json({
        error: `A jelszónak legalább ${MIN_PASSWORD_LENGTH} karakter hosszúnak kell lennie.`,
      });
    }

    if (Buffer.byteLength(passwordStr, "utf8") > 72) {
      return res.status(400).json({
        error: "A jelszó legfeljebb 72 bájt hosszú lehet.",
      });
    }

    const existingUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail));

    if (existingUsers.length > 0) {
      return res.status(409).json({
        error: "Ezzel az e-mail címmel már regisztráltak fiókot.",
      });
    }

    const [defaultRole] = await db
      .select({ id: roles.id, role: roles.role })
      .from(roles)
      .where(eq(roles.role, DEFAULT_ROLE));

    if (!defaultRole) {
      return res.status(500).json({
        error: `Hiányzik a '${DEFAULT_ROLE}' szerepkör az adatbázisból (futtasd a seed scriptet).`,
      });
    }

    const hashedPassword = await bcrypt.hash(passwordStr, SALT_ROUNDS);

    const [{ id: newUserId }] = await db
      .insert(users)
      .values({
        name: trimmedName,
        email: normalizedEmail,
        password: hashedPassword,
        role_id: defaultRole.id,
      })
      .$returningId();

    const token = signToken(newUserId, defaultRole.role);

    return res.status(201).json({
      message: "Sikeres regisztráció!",
      token,
      user: {
        id: newUserId,
        name: trimmedName,
        email: normalizedEmail,
        role: defaultRole.role,
      },
    });
  } catch (err) {
    const code = err.code ?? err.cause?.code;
    if (code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        error: "Ezzel az e-mail címmel már regisztráltak fiókot.",
      });
    }

    console.error("Regisztrációs hiba:", err);
    return res.status(500).json({
      error: "Váratlan szerverhiba történt a regisztráció során.",
    });
  }
});

router.post("/login", loginLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: "Az e-mail cím és a jelszó megadása kötelező.",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();

    const [foundUser] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        password: users.password,
        role: roles.role,
      })
      .from(users)
      .innerJoin(roles, eq(users.role_id, roles.id))
      .where(eq(users.email, normalizedEmail));

    if (!foundUser) {
      return res.status(401).json({ error: "Hibás e-mail cím vagy jelszó." });
    }

    const isPasswordValid = await bcrypt.compare(
      String(password),
      foundUser.password,
    );

    if (!isPasswordValid) {
      return res.status(401).json({ error: "Hibás e-mail cím vagy jelszó." });
    }

    const token = signToken(foundUser.id, foundUser.role);

    return res.status(200).json({
      message: "Sikeres bejelentkezés!",
      token,
      user: {
        id: foundUser.id,
        name: foundUser.name,
        email: foundUser.email,
        role: foundUser.role,
      },
    });
  } catch (err) {
    console.error("Bejelentkezési hiba:", err);
    return res.status(500).json({
      error: "Váratlan szerverhiba történt a bejelentkezés során.",
    });
  }
});

router.get("/openClasses", async (req, res) => {
  try {
    const rows = await db
      .select({
        lessonId: lessons.id,
        subject: subjects.subject,
        teacher: teachers.name,
        start: lessons.start,
        end: lessons.end,
        classroom: classrooms.name,
        participants: lessons.participants,
        capacity: classrooms.capacity,
        freeSpots: sql`${classrooms.capacity} - ${lessons.participants}`,
      })
      .from(lessons)
      .innerJoin(subjects, eq(subjects.id, lessons.subject_id))
      .innerJoin(classrooms, eq(classrooms.id, lessons.classroom_id))
      .innerJoin(teachers, eq(teachers.id, lessons.teacher_id))
      .orderBy(asc(lessons.start));

    return res.status(200).json(rows);
  } catch (err) {
    return renderErrorHandler(err, res);
  }
});

router.post("/lessons/join/:id", requireAuth, async (req, res) => {
  const lessonId = Number(req.params.id);
  const userId = req.user.id;

  if (!Number.isInteger(lessonId)) {
    return res.status(400).json({ error: "Érvénytelen óra azonosító." });
  }

  try {
    await db.transaction(async (tx) => {
      const [lesson] = await tx
        .select({
          id: lessons.id,
          participants: lessons.participants,
          capacity: classrooms.capacity,
        })
        .from(lessons)
        .innerJoin(classrooms, eq(classrooms.id, lessons.classroom_id))
        .where(eq(lessons.id, lessonId))
        .for("update");

      if (!lesson) throw new HttpError(404, "Az óra nem található.");

      if (lesson.participants >= lesson.capacity) {
        throw new HttpError(409, "Az óra betelt, nincs szabad hely.");
      }

      const [existing] = await tx
        .select({ user_id: lesson_application.user_id })
        .from(lesson_application)
        .where(
          and(
            eq(lesson_application.user_id, userId),
            eq(lesson_application.lesson_id, lessonId),
          ),
        );

      if (existing) {
        throw new HttpError(409, "Már jelentkeztél erre az órára.");
      }

      await tx
        .insert(lesson_application)
        .values({ user_id: userId, lesson_id: lessonId });

      await tx
        .update(lessons)
        .set({ participants: sql`${lessons.participants} + 1` })
        .where(eq(lessons.id, lessonId));
    });

    return res.status(201).json({ message: "Sikeres jelentkezés!" });
  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message });
    }
    return renderErrorHandler(err, res);
  }
});

router.get("/my-schedule", requireAuth, async (req, res) => {
  const userId = req.user.id;

  try {
    const rows = await db
      .select({
        lessonId: lessons.id,
        subject: subjects.subject,
        teacher: teachers.name,
        classroom: classrooms.name,
        start: lessons.start,
        end: lessons.end,
      })
      .from(lesson_application)
      .innerJoin(lessons, eq(lessons.id, lesson_application.lesson_id))
      .innerJoin(subjects, eq(subjects.id, lessons.subject_id))
      .innerJoin(teachers, eq(teachers.id, lessons.teacher_id))
      .innerJoin(classrooms, eq(classrooms.id, lessons.classroom_id))
      .where(eq(lesson_application.user_id, userId))
      .orderBy(asc(lessons.start));

    return res.status(200).json(rows);
  } catch (err) {
    return renderErrorHandler(err, res);
  }
});

router.delete("/lessons/join/:id", requireAuth, async (req, res) => {
  const lessonId = Number(req.params.id);
  const userId = req.user.id;

  if (!Number.isInteger(lessonId)) {
    return res.status(400).json({ error: "Érvénytelen óra azonosító." });
  }

  try {
    await db.transaction(async (tx) => {
      const [lesson] = await tx
        .select({ id: lessons.id, start: lessons.start })
        .from(lessons)
        .where(eq(lessons.id, lessonId))
        .for("update");

      if (!lesson) throw new HttpError(404, "Az óra nem található.");

      if (new Date(lesson.start) <= new Date()) {
        throw new HttpError(400, "Már megkezdődött órát nem mondhatsz le.");
      }

      const [result] = await tx
        .delete(lesson_application)
        .where(
          and(
            eq(lesson_application.user_id, userId),
            eq(lesson_application.lesson_id, lessonId),
          ),
        );

      if (result.affectedRows === 0) {
        throw new HttpError(404, "Nem vagy jelentkezve erre az órára.");
      }

      await tx
        .update(lessons)
        .set({ participants: sql`${lessons.participants} - 1` })
        .where(eq(lessons.id, lessonId));
    });

    return res.status(200).json({ message: "A jelentkezésed törölve lett." });
  } catch (err) {
    if (err instanceof HttpError) {
      return res.status(err.status).json({ error: err.message });
    }
    return renderErrorHandler(err, res);
  }
});

module.exports = router;
