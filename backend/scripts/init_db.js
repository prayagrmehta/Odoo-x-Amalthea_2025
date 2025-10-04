const { sequelize } = require("../models");

const run = async () => {
  try {
    console.log("⚙️  Initializing database (sync)...");
    await sequelize.sync({ alter: true });
    console.log("✅ Database synchronized (tables created/updated).");
    process.exit(0);
  } catch (err) {
    console.error("❌ DB init error:", err);
    process.exit(1);
  }
};

run();
