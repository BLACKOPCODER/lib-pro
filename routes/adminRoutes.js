const router = require("express").Router();
const ctrl = require("../controllers/adminController");
const { verifyToken, isAdmin } = require("../middleware/auth");

router.use(verifyToken, isAdmin);

router.get("/dashboard", ctrl.dashboard);
router.get("/borrows", ctrl.allBorrows);
router.post("/borrows/:id/paid", ctrl.markFinePaid);
router.get("/users", ctrl.allUsers);
router.post("/users/:id/toggle", ctrl.toggleUserStatus);
router.get("/audit", ctrl.auditLog);

module.exports = router;
