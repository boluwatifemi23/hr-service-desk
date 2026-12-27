/* Creates the tables and fills them with demo data. Run any time to reset: npm run db:setup */
import { migrate } from "drizzle-orm/libsql/migrator";
import { db } from "../src/db";
import { seedDemo } from "../src/lib/seed";

async function main() {
  console.log("Creating tables…");
  await migrate(db, { migrationsFolder: "./drizzle" });
  const r = await seedDemo();
  console.log(`Done. ${r.requests} requests, ${r.staff} staff, ${r.fired} automations ran for ${r.now}.`);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
