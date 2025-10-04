const express = require("express");
const axios = require("axios");
const prisma = require("../prisma/client");
const { authenticateToken, authorizeRoles } = require("../middleware/auth");

const router = express.Router();

// Helper function to create approval workflow
const createApprovalWorkflow = async (expense, userId, companyId) => {
  // Get company information including base currency
  const company = await prisma.company.findUnique({
    where: { id: companyId },
    select: { currency: true },
  });

  let expenseAmountInBaseCurrency = expense.amount;
  let conversionUsed = false;

  // Convert expense amount to company base currency if different
  if (expense.currency !== company.currency) {
    try {
      console.log(
        `🔄 Converting ${expense.amount} ${expense.currency} to ${company.currency}`
      );

      const response = await axios.get(
        `https://api.exchangerate-api.com/v4/latest/${expense.currency}`
      );

      if (response.data.rates[company.currency]) {
        const exchangeRate = response.data.rates[company.currency];
        expenseAmountInBaseCurrency = parseFloat(
          (expense.amount * exchangeRate).toFixed(2)
        );
        conversionUsed = true;

        console.log(
          `💱 Converted: ${expense.amount} ${expense.currency} = ${expenseAmountInBaseCurrency} ${company.currency} (rate: ${exchangeRate})`
        );
      } else {
        console.warn(
          `⚠️ No exchange rate found for ${expense.currency} to ${company.currency}, using original amount`
        );
      }
    } catch (error) {
      console.error("Currency conversion error:", error);
      console.warn("⚠️ Using original amount due to conversion error");
    }
  }

  // Get approval rules for the company using converted amount
  const rules = await prisma.approvalRule.findMany({
    where: {
      companyId: companyId,
      OR: [
        { amountThreshold: { lte: expenseAmountInBaseCurrency } },
        { amountThreshold: null },
      ],
    },
    orderBy: { amountThreshold: "desc" },
  });

  // Get employee's manager
  const managerRelation = await prisma.employeeManager.findFirst({
    where: { employeeId: userId },
  });

  let approvals = [];

  if (rules.length > 0) {
    const rule = rules[0]; // Get highest priority rule

    if (rule.ruleType === "sequential" && rule.stepOrder) {
      // Sequential approval: Manager -> Finance -> Director
      const roles = JSON.parse(rule.stepOrder);

      for (let i = 0; i < roles.length; i++) {
        const approvers = await prisma.user.findMany({
          where: { companyId: companyId, role: roles[i] },
        });
        for (const approver of approvers) {
          approvals.push({
            expenseId: expense.id,
            approverId: approver.id,
            stepNo: i + 1,
            status: "pending",
          });
        }
      }
    } else if (rule.ruleType === "specific_approver" && rule.approverId) {
      // Specific approver (e.g., CFO)
      approvals.push({
        expenseId: expense.id,
        approverId: rule.approverId,
        stepNo: 1,
        status: "pending",
      });
    } else if (rule.ruleType === "percentage") {
      // Percentage-based: Get all managers
      const managers = await prisma.user.findMany({
        where: {
          companyId: companyId,
          role: { in: ["manager", "finance", "director"] },
        },
      });
      for (const manager of managers)
        approvals.push({
          expenseId: expense.id,
          approverId: manager.id,
          stepNo: 1,
          status: "pending",
        });
    }
  } else if (managerRelation) {
    // Default: Direct manager approval
    approvals.push({
      expenseId: expense.id,
      approverId: managerRelation.managerId,
      stepNo: 1,
      status: "pending",
    });
  }

  if (approvals.length > 0) {
    await prisma.approval.createMany({ data: approvals });
  }
};

