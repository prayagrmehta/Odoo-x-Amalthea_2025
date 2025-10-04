// Print simple counts of Prisma models for quick verification
const prisma = require("./prisma/client");

const run = async () => {
  try {
    await prisma.$connect();
    console.log("Prisma connected. Fetching counts...");
    const [users, companies, expenses, approvals, rules, empManagers] =
      await Promise.all([
        prisma.user.count(),
        prisma.company.count(),
        prisma.expense.count(),
        prisma.approval.count(),
        prisma.approvalRule.count(),
        prisma.employeeManager.count(),
      ]);

    console.log(`users: ${users}`);
    console.log(`companies: ${companies}`);
    console.log(`expenses: ${expenses}`);
    console.log(`approvals: ${approvals}`);
    console.log(`approvalRules: ${rules}`);
    console.log(`employeeManagers: ${empManagers}`);

    await prisma.$disconnect();
  } catch (err) {
    console.error("Error fetching counts:", err);
    process.exit(1);
  }
};

run();
