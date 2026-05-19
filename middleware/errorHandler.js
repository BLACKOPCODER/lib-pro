const AppError = require("../utils/AppError");
const logger = require("../utils/logger");

const handleSequelizeValidation = (err) => {
  const messages = err.errors.map((e) => e.message).join(". ");
  return new AppError(`Validation error: ${messages}`, 400);
};

const handleSequelizeUnique = (err) => {
  const field = err.errors?.[0]?.path || "field";
  return new AppError(`${field} already exists.`, 409);
};

const handleJWT = () => new AppError("Invalid token. Please log in again.", 401);
const handleJWTExpired = () => new AppError("Token expired. Please log in again.", 401);

const sendError = (err, req, res) => {
  logger.error({ message: err.message, stack: err.stack, url: req.originalUrl });

  if (req.accepts("html")) {
    return res.status(err.statusCode || 500).render("errors/error", {
      title: "Error",
      statusCode: err.statusCode || 500,
      message:
        process.env.NODE_ENV === "production" && !err.isOperational
          ? "Something went wrong. Please try again."
          : err.message,
      user: req.user || null,
    });
  }

  return res.status(err.statusCode || 500).json({
    status: err.status || "error",
    message: err.message,
  });
};

module.exports = (err, req, res, next) => {
  let error = { ...err, message: err.message };

  if (err.name === "SequelizeValidationError") error = handleSequelizeValidation(err);
  if (err.name === "SequelizeUniqueConstraintError") error = handleSequelizeUnique(err);
  if (err.name === "JsonWebTokenError") error = handleJWT();
  if (err.name === "TokenExpiredError") error = handleJWTExpired();
  if (!error.statusCode) error.statusCode = 500;

  sendError(error, req, res);
};
