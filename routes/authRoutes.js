// routes/authRoutes.js
const router = require("express").Router();
const ctrl = require("../controllers/authController");
const { authLimiter } = require("../middleware/rateLimiter");

router.get("/register", ctrl.registerPage);
router.post("/register", authLimiter, ctrl.registerValidation, ctrl.register);
router.get("/login", ctrl.loginPage);
router.post("/login", authLimiter, ctrl.loginValidation, ctrl.login);
router.get("/logout", ctrl.logout);

module.exports = router;
