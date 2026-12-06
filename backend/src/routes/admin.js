const express = require("express");
const { eq, and, lt, gt, asc, sql } = require("drizzle-orm");
const db = require("../db/db");
const { teachers, subjects, classrooms, lessons } = require("../db/schema");
const HttpError = require("../utilities/HttpError");
const renderErrorHandler = require("../utilities/renderErrorHandler");
const requireAuth = require("../utilities/requireAuth");
const requireAdmin = require("../utilities/requireAdmin");

const router = express.Router();


async function findOrCreate(table, column, key, value) {
  await db
    .insert(table)
    .values({ [key]: value })
    .onDuplicateKeyUpdate({ set: { [key]: sql`${column}` } });

  const [row] = await db.select({ id: table.id }).from(table).where(eq(column, value));
  return row.id;
}

const text = (value, label, max) => {
  const result = typeof value === "string" ? value.trim() : "";
  if (!result || result.length > max) {
    throw new HttpError(400, `${label}: kötelező, legfeljebb ${max} karakter.`);
  }
  return result;
};


router.get("/options", requireAuth, requireAdmin, async (req, res) => {
  try {
    const [subjectRows, teacherRows, classroomRows] = await Promise.all([
      db.select().from(subjects).orderBy(asc(subjects.subject)),
      db.select().from(teachers).orderBy(asc(teachers.name)),
      db.select().from(classrooms).orderBy(asc(classrooms.name)),
    ]);

    return res.json({
      subjects: subjectRows.map((r) => r.subject),
      teachers: teacherRows.map((r) => r.name),
      classrooms: classroomRows.map((r) => r.name),
    });
  } catch (err) {
    return renderErrorHandler(err, res);
  }
});

router.post("/lessons", requireAuth, requireAdmin, async (req, res) => {
  try {
    const body = req.body ?? {};
    const subject = text(body.subject, "Tantárgy", 50);
    const teacher = text(body.teacher, "Tanár", 255);
    const classroom = text(body.classroom, "Terem", 255);
    const capacity = Number(body.capacity);
    const start = new Date(body.start);
    const end = new Date(body.end);

    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 65535) {
      throw new HttpError(400, "A kapacitás 1 és 65535 közötti egész szám legyen.");
    }
    if (!body.start || !body.end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      throw new HttpError(400, "Érvénytelen időpont.");
    }
    if (start >= end) {
      throw new HttpError(400, "A befejezés legyen későbbi, mint a kezdés.");
    }
    if (start <= new Date()) {
      throw new HttpError(400, "Múltbeli időpontra nem hirdethető óra.");
    }

    const subjectId = await findOrCreate(subjects, subjects.subject, "subject", subject);
    const teacherId = await findOrCreate(teachers, teachers.name, "name", teacher);
    const classroomId = await findOrCreate(classrooms, classrooms.name, "name", classroom);

    await db.transaction(async (tx) => {
      
      await tx.select().from(classrooms).where(eq(classrooms.id, classroomId)).for("update");

      
      const [conflict] = await tx
        .select({ id: lessons.id })
        .from(lessons)
        .where(
          and(
            eq(lessons.classroom_id, classroomId),
            lt(lessons.start, end),
            gt(lessons.end, start),
          ),
        )
        .limit(1)
        .for("update");

      if (conflict) {
        throw new HttpError(409, `Teremütközés: a(z) ${classroom} teremben ekkor már van óra.`);
      }

      await tx.insert(lessons).values({
        start,
        end,
        capacity,
        classroom_id: classroomId,
        teacher_id: teacherId,
        subject_id: subjectId,
      });
    });

    return res.status(201).json({ message: "Az óra létrejött." });
  } catch (err) {
    return renderErrorHandler(err, res);
  }
});

router.delete("/lessons/:id", requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) throw new HttpError(400, "Érvénytelen óra azonosító.");

    
    const [result] = await db.delete(lessons).where(eq(lessons.id, id));
    if (result.affectedRows === 0) throw new HttpError(404, "Az óra nem található.");

    return res.json({ message: "Az óra és a hozzá tartozó jelentkezések törölve." });
  } catch (err) {
    return renderErrorHandler(err, res);
  }
});

module.exports = router;
