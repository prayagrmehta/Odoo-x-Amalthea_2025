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

      // Validate based on rule_type
      if (
        rule_type === "percentage" &&
        (!threshold || threshold < 0 || threshold > 100)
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

      const rule = await prisma.approvalRule.create({
        data: {
          company: { connect: { id: req.user.company_id } },
          ruleType: rule_type,
          threshold:
            rule_type === "percentage" || rule_type === "hybrid"
              ? threshold
              : null,
          approverId:
            rule_type === "specific_approver" || rule_type === "hybrid"
              ? approver_id
              : null,
          stepOrder:
            rule_type === "sequential" ? JSON.stringify(step_order) : null,
          amountThreshold: amount_threshold || 0,
        },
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

      const updated = await prisma.approvalRule.update({
        where: { id: Number(id) },
        data: {
          ruleType: rule_type || rule.ruleType,
          threshold: threshold !== undefined ? threshold : rule.threshold,
          approverId: approver_id !== undefined ? approver_id : rule.approverId,
          stepOrder:
            step_order !== undefined
              ? JSON.stringify(step_order)
              : rule.stepOrder,
          amountThreshold:
            amount_threshold !== undefined
              ? amount_threshold
              : rule.amountThreshold,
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
