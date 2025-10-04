const Sequelize = require("sequelize");
const sequelize = require("../config/database");

const DataTypes = Sequelize.DataTypes;

const Company = require("./company")(sequelize, DataTypes);
const User = require("./user")(sequelize, DataTypes);
const EmployeeManager = require("./employeeManager")(sequelize, DataTypes);
const Expense = require("./expense")(sequelize, DataTypes);
const Approval = require("./approval")(sequelize, DataTypes);
const ApprovalRule = require("./approvalRule")(sequelize, DataTypes);

// Associations
Company.hasMany(User, { foreignKey: "company_id" });
User.belongsTo(Company, { foreignKey: "company_id" });

// Employee - Manager relationships
User.hasMany(EmployeeManager, { foreignKey: "employee_id", as: "ManagedBy" });
User.hasMany(EmployeeManager, { foreignKey: "manager_id", as: "Manages" });
EmployeeManager.belongsTo(User, { foreignKey: "employee_id", as: "Employee" });
EmployeeManager.belongsTo(User, { foreignKey: "manager_id", as: "Manager" });

// Expenses
User.hasMany(Expense, { foreignKey: "user_id" });
Expense.belongsTo(User, { foreignKey: "user_id" });

// Approvals
Expense.hasMany(Approval, { foreignKey: "expense_id" });
Approval.belongsTo(Expense, { foreignKey: "expense_id" });

User.hasMany(Approval, { foreignKey: "approver_id", as: "Approvals" });
Approval.belongsTo(User, { foreignKey: "approver_id", as: "Approver" });

// Approval rules
Company.hasMany(ApprovalRule, { foreignKey: "company_id" });
ApprovalRule.belongsTo(Company, { foreignKey: "company_id" });

module.exports = {
  sequelize,
  Sequelize,
  Company,
  User,
  EmployeeManager,
  Expense,
  Approval,
  ApprovalRule,
};
