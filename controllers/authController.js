const authService = require("../services/authService");
const catchAsync = require("../utils/catchAsync");
const { setTokenCookies, clearTokenCookies } = require("../utils/tokens");
const { body, validationResult } = require("express-validator");

exports.registerPage = (req, res) =>
  res.render("auth/register", { title: "Register", errors: [], old: {} });

exports.loginPage = (req, res) =>
  res.render("auth/login", { title: "Login", errors: [], old: {} });

exports.registerValidation = [
  body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
  body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
  body("password")
    .isLength({ min: 8 }).withMessage("Password must be at least 8 characters")
    .matches(/[A-Z]/).withMessage("Password must contain an uppercase letter")
    .matches(/[0-9]/).withMessage("Password must contain a number"),
];

exports.loginValidation = [
  body("email").isEmail().normalizeEmail().withMessage("Valid email required"),
  body("password").notEmpty().withMessage("Password required"),
];

exports.register = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render("auth/register", {
      title: "Register", errors: errors.array(), old: req.body,
    });
  }
  await authService.register(req.body);
  req.flash("success", "Account created! Please login.");
  res.redirect("/login");
});

exports.login = catchAsync(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.render("auth/login", {
      title: "Login", errors: errors.array(), old: req.body,
    });
  }

  const { accessToken, refreshToken, user } = await authService.login({
    ...req.body,
    ip: req.ip,
    userAgent: req.get("user-agent"),
  });

  setTokenCookies(res, accessToken, refreshToken);

  return user.role === "admin" ? res.redirect("/admin/dashboard") : res.redirect("/books");
});

exports.logout = catchAsync(async (req, res) => {
  if (req.user) await authService.logout(req.user.id);
  clearTokenCookies(res);
  req.flash("success", "Logged out successfully.");
  res.redirect("/login");
});