// Submit expense
router.post("/", authenticateToken, async (req, res) => {
  try {
    const {
      amount,
      currency,
      description,
      merchant,
      category,
      paid_by,
      remarks,
      date,
      receipt_path,
      submit,
    } = req.body;

    // Validate required fields
    if (!amount) {
      return res.status(400).json({ error: "Amount is required" });
    }

    // Validate amount
    const numericAmount = parseFloat(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      return res
        .status(400)
        .json({ error: "Amount must be a valid positive number" });
    }

    const expense = await prisma.expense.create({
      data: {
        User: { connect: { id: req.user.id } },
        amount: numericAmount,
        currency: currency || "USD",
        description,
        merchant,
        receiptPath: receipt_path,
        date: date ? new Date(date) : new Date(),
        status: submit ? "pending" : "draft",
      },
    });

    if (submit) {
      await createApprovalWorkflow(expense, req.user.id, req.user.company_id);
    }

    res.status(201).json({
      message: submit
        ? "Expense submitted successfully"
        : "Expense saved as draft",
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
    const expense = await prisma.expense.findFirst({
      where: { id: Number(id), userId: req.user.id, status: "draft" },
    });
    if (!expense)
      return res.status(404).json({ error: "Draft expense not found" });

    const updated = await prisma.expense.update({
      where: { id: Number(id) },
      data: { status: "pending" },
    });
    await createApprovalWorkflow(updated, req.user.id, req.user.company_id);
    res.json({ message: "Expense submitted successfully", expense: updated });
  } catch (error) {
    console.error("Submit draft expense error:", error);
    res.status(500).json({ error: "Failed to submit expense" });
  }
});

// Get my expenses
router.get("/my", authenticateToken, async (req, res) => {
  try {
    const expenses = await prisma.expense.findMany({
      where: { userId: req.user.id },
      include: {
        approvals: {
          include: {
            Approver: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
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
    console.log(
      "🔍 Fetching pending approvals for user:",
      req.user.id,
      req.user.name
    );

    const approvals = await prisma.approval.findMany({
      where: { approverId: req.user.id, status: "pending" },
      include: {
        Expense: {
          include: { User: { select: { id: true, name: true, email: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    console.log(
      "📋 Found",
      approvals.length,
      "pending approvals for user",
      req.user.name
    );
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
    const approval = await prisma.approval.findFirst({
      where: {
        expenseId: Number(id),
        approverId: req.user.id,
        status: "pending",
      },
      include: { Expense: true },
    });
    if (!approval)
      return res
        .status(404)
        .json({ error: "Approval not found or already processed" });

    await prisma.approval.update({
      where: { id: approval.id },
      data: { status: "approved", comments, actionDate: new Date() },
    });

    // Get all approvals for the current step
    const currentStepApprovals = await prisma.approval.findMany({
      where: { expenseId: Number(id), stepNo: approval.stepNo },
    });

    // Check if all approvals in current step are completed
    const allCurrentStepApproved = currentStepApprovals.every((a) =>
      a.id === approval.id ? true : a.status === "approved"
    );
    const anyCurrentStepRejected = currentStepApprovals.some(
      (a) => a.status === "rejected"
    );

    if (anyCurrentStepRejected) {
      // If any approval in current step is rejected, reject the entire expense
      await prisma.expense.update({
        where: { id: Number(id) },
        data: { status: "rejected" },
      });
    } else if (allCurrentStepApproved) {
      // Check if there are pending approvals in next steps
      const nextStepApprovals = await prisma.approval.findMany({
        where: {
          expenseId: Number(id),
          stepNo: { gt: approval.stepNo },
          status: "pending",
        },
      });

      // Also check if there are any pending approvals at all for this expense
      const allPendingApprovals = await prisma.approval.findMany({
        where: {
          expenseId: Number(id),
          status: "pending",
        },
      });

      if (nextStepApprovals.length === 0 && allPendingApprovals.length === 0) {
        // No more pending approvals anywhere, approve the expense
        await prisma.expense.update({
          where: { id: Number(id) },
          data: { status: "approved" },
        });
      } else {
        // More approvals pending, keep in progress
        await prisma.expense.update({
          where: { id: Number(id) },
          data: { status: "in_progress" },
        });
      }
    }

    res.json({ message: "Expense approved successfully", approval });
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
    const approval = await prisma.approval.findFirst({
      where: {
        expenseId: Number(id),
        approverId: req.user.id,
        status: "pending",
      },
    });
    if (!approval)
      return res
        .status(404)
        .json({ error: "Approval not found or already processed" });

    await prisma.approval.update({
      where: { id: approval.id },
      data: {
        status: "rejected",
        comments: comments || "Rejected",
        actionDate: new Date(),
      },
    });
    await prisma.expense.update({
      where: { id: Number(id) },
      data: { status: "rejected" },
    });

    res.json({ message: "Expense rejected successfully", approval });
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
      const expenses = await prisma.expense.findMany({
        include: {
          User: { select: { id: true, name: true, email: true, role: true } },
          approvals: {
            include: {
              Approver: { select: { id: true, name: true, role: true } },
            },
          },
        },
        orderBy: { createdAt: "desc" },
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
    const expense = await prisma.expense.findUnique({
      where: { id: Number(id) },
    });
    if (!expense || expense.userId !== req.user.id)
      return res.status(404).json({ error: "Expense not found" });

    const approvals = await prisma.approval.findMany({
      where: { expenseId: Number(id) },
      include: {
        Approver: { select: { id: true, name: true, email: true, role: true } },
      },
      orderBy: [{ actionDate: "desc" }, { createdAt: "desc" }],
    });
    res.json(approvals);
  } catch (error) {
    console.error("Get approval history error:", error);
    res.status(500).json({ error: "Failed to fetch approval history" });
  }
});

module.exports = router;
