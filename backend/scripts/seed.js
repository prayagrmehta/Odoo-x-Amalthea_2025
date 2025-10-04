require("dotenv").config();
const bcrypt = require("bcryptjs");
const prisma = require("../prisma/client");

const run = async () => {
  try {
    await prisma.$connect();
    console.log("✅ Prisma connected for seeding");

    // Create sample company
    const company = await prisma.company.create({
      data: { name: "ExampleCo", currency: "USD" },
    });
    console.log("Created company:", company.name);

    const pwd = await bcrypt.hash("password123", 10);

    // Create users
    const admin = await prisma.user.create({
      data: {
        name: "Alice Admin",
        email: "admin@example.com",
        password: pwd,
        companyId: company.id,
        role: "admin",
      },
    });
    const manager = await prisma.user.create({
      data: {
        name: "Bob Manager",
        email: "manager@example.com",
        password: pwd,
        companyId: company.id,
        role: "manager",
      },
    });
    const finance = await prisma.user.create({
      data: {
        name: "Carol Finance",
        email: "finance@example.com",
        password: pwd,
        companyId: company.id,
        role: "finance",
      },
    });
    const director = await prisma.user.create({
      data: {
        name: "Dave Director",
        email: "director@example.com",
        password: pwd,
        companyId: company.id,
        role: "director",
      },
    });
    const emp1 = await prisma.user.create({
      data: {
        name: "Eve Employee",
        email: "eve@example.com",
        password: pwd,
        companyId: company.id,
        role: "employee",
      },
    });
    const emp2 = await prisma.user.create({
      data: {
        name: "Frank Employee",
        email: "frank@example.com",
        password: pwd,
        companyId: company.id,
        role: "employee",
      },
    });

    console.log("Created users");

    // Create manager relationships
    await prisma.employeeManager.create({
      data: { employeeId: emp1.id, managerId: manager.id },
    });
    await prisma.employeeManager.create({
      data: { employeeId: emp2.id, managerId: manager.id },
    });
    console.log("Manager relationships created");

    // Create approval rules
    await prisma.approvalRule.create({
      data: {
        companyId: company.id,
        ruleType: "sequential",
        stepOrder: JSON.stringify(["manager", "finance", "director"]),
        amountThreshold: 0,
      },
    });
    await prisma.approvalRule.create({
      data: {
        companyId: company.id,
        ruleType: "percentage",
        threshold: 60,
        amountThreshold: 1000,
      },
    });
    await prisma.approvalRule.create({
      data: {
        companyId: company.id,
        ruleType: "specific_approver",
        approverId: finance.id,
        amountThreshold: 5000,
      },
    });

    console.log("Approval rules created");

    console.log("✅ Seeding completed");
    await prisma.$disconnect();
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed error:", err);
    await prisma.$disconnect();
    process.exit(1);
  }
};

run();
