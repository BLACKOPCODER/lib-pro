const { Op } = require("sequelize");
const Book = require("../models/Book");
const Borrow = require("../models/Borrow");
const User = require("../models/User");
const AuditLog = require("../models/AuditLog");
const AppError = require("../utils/AppError");
const xss = require("xss");

const BORROW_DAYS = 14;

class BookService {
  async getBooks({ search = "", category = "", page = 1, limit = 12 } = {}) {
    const where = { isActive: true };
    if (search) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { author: { [Op.iLike]: `%${search}%` } },
        { isbn: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (category) where.category = category;

    const offset = (parseInt(page) - 1) * parseInt(limit);
    const { count, rows } = await Book.findAndCountAll({
      where,
      order: [["createdAt", "DESC"]],
      limit: parseInt(limit),
      offset,
    });

    return {
      books: rows,
      total: count,
      totalPages: Math.ceil(count / limit),
      currentPage: parseInt(page),
    };
  }

  async getCategories() {
    const books = await Book.findAll({
      attributes: ["category"],
      where: { isActive: true, category: { [Op.ne]: null } },
      group: ["category"],
    });
    return books.map((b) => b.category).filter(Boolean);
  }

  async getBookById(id) {
    const book = await Book.findOne({ where: { id, isActive: true } });
    if (!book) throw new AppError("Book not found.", 404);
    return book;
  }

  async createBook(data, files) {
    const sanitized = {
      title: xss(data.title),
      author: xss(data.author),
      isbn: data.isbn ? xss(data.isbn) : null,
      category: data.category ? xss(data.category) : null,
      description: data.description ? xss(data.description) : null,
      publisher: data.publisher ? xss(data.publisher) : null,
      publishedYear: data.publishedYear ? parseInt(data.publishedYear) : null,
      quantity: parseInt(data.quantity) || 1,
      tags: data.tags ? data.tags.split(",").map((t) => t.trim()).filter(Boolean) : [],
    };
    sanitized.availableCopies = sanitized.quantity;

    if (files?.coverImage?.[0]) sanitized.coverImage = files.coverImage[0].filename;
    if (files?.pdfFile?.[0]) sanitized.pdfFile = files.pdfFile[0].filename;

    return Book.create(sanitized);
  }

  async updateBook(id, data, files) {
    const book = await this.getBookById(id);
    const updates = {};
    const fields = ["title", "author", "isbn", "category", "description", "publisher"];
    fields.forEach((f) => { if (data[f] !== undefined) updates[f] = xss(data[f]); });
    if (data.publishedYear) updates.publishedYear = parseInt(data.publishedYear);
    if (data.quantity) {
      const diff = parseInt(data.quantity) - book.quantity;
      updates.quantity = parseInt(data.quantity);
      updates.availableCopies = Math.max(0, book.availableCopies + diff);
    }
    if (data.tags) updates.tags = data.tags.split(",").map((t) => t.trim()).filter(Boolean);
    if (files?.coverImage?.[0]) updates.coverImage = files.coverImage[0].filename;
    if (files?.pdfFile?.[0]) updates.pdfFile = files.pdfFile[0].filename;

    await book.update(updates);
    return book;
  }

  async deleteBook(id, adminId) {
    const book = await this.getBookById(id);
    const activeBorrows = await Borrow.count({ where: { bookId: id, status: "Borrowed" } });
    if (activeBorrows > 0) throw new AppError("Cannot delete: book has active borrows.", 400);
    await book.update({ isActive: false });
    await AuditLog.create({ userId: adminId, action: "BOOK_DELETED", entity: "Book", entityId: id });
  }

  async borrowBook(bookId, userId) {
    const book = await this.getBookById(bookId);
    if (book.availableCopies < 1) throw new AppError("No copies available.", 400);

    const existing = await Borrow.findOne({ where: { userId, bookId, status: "Borrowed" } });
    if (existing) throw new AppError("You already have this book borrowed.", 400);

    const unpaidFines = await Borrow.findOne({
      where: { userId, fineAmount: { [Op.gt]: 0 }, finePaid: false, status: "Returned" },
    });
    if (unpaidFines) throw new AppError("Please clear outstanding fines before borrowing.", 400);

    const dueDate = new Date();
    dueDate.setDate(dueDate.getDate() + BORROW_DAYS);

    const borrow = await Borrow.create({ userId, bookId, dueDate, status: "Borrowed" });
    await book.update({
      availableCopies: book.availableCopies - 1,
      totalBorrows: book.totalBorrows + 1,
    });
    await User.increment("borrowCount", { where: { id: userId } });
    await AuditLog.create({ userId, action: "BOOK_BORROWED", entity: "Borrow", entityId: borrow.id });

    return borrow;
  }

  async returnBook(borrowId, userId) {
    const borrow = await Borrow.findOne({
      where: { id: borrowId, userId, status: "Borrowed" },
      include: [Book],
    });
    if (!borrow) throw new AppError("Borrow record not found.", 404);

    const returnDate = new Date();
    const fine = Borrow.calculateFine(borrow.dueDate, returnDate);
    const status = returnDate > borrow.dueDate ? "Overdue" : "Returned";

    await borrow.update({ status: "Returned", returnDate, fineAmount: fine });
    await borrow.Book.update({ availableCopies: borrow.Book.availableCopies + 1 });
    await AuditLog.create({ userId, action: "BOOK_RETURNED", entity: "Borrow", entityId: borrowId });

    return { borrow, fine };
  }

  async getUserBorrows(userId) {
    return Borrow.findAll({
      where: { userId },
      include: [Book],
      order: [["createdAt", "DESC"]],
    });
  }
}

module.exports = new BookService();
