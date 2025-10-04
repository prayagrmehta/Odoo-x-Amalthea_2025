const express = require("express");
const {
  Expense,
  Approval,
  User,
  EmployeeManager,
  ApprovalRule,
} = require("../models");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");
const { Op } = require("sequelize");

const router = express.Router();

// Helper function to create approval workflow
const createApprovalWorkflow = async (expense, userId, companyId) => {
  // Get approval rules for the company
  const rules = await ApprovalRule.findAll({
    where: {
      company_id: companyId,
      [Op.or]: [
        { amount_threshold: { [Op.lte]: expense.amount } },
        { amount_threshold: null },
      ],
    },
    order: [["amount_threshold", "DESC"]],
  });

  // Get employee's manager
  const managerRelation = await EmployeeManager.findOne({
    where: { employee_id: userId },
  });

  let approvals = [];

  if (rules.length > 0) {
    const rule = rules[0]; // Get highest priority rule

    if (rule.rule_type === "sequential" && rule.step_order) {
      // Sequential approval: Manager -> Finance -> Director
      const roles = JSON.parse(rule.step_order);

      for (let i = 0; i < roles.length; i++) {
        const approvers = await User.findAll({
          where: {
            company_id: companyId,
            role: roles[i],
          },
        });

        for (const approver of approvers) {
          approvals.push({
            expense_id: expense.id,
            approver_id: approver.id,
            step_no: i + 1,
            status: "pending",
          });
        }
      }
    } else if (rule.rule_type === "specific_approver" && rule.approver_id) {
      // Specific approver (e.g., CFO)
      approvals.push({
        expense_id: expense.id,
        approver_id: rule.approver_id,
        step_no: 1,
        status: "pending",
      });
    } else if (rule.rule_type === "percentage") {
      // Percentage-based: Get all managers
      const managers = await User.findAll({
        where: {
          company_id: companyId,
          role: { [Op.in]: ["manager", "finance", "director"] },
        },
      });

      for (const manager of managers) {
        approvals.push({
          expense_id: expense.id,
          approver_id: manager.id,
          step_no: 1,
          status: "pending",
        });
      }
    }
  } else if (managerRelation) {
    // Default: Direct manager approval
    approvals.push({
      expense_id: expense.id,
      approver_id: managerRelation.manager_id,
      step_no: 1,
      status: "pending",
    });
  }

  if (approvals.length > 0) {
    await Approval.bulkCreate(approvals);
  }
};

// Submit expense
router.post("/", authenticateToken, async (req, res) => {
  try {
    const { amount, currency, description, merchant, category, paid_by, remarks, date, receipt_path, submit } =
      req.body;

    const expense = await Expense.create({
      user_id: req.user.id,
      amount,
      currency: currency || "USD",
      description,
      merchant,
      category,
      paid_by,
      remarks,
      date: date || new Date(),
      receipt_path,
      status: submit ? "pending" : "draft",
    });

    // Create approval workflow only if submitted
    if (submit) {
      await createApprovalWorkflow(expense, req.user.id, req.user.company_id);
    }

    res.status(201).json({
      message: submit ? "Expense submitted successfully" : "Expense saved as draft",
      expense,
    });
  } catch (error) {
    console.error("Submit expense error:", error);
    res.status(500).json({ error: "Failed to submit expense" });
  }
});

// Submit draft expense
router.put("/:id/submit", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const expense = await Expense.findOne({
      where: {
        id,
        user_id: req.user.id,
        status: "draft",
      },
    });

    if (!expense) {
      return res.status(404).json({ error: "Draft expense not found" });
    }

    // Update status to pending
    expense.status = "pending";
    await expense.save();

    // Create approval workflow
    await createApprovalWorkflow(expense, req.user.id, req.user.company_id);

    res.json({
      message: "Expense submitted successfully",
      expense,
    });
  } catch (error) {
    console.error("Submit draft expense error:", error);
    res.status(500).json({ error: "Failed to submit expense" });
  }
});

