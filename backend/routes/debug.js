const express = require("express");
const bcrypt = require("bcryptjs");
const prisma = require("../prisma/client");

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
      company = await prisma.company.findUnique({
        where: { name: company_name },
      });
      if (!company)
        company = await prisma.company.create({
          data: { name: company_name, currency: "USD" },
        });
    } else {
      company = await prisma.company.findFirst();
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        companyId: company ? company.id : 1,
        role: role || "employee",
      },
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
