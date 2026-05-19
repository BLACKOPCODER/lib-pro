const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const User = sequelize.define(
  "User",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    name: { type: DataTypes.STRING(100), allowNull: false },
    email: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
      validate: { isEmail: true },
    },
    password: { type: DataTypes.STRING, allowNull: false },
    role: { type: DataTypes.ENUM("admin", "user"), defaultValue: "user" },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
    refreshToken: { type: DataTypes.TEXT, allowNull: true },
    lastLoginAt: { type: DataTypes.DATE, allowNull: true },
    borrowCount: { type: DataTypes.INTEGER, defaultValue: 0 },
  },
  {
    tableName: "users",
    timestamps: true,
    defaultScope: {
      attributes: { exclude: ["password", "refreshToken"] },
    },
    scopes: {
      withPassword: { attributes: {} },
    },
  }
);

module.exports = User;
