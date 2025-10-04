// backup of original sequelize index.js
const Sequelize = require("sequelize");
const sequelize = require("../config/database");

const DataTypes = Sequelize.DataTypes;

const Company = require("./company")(sequelize, DataTypes);
const User = require("./user")(sequelize, DataTypes);
const EmployeeManager = require("./employeeManager")(sequelize, DataTypes);
const Expense = require("./expense")(sequelize, DataTypes);
const Approval = require("./approval")(sequelize, DataTypes);
const ApprovalRule = require("./approvalRule")(sequelize, DataTypes);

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
