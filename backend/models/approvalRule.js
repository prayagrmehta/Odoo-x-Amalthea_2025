module.exports = (sequelize, DataTypes) => {
  const ApprovalRule = sequelize.define(
    "ApprovalRule",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      company_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      rule_type: {
        type: DataTypes.ENUM(
          "percentage",
          "specific_approver",
          "hybrid",
          "sequential"
        ),
        allowNull: false,
      },
      threshold: {
        type: DataTypes.FLOAT,
        allowNull: true,
      },
      approver_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      step_order: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      amount_threshold: {
        type: DataTypes.FLOAT,
        allowNull: true,
        defaultValue: 0,
      },
    },
    {
      tableName: "approval_rules",
    }
  );

  return ApprovalRule;
};
