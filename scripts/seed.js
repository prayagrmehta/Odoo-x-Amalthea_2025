require("dotenv").config();
const bcrypt = require("bcryptjs");
const {
  sequelize,
  Company,
  User,
  EmployeeManager,
  ApprovalRule,
} = require("../models");

const run = async () => {
  try {
    await sequelize.authenticate();
    console.log("✅ DB connection ok");

    // Create sample company
    const company = await Company.create({
      name: "ExampleCo",
      currency: "USD",
    });
    console.log("Created company:", company.name);

    // Create users
    const pwd = await bcrypt.hash("password123", 10);

    const admin = await User.create({
      name: "Alice Admin",
      email: "admin@example.com",
      password: pwd,
      company_id: company.id,
      role: "admin",
    });
    const manager = await User.create({
      name: "Bob Manager",
      email: "manager@example.com",
      password: pwd,
      company_id: company.id,
      role: "manager",
    });
    const finance = await User.create({
      name: "Carol Finance",
      email: "finance@example.com",
      password: pwd,
      company_id: company.id,
      role: "finance",
    });
    const director = await User.create({
      name: "Dave Director",
      email: "director@example.com",
      password: pwd,
      company_id: company.id,
      role: "director",
    });
    const emp1 = await User.create({
      name: "Eve Employee",
      email: "eve@example.com",
      password: pwd,
      company_id: company.id,
      role: "employee",
    });
    const emp2 = await User.create({
      name: "Frank Employee",
      email: "frank@example.com",
      password: pwd,
      company_id: company.id,
      role: "employee",
    });

    console.log("Created users");

    // Create manager relationships
    await EmployeeManager.create({
      employee_id: emp1.id,
      manager_id: manager.id,
    });
    await EmployeeManager.create({
      employee_id: emp2.id,
      manager_id: manager.id,
    });
    console.log("Manager relationships created");

    // Create approval rules
    // Example sequential rule: manager -> finance -> director
    await ApprovalRule.create({
      company_id: company.id,
      rule_type: "sequential",
      step_order: JSON.stringify(["manager", "finance", "director"]),
      amount_threshold: 0,
    });

    // Example percentage rule for large amounts
    await ApprovalRule.create({
      company_id: company.id,
      rule_type: "percentage",
      threshold: 60,
      amount_threshold: 1000,
    });

    // Example specific approver rule (CFO) — associate to finance user id
    await ApprovalRule.create({
      company_id: company.id,
      rule_type: "specific_approver",
      approver_id: finance.id,
      amount_threshold: 5000,
    });

    console.log("Approval rules created");

    console.log("✅ Seeding completed");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed error:", err);
    process.exit(1);
  }
};

run();
