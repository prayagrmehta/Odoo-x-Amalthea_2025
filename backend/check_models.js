// Simple script to load models and print out the model names
const models = require("./models");

console.log("Loaded models:");
Object.keys(models).forEach((k) => {
  if (k === "sequelize" || k === "Sequelize") return;
  console.log("- " + k);
});
