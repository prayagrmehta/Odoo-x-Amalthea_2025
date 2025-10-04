const express = require("express");
const bcrypt = require("bcryptjs");
const prisma = require("../prisma/client");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// Get all users (Admin only) - with /all alias
router.get(
  "/all",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const users = await prisma.user.findMany({
        where: { companyId: req.user.company_id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          companyId: true,
          createdAt: true,
          company: {
            select: { id: true, name: true },
          },
          managedBy: {
            include: {
              Manager: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      });

      // Transform data to include manager_id for frontend compatibility
      const usersWithManagerId = users.map((user) => ({
        ...user,
        created_at: user.createdAt,
        manager_id: user.managedBy[0]?.Manager?.id || null,
        manager: user.managedBy[0]?.Manager || null,
      }));

      res.json(usersWithManagerId);
    } catch (error) {
      console.error("Get all users error:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  }
);

// Get all users (Admin only)
router.get(
  "/",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const users = await prisma.user.findMany({
        where: { companyId: req.user.company_id },
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          companyId: true,
          createdAt: true,
          managedBy: {
            include: {
              Manager: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      });

      // Transform data to include manager_id for frontend compatibility
      const usersWithManagerId = users.map((user) => ({
        ...user,
        manager_id: user.managedBy[0]?.Manager?.id || null,
        manager: user.managedBy[0]?.Manager || null,
      }));

      res.json(usersWithManagerId);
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
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser)
        return res.status(400).json({ error: "Email already registered" });

      const hashedPassword = await bcrypt.hash(password, 10);

      const user = await prisma.user.create({
        data: {
          name,
          email,
          password: hashedPassword,
          role: role || "employee",
          company: { connect: { id: req.user.company_id } },
        },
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

      const user = await prisma.user.findFirst({
        where: { id: Number(id), companyId: req.user.company_id },
      });
      if (!user) return res.status(404).json({ error: "User not found" });

      const updated = await prisma.user.update({
        where: { id: Number(id) },
        data: { role },
      });
      res.json({
        message: "Role updated successfully",
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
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

      const user = await prisma.user.findFirst({
        where: { id: Number(id), companyId: req.user.company_id },
      });
      if (!user) return res.status(404).json({ error: "User not found" });

      if (manager_id) {
        const manager = await prisma.user.findFirst({
          where: { id: Number(manager_id), companyId: req.user.company_id },
        });
        if (!manager)
          return res.status(404).json({ error: "Manager not found" });
      }

      // First, remove any existing manager relationship for this employee
      await prisma.employeeManager.deleteMany({
        where: { employeeId: Number(id) },
      });

      // If a new manager is specified, create the relationship
      if (manager_id) {
        await prisma.employeeManager.create({
          data: {
            employeeId: Number(id),
            managerId: Number(manager_id),
          },
        });
      }

      // Get the updated user with manager info
      const updated = await prisma.user.findUnique({
        where: { id: Number(id) },
        include: {
          managedBy: {
            include: {
              Manager: {
                select: { id: true, name: true, email: true },
              },
            },
          },
        },
      });

      res.json({
        message: "Manager updated successfully",
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
          manager: updated.managedBy[0]?.Manager || null,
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
      const employee = await prisma.user.findFirst({
        where: { id: Number(employee_id), companyId: req.user.company_id },
      });
      const manager = await prisma.user.findFirst({
        where: { id: Number(manager_id), companyId: req.user.company_id },
      });

      if (!employee || !manager)
        return res.status(404).json({ error: "Employee or Manager not found" });

      const existing = await prisma.employeeManager.findFirst({
        where: {
          employeeId: Number(employee_id),
          managerId: Number(manager_id),
        },
      });
      if (existing)
        return res.status(400).json({ error: "Relationship already exists" });

      const relationship = await prisma.employeeManager.create({
        data: {
          employeeId: Number(employee_id),
          managerId: Number(manager_id),
        },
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
    const relationships = await prisma.employeeManager.findMany({
      where: { employeeId: req.user.id },
      include: {
        Manager: { select: { id: true, name: true, email: true, role: true } },
      },
    });
    res.json(relationships);
  } catch (error) {
    console.error("Get managers error:", error);
    res.status(500).json({ error: "Failed to fetch managers" });
  }
});

module.exports = router;
