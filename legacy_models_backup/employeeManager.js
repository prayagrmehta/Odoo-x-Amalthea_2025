// backup of original sequelize employeeManager model
module.exports = (sequelize, DataTypes) => {
  const EmployeeManager = sequelize.define(
    "EmployeeManager",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      employee_id: DataTypes.INTEGER,
      manager_id: DataTypes.INTEGER,
    },
    { tableName: "employee_managers" }
  );

  return EmployeeManager;
};
