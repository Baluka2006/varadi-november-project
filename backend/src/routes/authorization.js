const express = require("express");
const { eq } = require("drizzle-orm");
const db = require("../db/db");
const {
  users,
  roles,
  teachers,
  subjects,
  classrooms,
  lessons,
} = require("../db/schema");
const renderErrorHandler = require("../utilities/renderErrorHandler");

const router = express.Router();

router.get("/openClasses", async (req, res) => {
  try {
    const asd = await db
      .select({
        subjects: subjects.subject,
        teachers: teachers.name,
        lessons: lessons.start,
        lessons: lessons.end,
        classrooms: classrooms.name,
        lessons: lessons.participants,
  })
      .from(subjects)
      .innerJoin(lessons, eq(subjects.id, lessons.subject_id))
      .innerJoin(classrooms, eq(classrooms.id, lessons.classroom_id))
      .innerJoin(teachers, eq(teachers.id, lessons.teacher_id));

    return res.status(200).json(asd);
  } catch (err) {
    return renderErrorHandler(err, res);
  }
});

router.post("/lessons/:id/join", async (req, res) => {
  const {lessonId, userId } = +req.body.id;

  if (!userId) return res.status(401).json({ error: "Be kell jelentkezned." });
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

      if (!lesson) return res.status(404).json({ error: "Az óra nem található." });

      if (lesson.participants >= lesson.capacity) {
        return res.status(409).json({ error: "Az óra betelt, nincs szabad hely." });
      }

      const [existing] = await tx
        .select({ id: enrollments.id })
        .from(enrollments)
        .where(and(eq(enrollments.userId, userId), eq(enrollments.lessonId, lessonId)));

      if (existing) return res.status(409).json({ error: "Már jelentkeztél erre az órára." });

      await tx.insert(enrollments).values({ userId, lessonId });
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

router.get("/my-schedule", async (req, res) => {
  const userId = +req.body;
  if (!userId) return res.status(401).json({ error: "Be kell jelentkezned." });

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

module.exports = router;
