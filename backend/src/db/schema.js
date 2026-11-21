const {
  mysqlTable,
  int,
  varchar,
  primaryKey,
  datetime,
  check,
  smallint,
} = require("drizzle-orm/mysql-core");

const { sql } = require("drizzle-orm");

const roles = mysqlTable("roles", {
  id: int("id").primaryKey().autoincrement(),
  role: varchar("role", { length: 255 }).notNull().unique(),
});

const users = mysqlTable("users", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  password: varchar("password", { length: 60 }).notNull(),
  role_id: int("role_id")
    .notNull()
    .references(() => roles.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
});

const teachers = mysqlTable("teachers", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull(),
});

const subjects = mysqlTable("subjects", {
  id: int("id").primaryKey().autoincrement(),
  subject: varchar("subject", { length: 50 }).notNull().unique(),
});

const classrooms = mysqlTable("classrooms", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull(),
  capacity: smallint("capacity", {unsigned: true}).notNull(),
});

const lessons = mysqlTable(
  "lessons",
  {
    id: int("id").primaryKey().autoincrement(),
    start: datetime("start").notNull(),
    end: datetime("end").notNull(),
    participants: smallint("participants", {unsigned: true}).notNull(),
    classroom_id: int("classroom_id")
      .notNull()
      .references(() => classrooms.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    teacher_id: int("teacher_id")
      .notNull()
      .references(() => teachers.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
    subject_id: int("subject_id")
      .notNull()
      .references(() => subjects.id, {
        onDelete: "restrict",
        onUpdate: "cascade",
      }),
  },
  (lesson) => [check("chk_lessons_start_before_end", sql`${lesson.start} < ${lesson.end}`)],
);

const lesson_application = mysqlTable(
  "lesson_application",
  {
    user_id: int("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
    lesson_id: int("lesson_id")
      .notNull()
      .references(() => lessons.id, {
        onDelete: "cascade",
        onUpdate: "cascade",
      }),
  },
  (lesson_application) => [
    primaryKey({
      columns: [lesson_application.user_id, lesson_application.lesson_id],
    }),
  ],
);

module.exports = {
  roles,
  users,
  teachers,
  subjects,
  classrooms,
  lessons,
  lesson_application,
};
