const bcrypt = require("bcryptjs");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const { signAccessToken, signRefreshToken } = require("../utils/tokens");
const AppError = require("../utils/AppError");

class AuthService {
  async register({ name, email, password }) {
    const existing = await User.scope("withPassword").findOne({ where: { email } });
    if (existing) throw new AppError("Email already registered.", 409);

    const hashed = await bcrypt.hash(password, 12);
    const user = await User.create({ name, email, password: hashed });

    await AuditLog.create({ userId: user.id, action: "USER_REGISTER", entity: "User", entityId: user.id });
    return user;
  }

  async login({ email, password, ip, userAgent }) {
    const user = await User.scope("withPassword").findOne({ where: { email, isActive: true } });
    if (!user) throw new AppError("Invalid credentials.", 401);

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      await AuditLog.create({ userId: user.id, action: "LOGIN_FAILED", ipAddress: ip });
      throw new AppError("Invalid credentials.", 401);
    }

    const payload = { id: user.id, role: user.role, name: user.name };
    const accessToken = signAccessToken(payload);
    const refreshToken = signRefreshToken(payload);

    await user.update({ refreshToken, lastLoginAt: new Date() });
    await AuditLog.create({
      userId: user.id, action: "LOGIN_SUCCESS",
      ipAddress: ip, userAgent,
    });

    return { accessToken, refreshToken, user: { id: user.id, name: user.name, role: user.role } };
  }

  async logout(userId) {
    await User.update({ refreshToken: null }, { where: { id: userId } });
    await AuditLog.create({ userId, action: "LOGOUT" });
  }

  async refreshTokens(refreshToken) {
    const { verifyRefreshToken, signAccessToken, signRefreshToken } = require("../utils/tokens");
    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch {
      throw new AppError("Invalid or expired refresh token.", 401);
    }

    const user = await User.scope("withPassword").findOne({
      where: { id: decoded.id, refreshToken },
    });
    if (!user) throw new AppError("Refresh token revoked.", 401);

    const payload = { id: user.id, role: user.role, name: user.name };
    const newAccess = signAccessToken(payload);
    const newRefresh = signRefreshToken(payload);
    await user.update({ refreshToken: newRefresh });

    return { accessToken: newAccess, refreshToken: newRefresh };
  }
}

module.exports = new AuthService();
