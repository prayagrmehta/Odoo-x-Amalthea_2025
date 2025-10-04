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

  console.log("🔍 FOUND RULES:", rules.length);
  rules.forEach((r, index) => {
    console.log(`Rule ${index + 1}:`, {
      id: r.id,
      type: r.ruleType,
      amountThreshold: r.amountThreshold,
      threshold: r.threshold,
      stepOrder: r.stepOrder,
    });
  });

  // Get employee's manager
  const managerRelation = await prisma.employeeManager.findFirst({
    where: { employeeId: userId },
  });

  let approvals = [];

  if (rules.length > 0) {
    const rule = rules[0]; // Get highest priority rule

    console.log("🎯 SELECTED RULE:", {
      id: rule.id,
      ruleType: rule.ruleType,
      stepOrder: rule.stepOrder,
      threshold: rule.threshold,
      amountThreshold: rule.amountThreshold,
    });

    if (rule.ruleType === "sequential" && rule.stepOrder) {
      // Sequential approval: Manager -> Finance -> Director
      const roles = JSON.parse(rule.stepOrder);

      console.log("🔄 SEQUENTIAL RULE - Steps:", roles);

      for (let i = 0; i < roles.length; i++) {
        const approvers = await prisma.user.findMany({
          where: { companyId: companyId, role: roles[i] },
        });

        console.log(
          `📋 Step ${i + 1} (${roles[i]}): Found ${approvers.length} approvers`
        );

        for (const approver of approvers) {
          approvals.push({
            expenseId: expense.id,
            approverId: approver.id,
            stepNo: i + 1,
            status: "pending", // All steps created as pending, filtering happens in query
          });
          console.log(
            `  ➕ Added ${approver.name} (ID: ${approver.id}, Role: ${
              approver.role
            }) to step ${i + 1} with status: pending`
          );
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

      console.log(
        "📊 PERCENTAGE RULE - Found managers:",
        managers.map((m) => `${m.name} (ID: ${m.id})`)
      );
      console.log("📊 PERCENTAGE RULE - Threshold:", rule.threshold, "%");

      // Calculate required number of approvals based on percentage
      const totalApprovers = managers.length;
      const requiredApprovals = Math.ceil(
        (totalApprovers * rule.threshold) / 100
      );

      console.log(
        `📊 PERCENTAGE RULE - Total approvers: ${totalApprovers}, Required: ${requiredApprovals} (${rule.threshold}%)`
      );

      // Create approval records for all eligible approvers
      for (const manager of managers) {
        approvals.push({
          expenseId: expense.id,
          approverId: manager.id,
          stepNo: 1,
          status: "pending",
        });
        console.log(
          "➕ Added approval for:",
          manager.name,
          "(ID:",
          manager.id,
          ")"
        );
      }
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
    console.log("📝 CREATING APPROVAL RECORDS:");
    approvals.forEach((approval, index) => {
      console.log(
        `  ${index + 1}. Approver ID: ${approval.approverId}, Step: ${
          approval.stepNo
        }, Status: ${approval.status}`
      );
    });

    await prisma.approval.createMany({ data: approvals });
    console.log(
      `✅ Created ${approvals.length} approval records for expense ${expense.id}`
    );

    // Verify what was actually created
    const createdApprovals = await prisma.approval.findMany({
      where: { expenseId: expense.id },
      include: { Approver: { select: { name: true, role: true } } },
    });

    console.log("📋 VERIFICATION - Actual approval records in DB:");
    createdApprovals.forEach((approval) => {
      console.log(
        `  ${approval.Approver.name} (${approval.Approver.role}) - Step: ${approval.stepNo}, Status: ${approval.status}`
      );
    });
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

// Get all expenses (Admin only)
router.get(
  "/all",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const expenses = await prisma.expense.findMany({
        include: {
          User: {
            select: { id: true, name: true, email: true, role: true },
          },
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

      // Transform data to include user and created_at for frontend compatibility
      const expensesWithUser = expenses.map((expense) => ({
        ...expense,
        created_at: expense.createdAt,
        user: expense.User,
      }));

      res.json(expensesWithUser);
    } catch (error) {
      console.error("Get all expenses error:", error);
      res.status(500).json({ error: "Failed to fetch all expenses" });
    }
  }
);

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

    // Transform data for frontend compatibility
    const expensesWithCreatedAt = expenses.map((expense) => ({
      ...expense,
      created_at: expense.createdAt,
    }));

    res.json(expensesWithCreatedAt);
  } catch (error) {
    console.error("Get my expenses error:", error);
    res.status(500).json({ error: "Failed to fetch expenses" });
  }
});

// Get team expenses (for managers)
router.get(
  "/team",
  authenticateToken,
  authorizeRoles("manager", "admin"),
  async (req, res) => {
    try {
      let expenses;

      if (req.user.role === "admin") {
        // Admin can see all expenses
        expenses = await prisma.expense.findMany({
          include: {
            User: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
          orderBy: { createdAt: "desc" },
        });
      } else {
        // Manager can see their team's expenses
        const teamMembers = await prisma.employeeManager.findMany({
          where: { managerId: req.user.id },
          select: { employeeId: true },
        });

        const teamMemberIds = teamMembers.map((tm) => tm.employeeId);

        expenses = await prisma.expense.findMany({
          where: { userId: { in: teamMemberIds } },
          include: {
            User: {
              select: { id: true, name: true, email: true, role: true },
            },
          },
          orderBy: { createdAt: "desc" },
        });
      }

      // Transform data for frontend compatibility
      const expensesWithUser = expenses.map((expense) => ({
        ...expense,
        created_at: expense.createdAt,
        user: expense.User,
      }));

      res.json(expensesWithUser);
    } catch (error) {
      console.error("Get team expenses error:", error);
      res.status(500).json({ error: "Failed to fetch team expenses" });
    }
  }
);

// Get pending approvals (for managers/approvers)
router.get("/pending", authenticateToken, async (req, res) => {
  try {
    console.log(
      "🔍 Fetching pending approvals for user:",
      req.user.id,
      req.user.name
    );

    // Get all pending approvals for this user
    const userApprovals = await prisma.approval.findMany({
      where: { approverId: req.user.id, status: "pending" },
      include: {
        Expense: {
          include: {
            User: { select: { id: true, name: true, email: true } },
            approvals: {
              where: { status: { in: ["pending", "approved"] } },
              orderBy: { stepNo: "asc" },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Filter for sequential rules - only show if user is in the current active step
    const filteredApprovals = [];

    for (const approval of userApprovals) {
      const expense = approval.Expense;

      // Get the approval rule for this expense
      const rule = await prisma.approvalRule.findFirst({
        where: {
          companyId: req.user.company_id,
          OR: [
            { amountThreshold: { lte: expense.amount } },
            { amountThreshold: null },
          ],
        },
        orderBy: { amountThreshold: "desc" },
      });

      if (rule?.ruleType === "sequential") {
        // For sequential rules, check if this is the current active step
        const allApprovals = expense.approvals;
        const currentStep = getActiveStepForSequential(allApprovals);

        console.log(
          `🔍 SEQUENTIAL CHECK - Expense ${expense.id}, User Step: ${approval.stepNo}, Active Step: ${currentStep}`
        );

        if (approval.stepNo === currentStep) {
          filteredApprovals.push(approval);
          console.log(
            `✅ INCLUDED - User ${req.user.name} is in active step ${currentStep}`
          );
        } else {
          console.log(
            `❌ EXCLUDED - User ${req.user.name} step ${approval.stepNo} not active (active: ${currentStep})`
          );
        }
      } else {
        // For non-sequential rules, include all pending approvals
        filteredApprovals.push(approval);
      }
    }

    console.log(
      "📋 Found",
      filteredApprovals.length,
      "filtered pending approvals for user",
      req.user.name
    );
    res.json(filteredApprovals);
  } catch (error) {
    console.error("Get pending approvals error:", error);
    res.status(500).json({ error: "Failed to fetch pending approvals" });
  }
});

// Helper function to determine the current active step in sequential approval
function getActiveStepForSequential(allApprovals) {
  // Group approvals by step
  const stepGroups = {};
  allApprovals.forEach((approval) => {
    if (!stepGroups[approval.stepNo]) {
      stepGroups[approval.stepNo] = [];
    }
    stepGroups[approval.stepNo].push(approval);
  });

  // Find the first step that is not fully approved
  const steps = Object.keys(stepGroups)
    .map(Number)
    .sort((a, b) => a - b);

  for (const step of steps) {
    const stepApprovals = stepGroups[step];
    const allApproved = stepApprovals.every(
      (approval) => approval.status === "approved"
    );

    if (!allApproved) {
      return step; // This is the active step
    }
  }

  return steps[steps.length - 1]; // Default to last step if all are approved
}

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

    // Get the expense to determine which rule type was used
    const expense = await prisma.expense.findUnique({
      where: { id: Number(id) },
      include: {
        User: { select: { companyId: true } },
      },
    });

    // Get the approval rule that was used for this expense
    const expenseRule = await prisma.approvalRule.findFirst({
      where: {
        companyId: expense.User.companyId,
        OR: [
          { amountThreshold: { lte: expense.amount } },
          { amountThreshold: null },
        ],
      },
      orderBy: { amountThreshold: "desc" },
    });

    // Check if all approvals in current step are completed
    const allCurrentStepApproved = currentStepApprovals.every((a) =>
      a.id === approval.id ? true : a.status === "approved"
    );
    const anyCurrentStepRejected = currentStepApprovals.some(
      (a) => a.status === "rejected"
    );

    // Count approved approvals in current step
    const approvedCount = currentStepApprovals.filter(
      (a) => a.id === approval.id || a.status === "approved"
    ).length;

    console.log(
      `📊 Approval Progress - Step ${approval.stepNo}: ${approvedCount}/${currentStepApprovals.length} approved`
    );

    if (anyCurrentStepRejected) {
      // If any approval in current step is rejected, reject the entire expense
      await prisma.expense.update({
        where: { id: Number(id) },
        data: { status: "rejected" },
      });
    } else {
      let currentStepSatisfied = false;

      if (expenseRule?.ruleType === "percentage") {
        const totalApprovers = currentStepApprovals.length;
        const requiredApprovals = Math.ceil(
          (totalApprovers * expenseRule.threshold) / 100
        );
        currentStepSatisfied = approvedCount >= requiredApprovals;

        console.log(
          `📊 PERCENTAGE CHECK - Required: ${requiredApprovals}, Got: ${approvedCount}, Satisfied: ${currentStepSatisfied}`
        );
      } else {
        currentStepSatisfied = allCurrentStepApproved;
      }

      if (currentStepSatisfied) {
        if (expenseRule?.ruleType === "percentage") {
          await prisma.expense.update({
            where: { id: Number(id) },
            data: { status: "approved" },
          });
          console.log("✅ EXPENSE APPROVED - Percentage threshold met");
        } else if (expenseRule?.ruleType === "sequential") {
          const allExpenseApprovals = await prisma.approval.findMany({
            where: { expenseId: Number(id) },
            orderBy: { stepNo: "asc" },
          });

          const stepGroups = {};
          allExpenseApprovals.forEach((approval) => {
            if (!stepGroups[approval.stepNo]) {
              stepGroups[approval.stepNo] = [];
            }
            stepGroups[approval.stepNo].push(approval);
          });

          const steps = Object.keys(stepGroups)
            .map(Number)
            .sort((a, b) => a - b);
          let allStepsComplete = true;

          for (const step of steps) {
            const stepApprovals = stepGroups[step];
            const allStepApproved = stepApprovals.every(
              (a) => a.status === "approved"
            );
            if (!allStepApproved) {
              allStepsComplete = false;
              break;
            }
          }

          if (allStepsComplete) {
            await prisma.expense.update({
              where: { id: Number(id) },
              data: { status: "approved" },
            });
            console.log("✅ EXPENSE APPROVED - All sequential steps completed");
          } else {
            await prisma.expense.update({
              where: { id: Number(id) },
              data: { status: "in_progress" },
            });
            console.log(
              "🔄 EXPENSE IN PROGRESS - More sequential steps needed"
            );
          }
        } else {
          // For non-sequential rules, check if there are any pending approvals left
          const allPendingApprovals = await prisma.approval.findMany({
            where: {
              expenseId: Number(id),
              status: "pending",
            },
          });

          if (
            expenseRule?.ruleType === "percentage"
              ? allPendingApprovals.filter((a) => a.id !== approval.id)
                  .length === 0
              : allPendingApprovals.length === 0
          ) {
            // No more pending approvals, approve the expense
            await prisma.expense.update({
              where: { id: Number(id) },
              data: { status: "approved" },
            });
            console.log("✅ EXPENSE APPROVED - All requirements met");
          } else {
            // More approvals pending, keep in progress
            await prisma.expense.update({
              where: { id: Number(id) },
              data: { status: "in_progress" },
            });
            console.log("🔄 EXPENSE IN PROGRESS - More approvals needed");
          }
        }
      } else {
        // Current step not satisfied yet, keep in progress
        await prisma.expense.update({
          where: { id: Number(id) },
          data: { status: "in_progress" },
        });
        console.log("🔄 EXPENSE IN PROGRESS - Current step not satisfied");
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

// Delete expense (only allowed for draft expenses by the owner)
router.delete("/:id", authenticateToken, async (req, res) => {
  try {
    const expenseId = parseInt(req.params.id);
    const userId = req.user.id;

    // First check if expense exists and belongs to user
    const expense = await prisma.expense.findFirst({
      where: {
        id: expenseId,
        userId: userId,
      },
    });

    if (!expense) {
      return res.status(404).json({ error: "Expense not found" });
    }

    // Only allow deletion of draft expenses
    if (expense.status !== "draft") {
      return res.status(400).json({
        error: "Only draft expenses can be deleted",
      });
    }

    // Delete the expense
    await prisma.expense.delete({
      where: { id: expenseId },
    });

    res.json({ message: "Expense deleted successfully" });
  } catch (error) {
    console.error("Delete expense error:", error);
    res.status(500).json({ error: "Failed to delete expense" });
  }
});

// Update expense status (Admin only)
router.put(
  "/:id/status",
  authenticateToken,
  authorizeRoles("admin"),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;

      if (!["pending", "approved", "rejected", "draft"].includes(status)) {
        return res.status(400).json({ error: "Invalid status" });
      }

      const expense = await prisma.expense.findUnique({
        where: { id: Number(id) },
      });

      if (!expense) {
        return res.status(404).json({ error: "Expense not found" });
      }

      const updatedExpense = await prisma.expense.update({
        where: { id: Number(id) },
        data: { status },
      });

      res.json({
        message: "Expense status updated successfully",
        expense: updatedExpense,
      });
    } catch (error) {
      console.error("Update expense status error:", error);
      res.status(500).json({ error: "Failed to update expense status" });
    }
  }
);

module.exports = router;
