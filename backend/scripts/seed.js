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

    // Create sample expenses with different currencies
    const expenses = [
      {
        userId: emp1.id,
        amount: 150.0,
        currency: "USD",
        description: "Hotel accommodation in New York",
        merchant: "Hilton Hotel",
        category: "Accommodation",
        status: "approved",
      },
      {
        userId: emp1.id,
        amount: 2500.0,
        currency: "INR",
        description: "Flight tickets to Mumbai",
        merchant: "Air India",
        category: "Travel",
        status: "pending",
      },
      {
        userId: emp2.id,
        amount: 75.5,
        currency: "EUR",
        description: "Business lunch in Paris",
        merchant: "Le Petit Restaurant",
        category: "Meals",
        status: "approved",
      },
      {
        userId: emp2.id,
        amount: 120.0,
        currency: "GBP",
        description: "Taxi from London airport",
        merchant: "London Taxis",
        category: "Transportation",
        status: "approved",
      },
      {
        userId: emp1.id,
        amount: 15000.0,
        currency: "JPY",
        description: "Conference registration in Tokyo",
        merchant: "Tokyo Convention Center",
        category: "Training",
        status: "pending",
      },
      {
        userId: emp2.id,
        amount: 250.0,
        currency: "CAD",
        description: "Office supplies in Toronto",
        merchant: "Staples Canada",
        category: "Office Supplies",
        status: "approved",
      },
      {
        userId: emp1.id,
        amount: 180.75,
        currency: "AUD",
        description: "Client dinner in Sydney",
        merchant: "Harbor View Restaurant",
        category: "Meals",
        status: "approved",
      },
      {
        userId: emp2.id,
        amount: 95.0,
        currency: "USD",
        description: "Software subscription",
        merchant: "Adobe Creative Suite",
        category: "Software",
        status: "pending",
      },
    ];

    for (const expenseData of expenses) {
      await prisma.expense.create({
        data: {
          ...expenseData,
          date: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000), // Random date within last 30 days
        },
      });
    }

    console.log("Sample multi-currency expenses created");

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
