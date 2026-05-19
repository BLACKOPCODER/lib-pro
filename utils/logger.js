const { createLogger, format, transports } = require("winston");
const path = require("path");

const { combine, timestamp, errors, json, colorize, simple } = format;

const logger = createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: combine(timestamp(), errors({ stack: true }), json()),
  defaultMeta: { service: "library-ms" },
  transports: [
    new transports.Console({
      format:
        process.env.NODE_ENV === "production"
          ? combine(timestamp(), json())
          : combine(colorize(), simple()),
    }),
  ],
});

// In production, also write to files
if (process.env.NODE_ENV === "production") {
  logger.add(
    new transports.File({
      filename: path.join("logs", "error.log"),
      level: "error",
    })
  );
  logger.add(
    new transports.File({
      filename: path.join("logs", "combined.log"),
    })
  );
}

module.exports = logger;
