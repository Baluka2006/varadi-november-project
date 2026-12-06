const bcrypt = require("bcrypt");
const { sql } = require("drizzle-orm");
const db = require("./db"); 
const { roles, users, classrooms } = require("./schema");

async function seed() {
  const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || "";

  if (!email || password.length < 8) {
    throw new Error("Add meg az ADMIN_EMAIL és ADMIN_PASSWORD (min. 8 karakter) értéket a .env fájlban.");
  }

  
  await db
    .insert(roles)
    .values([{ role: "Diák" }, { role: "Admin" }])
    .onDuplicateKeyUpdate({ set: { role: sql`${roles.role}` } });

  await db
    .insert(classrooms)
    .values(["A1", "C1", "D2", "Gyakorló Terem"].map((name) => ({ name })))
    .onDuplicateKeyUpdate({ set: { name: sql`${classrooms.name}` } });

  const allRoles = await db.select().from(roles);
  const adminRole = allRoles.find((r) => r.role === "Admin");

  await db
    .insert(users)
    .values({
      name: "Adminisztrátor",
      email,
      password: await bcrypt.hash(password, 10),
      role_id: adminRole.id,
    })
    .onDuplicateKeyUpdate({ set: { email: sql`${users.email}` } });

  console.log(`Kész. Admin fiók: ${email}`);
}

seed()
  .catch((err) => {
    console.error(err.message);
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
