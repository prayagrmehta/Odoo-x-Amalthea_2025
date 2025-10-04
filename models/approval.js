module.exports = (sequelize, DataTypes) => {
  const Approval = sequelize.define(
    "Approval",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      expense_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      approver_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      step_no: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 1,
      },
      status: {
        type: DataTypes.ENUM("pending", "approved", "rejected"),
        defaultValue: "pending",
      },
      comments: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      action_date: {
        type: DataTypes.DATE,
        allowNull: true,
      },
    },
    {
      tableName: "approvals",
    }
  );

  return Approval;
};
