const {
  mysqlTable,
  int,
  varchar,
  primaryKey,
  datetime,
  check,
  smallint,
} = require("drizzle-orm/mysql-core");

const { sql, relations } = require("drizzle-orm");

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
  name: varchar("name", { length: 255 }).notNull().unique(),
});

const subjects = mysqlTable("subjects", {
  id: int("id").primaryKey().autoincrement(),
  subject: varchar("subject", { length: 50 }).notNull().unique(),
});

const classrooms = mysqlTable("classrooms", {
  id: int("id").primaryKey().autoincrement(),
  name: varchar("name", { length: 255 }).notNull().unique(),
});

const lessons = mysqlTable(
  "lessons",
  {
    id: int("id").primaryKey().autoincrement(),
    start: datetime("start").notNull(),
    end: datetime("end").notNull(),
    capacity: smallint("capacity", { unsigned: true }).notNull(),
    participants: smallint("participants", { unsigned: true }).notNull().default(0),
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

const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
}));

const usersRelations = relations(users, ({ one, many }) => ({
  role: one(roles, {
    fields: [users.role_id],
    references: [roles.id],
  }),
  lessonApplications: many(lesson_application),
}));

const teachersRelations = relations(teachers, ({ many }) => ({
  lessons: many(lessons),
}));

const subjectsRelations = relations(subjects, ({ many }) => ({
  lessons: many(lessons),
}));

const classroomsRelations = relations(classrooms, ({ many }) => ({
  lessons: many(lessons),
}));

const lessonsRelations = relations(lessons, ({ one, many }) => ({
  classroom: one(classrooms, {
    fields: [lessons.classroom_id],
    references: [classrooms.id],
  }),
  teacher: one(teachers, {
    fields: [lessons.teacher_id],
    references: [teachers.id],
  }),
  subject: one(subjects, {
    fields: [lessons.subject_id],
    references: [subjects.id],
  }),
  lessonApplications: many(lesson_application),
}));

const lessonApplicationRelations = relations(
  lesson_application,
  ({ one }) => ({
    user: one(users, {
      fields: [lesson_application.user_id],
      references: [users.id],
    }),
    lesson: one(lessons, {
      fields: [lesson_application.lesson_id],
      references: [lessons.id],
    }),
  }),
);

module.exports = {
  roles,
  users,
  teachers,
  subjects,
  classrooms,
  lessons,
  lesson_application,
  rolesRelations,
  usersRelations,
  teachersRelations,
  subjectsRelations,
  classroomsRelations,
  lessonsRelations,
  lessonApplicationRelations,
};
