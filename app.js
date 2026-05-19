require("dotenv").config();
const { validateEnv } = require("./config/env");
validateEnv();

const express = require("express");
const helmet = require("helmet");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const flash = require("connect-flash");
const methodOverride = require("method-override");
const morgan = require("morgan");
const path = require("path");
const logger = require("./utils/logger");
const sequelize = require("./config/database");
const errorHandler = require("./middleware/errorHandler");
const { generalLimiter } = require("./middleware/rateLimiter");

// Register models
require("./models/User");
require("./models/Book");
require("./models/Borrow");
require("./models/AuditLog");

const app = express();

// ── Security ──────────────────────────────────────────────
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "fonts.googleapis.com", "cdn.jsdelivr.net"],
        scriptSrc: ["'self'", "'unsafe-inline'", "cdn.jsdelivr.net"],
        fontSrc: ["'self'", "fonts.gstatic.com", "cdn.jsdelivr.net"],
        imgSrc: ["'self'", "data:", "blob:"],
      },
    },
  })
);
app.use(compression());

// ── View Engine ───────────────────────────────────────────
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ── Body Parsing ──────────────────────────────────────────
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public"), { maxAge: "1d" }));

// ── Session + Flash ───────────────────────────────────────
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000,
    },
  })
);
app.use(flash());

// ── Logging ───────────────────────────────────────────────
app.use(
  morgan("combined", {
    stream: { write: (msg) => logger.http(msg.trim()) },
    skip: (req) => req.url === "/health",
  })
);

// ── Global template locals ────────────────────────────────
app.use((req, res, next) => {
  res.locals.success = req.flash("success");
  res.locals.warning = req.flash("warning");
  res.locals.error_msg = req.flash("error");
  next();
});

// ── Rate Limiting ─────────────────────────────────────────
app.use("/api", generalLimiter);

// ── Health Check ──────────────────────────────────────────
app.get("/health", (req, res) =>
  res.json({ status: "ok", uptime: process.uptime(), timestamp: new Date() })
);

// ── Routes ────────────────────────────────────────────────
app.get("/", (req, res) => res.render("home", { title: "Home", user: null }));
app.use("/", require("./routes/authRoutes"));
app.use("/books", require("./routes/bookRoutes"));
app.use("/admin", require("./routes/adminRoutes"));

// ── 404 ───────────────────────────────────────────────────
app.use((req, res) =>
  res.status(404).render("errors/404", { title: "Not Found", user: req.user || null })
);

// ── Error Handler ─────────────────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

sequelize
  .authenticate()
  .then(() => {
    logger.info("✅ PostgreSQL connected");
    return sequelize.sync({ alter: process.env.NODE_ENV !== "production" });
  })
  .then(() => {
    app.listen(PORT, () => logger.info(`🚀 Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    logger.error("❌ DB connection failed:", err);
    process.exit(1);
  });

// ── Graceful Shutdown ─────────────────────────────────────
process.on("SIGTERM", async () => {
  logger.info("SIGTERM received. Shutting down gracefully...");
  await sequelize.close();
  process.exit(0);
});

process.on("uncaughtException", (err) => {
  logger.error("UNCAUGHT EXCEPTION:", err);
  process.exit(1);
});

process.on("unhandledRejection", (err) => {
  logger.error("UNHANDLED REJECTION:", err);
  process.exit(1);
});

module.exports = app;
