module.exports = (sequelize, DataTypes) => {
  const EmployeeManager = sequelize.define(
    "EmployeeManager",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      employee_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      manager_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
    },
    {
      tableName: "employees_managers",
      timestamps: true,
    }
  );

  return EmployeeManager;
};