// Get my expenses
router.get("/my", authenticateToken, async (req, res) => {
  try {
    const expenses = await Expense.findAll({
      where: { user_id: req.user.id },
      include: [
        {
          model: Approval,
          include: [
            {
              model: User,
              as: "Approver",
              attributes: ["id", "name", "email", "role"],
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.json(expenses);
  } catch (error) {
    console.error("Get my expenses error:", error);
    res.status(500).json({ error: "Failed to fetch expenses" });
  }
});

// Get pending approvals (for managers/approvers)
router.get("/pending", authenticateToken, async (req, res) => {
  try {
    const approvals = await Approval.findAll({
      where: {
        approver_id: req.user.id,
        status: "pending",
      },
      include: [
        {
          model: Expense,
          include: [
            {
              model: User,
              attributes: ["id", "name", "email"],
            },
          ],
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    res.json(approvals);
  } catch (error) {
    console.error("Get pending approvals error:", error);
    res.status(500).json({ error: "Failed to fetch pending approvals" });
  }
});

// Approve expense
router.put("/:id/approve", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { comments } = req.body;

    const approval = await Approval.findOne({
      where: {
        expense_id: id,
        approver_id: req.user.id,
        status: "pending",
      },
      include: [{ model: Expense }],
    });

    if (!approval) {
      return res
        .status(404)
        .json({ error: "Approval not found or already processed" });
    }

    // Update approval
    approval.status = "approved";
    approval.comments = comments;
    approval.action_date = new Date();
    await approval.save();

    // Check if all approvals in current step are done
    const currentStepApprovals = await Approval.findAll({
      where: {
        expense_id: id,
        step_no: approval.step_no,
      },
    });

    const allApproved = currentStepApprovals.every(
      (a) => a.status === "approved"
    );
    const anyRejected = currentStepApprovals.some(
      (a) => a.status === "rejected"
    );

    if (anyRejected) {
      await Expense.update({ status: "rejected" }, { where: { id } });
    } else if (allApproved) {
      // Check if there are more steps
      const nextStepApprovals = await Approval.findAll({
        where: {
          expense_id: id,
          step_no: approval.step_no + 1,
        },
      });

      if (nextStepApprovals.length === 0) {
        // No more steps, fully approved
        await Expense.update({ status: "approved" }, { where: { id } });
      } else {
        // More steps pending
        await Expense.update({ status: "in_progress" }, { where: { id } });
      }
    }

    res.json({
      message: "Expense approved successfully",
      approval,
    });
  } catch (error) {
    console.error("Approve expense error:", error);
    res.status(500).json({ error: "Failed to approve expense" });
  }
});

// Reject expense
router.put("/:id/reject", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { comments } = req.body;

    const approval = await Approval.findOne({
      where: {
        expense_id: id,
        approver_id: req.user.id,
        status: "pending",
      },
    });

    if (!approval) {
      return res
        .status(404)
        .json({ error: "Approval not found or already processed" });
    }

    // Update approval
    approval.status = "rejected";
    approval.comments = comments || "Rejected";
    approval.action_date = new Date();
    await approval.save();

    // Update expense status
    await Expense.update({ status: "rejected" }, { where: { id } });

    res.json({
      message: "Expense rejected successfully",
      approval,
    });
  } catch (error) {
    console.error("Reject expense error:", error);
    res.status(500).json({ error: "Failed to reject expense" });
  }
});

// Get all expenses (Admin only)
router.get(
  "/all",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const expenses = await Expense.findAll({
        include: [
          {
            model: User,
            attributes: ["id", "name", "email", "role"],
          },
          {
            model: Approval,
            include: [
              {
                model: User,
                as: "Approver",
                attributes: ["id", "name", "role"],
              },
            ],
          },
        ],
        order: [["createdAt", "DESC"]],
      });

      res.json(expenses);
    } catch (error) {
      console.error("Get all expenses error:", error);
      res.status(500).json({ error: "Failed to fetch expenses" });
    }
  }
);

// Get approval history for an expense
router.get("/:id/approval-history", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    
    const expense = await Expense.findOne({
      where: { 
        id,
        user_id: req.user.id // Only allow users to see their own expense history
      },
    });

    if (!expense) {
      return res.status(404).json({ error: "Expense not found" });
    }

    const approvals = await Approval.findAll({
      where: { expense_id: id },
      include: [
        {
          model: User,
          as: "Approver",
          attributes: ["id", "name", "email", "role"],
        },
      ],
      order: [["action_date", "DESC"], ["createdAt", "DESC"]],
    });

    res.json(approvals);
  } catch (error) {
    console.error("Get approval history error:", error);
    res.status(500).json({ error: "Failed to fetch approval history" });
  }
});

module.exports = router;
