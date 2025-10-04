// backup of original sequelize expense model
module.exports = (sequelize, DataTypes) => {
  const Expense = sequelize.define(
    "Expense",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      user_id: DataTypes.INTEGER,
      amount: DataTypes.FLOAT,
      currency: DataTypes.STRING,
      description: DataTypes.STRING,
      merchant: DataTypes.STRING,
      date: DataTypes.DATE,
      status: DataTypes.STRING,
      receipt_path: DataTypes.STRING,
    },
    { tableName: "expenses" }
  );

  return Expense;
};
