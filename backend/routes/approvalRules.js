const express = require("express");
const prisma = require("../prisma/client");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// Get all approval rules (Admin only)
router.get(
  "/",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const rules = await prisma.approvalRule.findMany({
        where: { companyId: req.user.company_id },
        include: {
          // Include approver details if this is a specific_approver rule
          Approver: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
        orderBy: { amountThreshold: "desc" },
      });
      res.json(rules);
    } catch (error) {
      console.error("Get approval rules error:", error);
      res.status(500).json({ error: "Failed to fetch approval rules" });
    }
  }
);

// Create or update approval rule (Admin only)
router.post(
  "/",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      console.log("🔍 Creating approval rule with data:", req.body);

      const {
        rule_type,
        threshold,
        approver_id,
        step_order,
        amount_threshold,
      } = req.body;

      // Validate rule_type
      const validTypes = [
        "percentage",
        "specific_approver",
        "hybrid",
        "sequential",
      ];
      if (!validTypes.includes(rule_type)) {
        return res.status(400).json({
          error:
            "Invalid rule_type. Must be: percentage, specific_approver, hybrid, or sequential",
        });
      }

      // Validate and convert numeric fields
      let numericThreshold = null;
      if (threshold !== undefined && threshold !== null) {
        numericThreshold = parseFloat(threshold);
        if (isNaN(numericThreshold)) {
          return res
            .status(400)
            .json({ error: "Threshold must be a valid number" });
        }
      }

      let numericAmountThreshold = 0;
      if (amount_threshold !== undefined && amount_threshold !== null) {
        numericAmountThreshold = parseFloat(amount_threshold);
        if (isNaN(numericAmountThreshold) || numericAmountThreshold < 0) {
          return res.status(400).json({
            error: "Amount threshold must be a valid non-negative number",
          });
        }
      }

      // Convert approver_id to integer
      let numericApproverId = null;
      if (
        approver_id !== undefined &&
        approver_id !== null &&
        approver_id !== ""
      ) {
        numericApproverId = parseInt(approver_id);
        if (isNaN(numericApproverId)) {
          return res.status(400).json({
            error: "approver_id must be a valid integer",
          });
        }
      }

      // Validate based on rule_type
      if (
        rule_type === "percentage" &&
        (!numericThreshold || numericThreshold < 0 || numericThreshold > 100)
      ) {
        return res.status(400).json({
          error: "Threshold must be between 0 and 100 for percentage rules",
        });
      }

      if (rule_type === "specific_approver" && !approver_id) {
        return res.status(400).json({
          error: "approver_id is required for specific_approver rules",
        });
      }

      if (rule_type === "sequential" && !step_order) {
        return res.status(400).json({
          error: "step_order is required for sequential rules",
        });
      }

      const createData = {
        Company: { connect: { id: req.user.company_id } },
        ruleType: rule_type,
        threshold:
          rule_type === "percentage" || rule_type === "hybrid"
            ? numericThreshold
            : null,
        stepOrder:
          rule_type === "sequential" ? JSON.stringify(step_order) : null,
        amountThreshold: numericAmountThreshold,
      };

      // Add approver relation if needed
      if (
        (rule_type === "specific_approver" || rule_type === "hybrid") &&
        numericApproverId
      ) {
        createData.Approver = { connect: { id: numericApproverId } };
      }

      console.log("📝 Creating approval rule with data:", createData);

      const rule = await prisma.approvalRule.create({
        data: createData,
      });

      res
        .status(201)
        .json({ message: "Approval rule created successfully", rule });
    } catch (error) {
      console.error("Create approval rule error:", error);
      res.status(500).json({ error: "Failed to create approval rule" });
    }
  }
);

// Update approval rule (Admin only)
router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const {
        rule_type,
        threshold,
        approver_id,
        step_order,
        amount_threshold,
      } = req.body;
      const rule = await prisma.approvalRule.findFirst({
        where: { id: Number(id), companyId: req.user.company_id },
      });
      if (!rule)
        return res.status(404).json({ error: "Approval rule not found" });

      // Validate and convert numeric fields for update
      let numericThreshold = rule.threshold;
      if (threshold !== undefined) {
        numericThreshold = threshold === null ? null : parseFloat(threshold);
        if (threshold !== null && isNaN(numericThreshold)) {
          return res
            .status(400)
            .json({ error: "Threshold must be a valid number" });
        }
      }

      let numericAmountThreshold = rule.amountThreshold;
      if (amount_threshold !== undefined) {
        numericAmountThreshold = parseFloat(amount_threshold);
        if (isNaN(numericAmountThreshold) || numericAmountThreshold < 0) {
          return res.status(400).json({
            error: "Amount threshold must be a valid non-negative number",
          });
        }
      }

      const updated = await prisma.approvalRule.update({
        where: { id: Number(id) },
        data: {
          ruleType: rule_type || rule.ruleType,
          threshold: numericThreshold,
          approverId: approver_id !== undefined ? approver_id : rule.approverId,
          stepOrder:
            step_order !== undefined
              ? JSON.stringify(step_order)
              : rule.stepOrder,
          amountThreshold: numericAmountThreshold,
        },
      });

      res.json({
        message: "Approval rule updated successfully",
        rule: updated,
      });
    } catch (error) {
      console.error("Update approval rule error:", error);
      res.status(500).json({ error: "Failed to update approval rule" });
    }
  }
);

// Delete approval rule (Admin only)
router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const rule = await prisma.approvalRule.findFirst({
        where: { id: Number(id), companyId: req.user.company_id },
      });
      if (!rule)
        return res.status(404).json({ error: "Approval rule not found" });
      await prisma.approvalRule.delete({ where: { id: Number(id) } });
      res.json({ message: "Approval rule deleted successfully" });
    } catch (error) {
      console.error("Delete approval rule error:", error);
      res.status(500).json({ error: "Failed to delete approval rule" });
    }
  }
);

module.exports = router;
