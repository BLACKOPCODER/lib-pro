const { verifyAccessToken, verifyRefreshToken, signAccessToken, setTokenCookies } = require("../utils/tokens");
const User = require("../models/User");
const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

exports.verifyToken = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (!token) {
      // Try refresh token rotation
      const refresh = req.cookies.refreshToken;
      if (!refresh) return res.redirect("/login");
      return exports.rotateToken(req, res, next, refresh);
    }

    const decoded = verifyAccessToken(token);
    req.user = decoded;
    return next();
  } catch (err) {
    const refresh = req.cookies.refreshToken;
    if (refresh) return exports.rotateToken(req, res, next, refresh);
    res.clearCookie("token");
    return res.redirect("/login");
  }
};

exports.rotateToken = async (req, res, next, refreshToken) => {
  try {
    const decoded = verifyRefreshToken(refreshToken);
    const user = await User.scope("withPassword").findOne({
      where: { id: decoded.id, refreshToken },
    });
    if (!user) {
      res.clearCookie("token");
      res.clearCookie("refreshToken");
      return res.redirect("/login");
    }

    const { signRefreshToken } = require("../utils/tokens");
    const payload = { id: user.id, role: user.role, name: user.name };
    const newAccess = signAccessToken(payload);
    const newRefresh = signRefreshToken(payload);
    await user.update({ refreshToken: newRefresh });
    setTokenCookies(res, newAccess, newRefresh);

    req.user = payload;
    return next();
  } catch {
    res.clearCookie("token");
    res.clearCookie("refreshToken");
    return res.redirect("/login");
  }
};

exports.optionalAuth = async (req, res, next) => {
  try {
    const token = req.cookies.token;
    if (token) req.user = verifyAccessToken(token);
  } catch {}
  next();
};

exports.isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return next(new AppError("Access denied. Admins only.", 403));
  }
  next();
};

exports.isUser = (req, res, next) => {
  if (!req.user) return next(new AppError("Please login.", 401));
  next();
};
