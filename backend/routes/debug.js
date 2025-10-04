const express = require("express");
const bcrypt = require("bcryptjs");
const { User, Company } = require("../models");

const router = express.Router();

// Dev helper: create a user quickly (only use in development)
router.post("/create-user", async (req, res) => {
  try {
    const { name, email, password, role, company_name } = req.body;

    if (!email || !password || !name) {
      return res
        .status(400)
        .json({ error: "name, email and password required" });
    }

    // Ensure company exists or create one
    let company;
    if (company_name) {
      company = await Company.findOne({ where: { name: company_name } });
      if (!company)
        company = await Company.create({ name: company_name, currency: "USD" });
    } else {
      company = await Company.findOne();
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      company_id: company ? company.id : 1,
      role: role || "employee",
    });

    res
      .status(201)
      .json({
        message: "User created (dev)",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
  } catch (err) {
    console.error("Dev create-user error:", err);
    res.status(500).json({ error: "Failed to create user" });
  }
});

module.exports = router;
