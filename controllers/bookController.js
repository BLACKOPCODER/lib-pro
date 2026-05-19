const bookService = require("../services/bookService");
const catchAsync = require("../utils/catchAsync");
const AppError = require("../utils/AppError");

exports.listBooks = catchAsync(async (req, res) => {
  const { search = "", category = "", page = 1 } = req.query;
  const result = await bookService.getBooks({ search, category, page });
  const categories = await bookService.getCategories();

  res.render("books/index", {
    title: "Books",
    ...result,
    search,
    category,
    categories,
    user: req.user,
  });
});

exports.bookDetails = catchAsync(async (req, res) => {
  const book = await bookService.getBookById(req.params.id);
  const { Borrow } = require("../models/Borrow");
  const userBorrow = req.user
    ? await require("../models/Borrow").findOne({
        where: { userId: req.user.id, bookId: book.id, status: "Borrowed" },
      })
    : null;

  res.render("books/details", { title: book.title, book, userBorrow, user: req.user });
});

exports.addBookPage = (req, res) =>
  res.render("admin/addBook", { title: "Add Book", errors: [], old: {}, user: req.user });

exports.addBook = catchAsync(async (req, res) => {
  await bookService.createBook(req.body, req.files);
  req.flash("success", "Book added successfully!");
  res.redirect("/books");
});

exports.editBookPage = catchAsync(async (req, res) => {
  const book = await bookService.getBookById(req.params.id);
  res.render("admin/editBook", { title: "Edit Book", book, errors: [], user: req.user });
});

exports.editBook = catchAsync(async (req, res) => {
  await bookService.updateBook(req.params.id, req.body, req.files);
  req.flash("success", "Book updated.");
  res.redirect(`/books/${req.params.id}`);
});

exports.deleteBook = catchAsync(async (req, res) => {
  await bookService.deleteBook(req.params.id, req.user.id);
  req.flash("success", "Book removed.");
  res.redirect("/books");
});

exports.borrowBook = catchAsync(async (req, res) => {
  await bookService.borrowBook(req.params.id, req.user.id);
  req.flash("success", "Book borrowed! Due in 14 days.");
  res.redirect(`/books/${req.params.id}`);
});

exports.returnBook = catchAsync(async (req, res) => {
  const { fine } = await bookService.returnBook(req.params.borrowId, req.user.id);
  const msg = fine > 0
    ? `Book returned. Fine: ₹${fine} (overdue).`
    : "Book returned successfully!";
  req.flash(fine > 0 ? "warning" : "success", msg);
  res.redirect("/books/my-borrows");
});

exports.myBorrows = catchAsync(async (req, res) => {
  const borrows = await bookService.getUserBorrows(req.user.id);
  res.render("books/myBorrows", { title: "My Borrows", borrows, user: req.user });
});
