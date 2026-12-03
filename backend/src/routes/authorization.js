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

module.exports = router;
