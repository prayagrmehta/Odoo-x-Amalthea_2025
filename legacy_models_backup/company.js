// backup of original sequelize company model
module.exports = (sequelize, DataTypes) => {
  const Company = sequelize.define(
    "Company",
    {
      id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      name: DataTypes.STRING,
      currency: DataTypes.STRING,
    },
    { tableName: "companies" }
  );

  return Company;
};
