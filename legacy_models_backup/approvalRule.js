// backup of original sequelize approvalRule model
module.exports = (sequelize, DataTypes) => {
  const ApprovalRule = sequelize.define(
    "ApprovalRule",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      company_id: DataTypes.INTEGER,
      rule_type: DataTypes.STRING,
      threshold: DataTypes.FLOAT,
      approver_id: DataTypes.INTEGER,
      step_order: DataTypes.TEXT,
      amount_threshold: DataTypes.FLOAT,
    },
    { tableName: "approval_rules" }
  );

  return ApprovalRule;
};
