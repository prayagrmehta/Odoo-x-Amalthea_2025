const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { sequelize } = require("./models");

// Import routes
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/user");
const expenseRoutes = require("./routes/expenses");
const approvalRuleRoutes = require("./routes/approvalRules");
const currencyRoutes = require("./routes/currency");
const ocrRoutes = require("./routes/ocr");

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files
app.use("/uploads", express.static("uploads"));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/approval-rules", approvalRuleRoutes);
app.use("/api/currency", currencyRoutes);
app.use("/api/ocr", ocrRoutes);

// Development debug routes (only enabled in non-production)
if (process.env.NODE_ENV !== "production") {
  const debugRoutes = require("./routes/debug");
  app.use("/api/debug", debugRoutes);
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "OK", message: "Server is running" });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(err.status || 500).json({
    error: err.message || "Internal server error",
  });
});

// Database connection and server start
const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Test database connection
    await sequelize.authenticate();
    console.log("✅ Database connection established successfully.");

    // Sync models (use { force: true } only in development to reset DB)
    await sequelize.sync({ alter: true });
    console.log("✅ Database models synchronized.");

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`);
      console.log(`📡 API available at http://localhost:${PORT}/api`);
    });
  } catch (error) {
    console.error("❌ Unable to start server:", error);
    process.exit(1);
  }
};

startServer();
