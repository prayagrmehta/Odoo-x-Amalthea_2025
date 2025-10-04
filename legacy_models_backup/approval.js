// backup of original sequelize approval model
module.exports = (sequelize, DataTypes) => {
  const Approval = sequelize.define(
    "Approval",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      expense_id: DataTypes.INTEGER,
      approver_id: DataTypes.INTEGER,
      step_no: DataTypes.INTEGER,
      status: DataTypes.STRING,
      comments: DataTypes.TEXT,
      action_date: DataTypes.DATE,
    },
    { tableName: "approvals" }
  );

  return Approval;
};
