const { Op } = require("sequelize");
const User = require("../models/User");
const Book = require("../models/Book");
const Borrow = require("../models/Borrow");
const AuditLog = require("../models/AuditLog");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/AppError");
const sequelize = require("../config/database");

exports.dashboard = catchAsync(async (req, res) => {
  const [
    totalBooks,
    totalUsers,
    borrowedBooks,
    overdueBooks,
    totalFines,
    recentBorrows,
    topBooks,
  ] = await Promise.all([
    Book.count({ where: { isActive: true } }),
    User.count({ where: { role: "user", isActive: true } }),
    Borrow.count({ where: { status: "Borrowed" } }),
    Borrow.count({ where: { status: "Borrowed", dueDate: { [Op.lt]: new Date() } } }),
    Borrow.sum("fineAmount", { where: { finePaid: false } }),
    Borrow.findAll({
      limit: 8,
      order: [["createdAt", "DESC"]],
      include: [{ model: User }, { model: Book }],
    }),
    Book.findAll({
      where: { isActive: true },
      order: [["totalBorrows", "DESC"]],
      limit: 5,
    }),
  ]);

  res.render("admin/dashboard", {
    title: "Dashboard",
    totalBooks,
    totalUsers,
    borrowedBooks,
    overdueBooks,
    totalFines: totalFines || 0,
    recentBorrows,
    topBooks,
    user: req.user,
  });
});

exports.allBorrows = catchAsync(async (req, res) => {
  const { status = "", page = 1 } = req.query;
  const where = status ? { status } : {};
  const limit = 20;
  const offset = (parseInt(page) - 1) * limit;

  // Mark overdue
  await Borrow.update(
    { status: "Overdue" },
    { where: { status: "Borrowed", dueDate: { [Op.lt]: new Date() } } }
  );

  const { count, rows } = await Borrow.findAndCountAll({
    where,
    include: [{ model: User }, { model: Book }],
    order: [["createdAt", "DESC"]],
    limit,
    offset,
  });

  res.render("admin/borrows", {
    title: "All Borrows",
    borrows: rows,
    total: count,
    totalPages: Math.ceil(count / limit),
    currentPage: parseInt(page),
    status,
    user: req.user,
  });
});

exports.allUsers = catchAsync(async (req, res) => {
  const users = await User.findAll({ order: [["createdAt", "DESC"]] });
  res.render("admin/users", { title: "Users", users, user: req.user });
});

exports.toggleUserStatus = catchAsync(async (req, res) => {
  const target = await User.findByPk(req.params.id);
  if (!target) throw new AppError("User not found", 404);
  if (target.role === "admin") throw new AppError("Cannot deactivate admin accounts", 403);
  await target.update({ isActive: !target.isActive });
  req.flash("success", `User ${target.isActive ? "activated" : "deactivated"}.`);
  res.redirect("/admin/users");
});

exports.markFinePaid = catchAsync(async (req, res) => {
  const borrow = await Borrow.findByPk(req.params.id);
  if (!borrow) throw new AppError("Record not found", 404);
  await borrow.update({ finePaid: true });
  req.flash("success", "Fine marked as paid.");
  res.redirect("/admin/borrows");
});

exports.auditLog = catchAsync(async (req, res) => {
  const logs = await AuditLog.findAll({
    order: [["createdAt", "DESC"]],
    limit: 100,
    include: [{ model: User, attributes: ["name", "email"] }],
  });
  res.render("admin/audit", { title: "Audit Log", logs, user: req.user });
});
