const express = require("express");
const bcrypt = require("bcryptjs");
const { User, EmployeeManager, Company } = require("../models");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// Get all users (Admin only)
router.get(
  "/",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const users = await User.findAll({
        where: { company_id: req.user.company_id },
        attributes: ["id", "name", "email", "role", "manager_id", "createdAt"],
        include: [
          {
            model: Company,
            attributes: ["name", "currency"],
          },
        ],
      });

      res.json(users);
    } catch (error) {
      console.error("Get users error:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  }
);

// Create new user (Admin only)
router.post(
  "/",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const { name, email, password, role, manager_id } = req.body;

      // Check if user exists
      const existingUser = await User.findOne({ where: { email } });
      if (existingUser) {
        return res.status(400).json({ error: "Email already registered" });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create user
      const user = await User.create({
        name,
        email,
        password: hashedPassword,
        company_id: req.user.company_id,
        role: role || "employee",
        manager_id: manager_id || null,
      });

      res.status(201).json({
        message: "User created successfully",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      console.error("Create user error:", error);
      res.status(500).json({ error: "Failed to create user" });
    }
  }
);

// Update user role (Admin only)
router.put(
  "/:id/role",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { role } = req.body;

      const user = await User.findOne({
        where: { id, company_id: req.user.company_id },
      });

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      user.role = role;
      await user.save();

      res.json({
        message: "Role updated successfully",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      console.error("Update role error:", error);
      res.status(500).json({ error: "Failed to update role" });
    }
  }
);

// Update user manager (Admin only)
router.put(
  "/:id/manager",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { manager_id } = req.body;

      const user = await User.findOne({
        where: { id, company_id: req.user.company_id },
      });

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      // If manager_id is provided, verify manager exists
      if (manager_id) {
        const manager = await User.findOne({
          where: { id: manager_id, company_id: req.user.company_id },
        });
        if (!manager) {
          return res.status(404).json({ error: "Manager not found" });
        }
      }

      user.manager_id = manager_id || null;
      await user.save();

      res.json({
        message: "Manager updated successfully",
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          manager_id: user.manager_id,
        },
      });
    } catch (error) {
      console.error("Update manager error:", error);
      res.status(500).json({ error: "Failed to update manager" });
    }
  }
);

// Create manager-employee relationship (Admin only)
router.post(
  "/manager-relationships",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const { employee_id, manager_id } = req.body;

      // Verify both users exist and belong to same company
      const employee = await User.findOne({
        where: { id: employee_id, company_id: req.user.company_id },
      });
      const manager = await User.findOne({
        where: { id: manager_id, company_id: req.user.company_id },
      });

      if (!employee || !manager) {
        return res.status(404).json({ error: "Employee or Manager not found" });
      }

      // Check if relationship already exists
      const existing = await EmployeeManager.findOne({
        where: { employee_id, manager_id },
      });

      if (existing) {
        return res.status(400).json({ error: "Relationship already exists" });
      }

      const relationship = await EmployeeManager.create({
        employee_id,
        manager_id,
      });

      res.status(201).json({
        message: "Manager-Employee relationship created",
        relationship,
      });
    } catch (error) {
      console.error("Create relationship error:", error);
      res.status(500).json({ error: "Failed to create relationship" });
    }
  }
);

// Get managers for current user
router.get("/my-managers", authenticateToken, async (req, res) => {
  try {
    const relationships = await EmployeeManager.findAll({
      where: { employee_id: req.user.id },
      include: [
        {
          model: User,
          as: "Manager",
          attributes: ["id", "name", "email", "role"],
        },
      ],
    });

    res.json(relationships);
  } catch (error) {
    console.error("Get managers error:", error);
    res.status(500).json({ error: "Failed to fetch managers" });
  }
});

module.exports = router;
