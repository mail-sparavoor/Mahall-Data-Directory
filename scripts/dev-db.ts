import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import path from "node:path";

const PORT = Number(process.env.PGPORT || 5433);
const DB_NAME = "mahall_hr";
const DATA_DIR = path.resolve(process.cwd(), ".pgdata");

async function main() {
  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: "postgres",
    password: "postgres",
    port: PORT,
    persistent: true,
  });

  const isInitialized = fs.existsSync(path.join(DATA_DIR, "PG_VERSION"));
  if (!isInitialized) {
    await pg.initialise();
  }

  // Remove stale PID file if a previous daemon was forcefully terminated
  const pidFile = path.join(DATA_DIR, "postmaster.pid");
  if (fs.existsSync(pidFile)) {
    fs.unlinkSync(pidFile);
  }

  await pg.start();

  try {
    await pg.createDatabase(DB_NAME);
    console.log(`Created database '${DB_NAME}'.`);
  } catch {
    // Database already exists on persistent restart
  }

  console.log(
    `PostgreSQL is running at postgresql://postgres:postgres@127.0.0.1:${PORT}/${DB_NAME}?schema=public`
  );

  const shutdown = async () => {
    console.log("Stopping PostgreSQL...");
    await pg.stop();
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error("Failed to start embedded PostgreSQL:", err);
  process.exit(1);
});
