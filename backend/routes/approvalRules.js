const express = require("express");
const { ApprovalRule, Company } = require("../models");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// Get all approval rules (Admin only)
router.get(
  "/",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const rules = await ApprovalRule.findAll({
        where: { company_id: req.user.company_id },
        order: [["amount_threshold", "DESC"]],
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

      const rule = await ApprovalRule.create({
        company_id: req.user.company_id,
        rule_type,
        threshold:
          rule_type === "percentage" || rule_type === "hybrid"
            ? threshold
            : null,
        approver_id:
          rule_type === "specific_approver" || rule_type === "hybrid"
            ? approver_id
            : null,
        step_order:
          rule_type === "sequential" ? JSON.stringify(step_order) : null,
        amount_threshold: amount_threshold || 0,
      });

      res.status(201).json({
        message: "Approval rule created successfully",
        rule,
      });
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

      const rule = await ApprovalRule.findOne({
        where: {
          id,
          company_id: req.user.company_id,
        },
      });

      if (!rule) {
        return res.status(404).json({ error: "Approval rule not found" });
      }

      // Update fields
      if (rule_type) rule.rule_type = rule_type;
      if (threshold !== undefined) rule.threshold = threshold;
      if (approver_id !== undefined) rule.approver_id = approver_id;
      if (step_order !== undefined)
        rule.step_order = JSON.stringify(step_order);
      if (amount_threshold !== undefined)
        rule.amount_threshold = amount_threshold;

      await rule.save();

      res.json({
        message: "Approval rule updated successfully",
        rule,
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

      const rule = await ApprovalRule.findOne({
        where: {
          id,
          company_id: req.user.company_id,
        },
      });

      if (!rule) {
        return res.status(404).json({ error: "Approval rule not found" });
      }

      await rule.destroy();

      res.json({ message: "Approval rule deleted successfully" });
    } catch (error) {
      console.error("Delete approval rule error:", error);
      res.status(500).json({ error: "Failed to delete approval rule" });
    }
  }
);

module.exports = router;
