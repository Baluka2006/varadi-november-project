const express = require("express");
const { eq, and, asc, sql } = require("drizzle-orm");
const db = require("../db/db");
const { teachers, subjects, classrooms, lessons, lesson_application } = require("../db/schema");
const HttpError = require("../utilities/HttpError");
const renderErrorHandler = require("../utilities/renderErrorHandler");
const requireAuth = require("../utilities/requireAuth");

const router = express.Router();

const lessonFields = {
  lessonId: lessons.id,
  subject: subjects.subject,
  teacher: teachers.name,
  classroom: classrooms.name,
  start: lessons.start,
  end: lessons.end,
  participants: lessons.participants,
  capacity: lessons.capacity,
};

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, "Érvénytelen óra azonosító.");
  }
  return id;
};

router.get("/openClasses", requireAuth, async (req, res) => {
  try {
    const rows = await db
      .select(lessonFields)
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

router.get("/my-schedule", requireAuth, async (req, res) => {
  try {
    const rows = await db
      .select(lessonFields)
      .from(lesson_application)
      .innerJoin(lessons, eq(lessons.id, lesson_application.lesson_id))
      .innerJoin(subjects, eq(subjects.id, lessons.subject_id))
      .innerJoin(teachers, eq(teachers.id, lessons.teacher_id))
      .innerJoin(classrooms, eq(classrooms.id, lessons.classroom_id))
      .where(eq(lesson_application.user_id, req.user.id))
      .orderBy(asc(lessons.start));

    return res.status(200).json(rows);
  } catch (err) {
    return renderErrorHandler(err, res);
  }
});

router.post("/lessons/join/:id", requireAuth, async (req, res) => {
  try {
    const lessonId = parseId(req.params.id);
    const userId = req.user.id;

    await db.transaction(async (tx) => {
      
      const [lesson] = await tx.select().from(lessons).where(eq(lessons.id, lessonId)).for("update");

      if (!lesson) throw new HttpError(404, "Az óra nem található.");
      if (lesson.start <= new Date()) {
        throw new HttpError(400, "Már megkezdődött órára nem lehet jelentkezni.");
      }

      const [existing] = await tx
        .select()
        .from(lesson_application)
        .where(
          and(eq(lesson_application.user_id, userId), eq(lesson_application.lesson_id, lessonId)),
        );

      if (existing) throw new HttpError(409, "Már jelentkeztél erre az órára.");
      if (lesson.participants >= lesson.capacity) {
        throw new HttpError(409, "Az óra betelt, nincs szabad hely.");
      }

      await tx.insert(lesson_application).values({ user_id: userId, lesson_id: lessonId });
      await tx
        .update(lessons)
        .set({ participants: sql`${lessons.participants} + 1` })
        .where(eq(lessons.id, lessonId));
    });

    return res.status(201).json({ message: "Sikeres jelentkezés!" });
  } catch (err) {
    return renderErrorHandler(err, res);
  }
});

router.delete("/lessons/join/:id", requireAuth, async (req, res) => {
  try {
    const lessonId = parseId(req.params.id);
    const userId = req.user.id;

    await db.transaction(async (tx) => {
      const [lesson] = await tx.select().from(lessons).where(eq(lessons.id, lessonId)).for("update");

      if (!lesson) throw new HttpError(404, "Az óra nem található.");
      if (lesson.start <= new Date()) {
        throw new HttpError(400, "Már megkezdődött órát nem mondhatsz le.");
      }

      const [result] = await tx
        .delete(lesson_application)
        .where(
          and(eq(lesson_application.user_id, userId), eq(lesson_application.lesson_id, lessonId)),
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
    return renderErrorHandler(err, res);
  }
});

module.exports = router;
