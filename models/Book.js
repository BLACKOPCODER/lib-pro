const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Book = sequelize.define(
  "Book",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    title: { type: DataTypes.STRING(200), allowNull: false },
    author: { type: DataTypes.STRING(150), allowNull: false },
    isbn: { type: DataTypes.STRING(20), allowNull: true, unique: true },
    category: { type: DataTypes.STRING(100), allowNull: true },
    tags: { type: DataTypes.ARRAY(DataTypes.STRING), defaultValue: [] },
    description: { type: DataTypes.TEXT, allowNull: true },
    publisher: { type: DataTypes.STRING(150), allowNull: true },
    publishedYear: { type: DataTypes.INTEGER, allowNull: true },
    coverImage: { type: DataTypes.STRING, allowNull: true },
    pdfFile: { type: DataTypes.STRING, allowNull: true },
    quantity: { type: DataTypes.INTEGER, defaultValue: 1, allowNull: false },
    availableCopies: { type: DataTypes.INTEGER, defaultValue: 1 },
    totalBorrows: { type: DataTypes.INTEGER, defaultValue: 0 },
    isActive: { type: DataTypes.BOOLEAN, defaultValue: true },
  },
  {
    tableName: "books",
    timestamps: true,
    indexes: [
      { fields: ["title"] },
      { fields: ["author"] },
      { fields: ["category"] },
      { fields: ["isbn"] },
    ],
  }
);

module.exports = Book;
