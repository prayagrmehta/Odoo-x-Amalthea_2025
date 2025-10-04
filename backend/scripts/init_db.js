const { exec } = require("child_process");

console.log("⚙️  Initializing database via Prisma (db push)...");

const cmd = "npx prisma db push";
const p = exec(cmd, { cwd: __dirname + "/.." });

p.stdout.on("data", (d) => process.stdout.write(d));
p.stderr.on("data", (d) => process.stderr.write(d));

p.on("close", (code) => {
  if (code === 0) {
    console.log("✅ Prisma db push completed.");
    process.exit(0);
  } else {
    console.error("❌ prisma db push failed with code", code);
    process.exit(1);
  }
});
