const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const User = require("./User");
const Book = require("./Book");

const FINE_PER_DAY = 5; // ₹5 per day

const Borrow = sequelize.define(
  "Borrow",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "users", key: "id" },
      onDelete: "CASCADE",
    },
    bookId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: { model: "books", key: "id" },
      onDelete: "CASCADE",
    },
    borrowDate: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    dueDate: { type: DataTypes.DATE, allowNull: false },
    returnDate: { type: DataTypes.DATE, allowNull: true },
    status: {
      type: DataTypes.ENUM("Borrowed", "Returned", "Overdue"),
      defaultValue: "Borrowed",
    },
    fineAmount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0.0 },
    finePaid: { type: DataTypes.BOOLEAN, defaultValue: false },
    notes: { type: DataTypes.TEXT, allowNull: true },
  },
  {
    tableName: "borrows",
    timestamps: true,
    indexes: [
      { fields: ["userId"] },
      { fields: ["bookId"] },
      { fields: ["status"] },
    ],
  }
);

// Associations
User.hasMany(Borrow, { foreignKey: "userId" });
Borrow.belongsTo(User, { foreignKey: "userId" });
Book.hasMany(Borrow, { foreignKey: "bookId" });
Borrow.belongsTo(Book, { foreignKey: "bookId" });

// Class method to calculate fine
Borrow.calculateFine = (dueDate, returnDate = new Date()) => {
  if (returnDate <= dueDate) return 0;
  const days = Math.ceil((returnDate - new Date(dueDate)) / (1000 * 60 * 60 * 24));
  return days * FINE_PER_DAY;
};

module.exports = Borrow;
