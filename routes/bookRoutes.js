const router = require("express").Router();
const ctrl = require("../controllers/bookController");
const { verifyToken, isAdmin } = require("../middleware/auth");
const { bookUpload } = require("../middleware/upload");

// Named routes BEFORE /:id
router.get("/my-borrows", verifyToken, ctrl.myBorrows);
router.post("/return/:borrowId", verifyToken, ctrl.returnBook);

// Admin book management
router.get("/admin/add", verifyToken, isAdmin, ctrl.addBookPage);
router.post("/admin/add", verifyToken, isAdmin, bookUpload, ctrl.addBook);
router.get("/admin/edit/:id", verifyToken, isAdmin, ctrl.editBookPage);
router.post("/admin/edit/:id", verifyToken, isAdmin, bookUpload, ctrl.editBook);

// General
router.get("/", verifyToken, ctrl.listBooks);
router.get("/:id", verifyToken, ctrl.bookDetails);
router.post("/:id/borrow", verifyToken, ctrl.borrowBook);
router.post("/:id/delete", verifyToken, isAdmin, ctrl.deleteBook);

module.exports = router;
