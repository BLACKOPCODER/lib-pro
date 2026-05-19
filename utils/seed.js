require("dotenv").config();
const bcrypt = require("bcryptjs");
const sequelize = require("../config/database");
const User = require("../models/User");
const Book = require("../models/Book");
require("../models/Borrow");
require("../models/AuditLog");

async function seed() {
  try {
    await sequelize.authenticate();
    console.log("✅ PostgreSQL connected");
    await sequelize.sync({ alter: true });
    console.log("✅ Tables synced");

    // Admin user
    const existing = await User.scope("withPassword").findOne({ where: { email: "admin@library.com" } });
    if (!existing) {
      const hashed = await bcrypt.hash("Admin@123", 12);
      await User.create({ name: "Admin", email: "admin@library.com", password: hashed, role: "admin" });
      console.log("✅ Admin created — admin@library.com / Admin@123");
    } else {
      console.log("ℹ️  Admin already exists");
    }

    // Sample books
    const count = await Book.count();
    if (count === 0) {
      await Book.bulkCreate([
        { title: "Clean Code", author: "Robert C. Martin", isbn: "978-0-13-235088-4", category: "Programming", description: "A handbook of agile software craftsmanship. Every programmer should read this.", publisher: "Prentice Hall", publishedYear: 2008, quantity: 5, availableCopies: 5, tags: ["clean code", "refactoring", "best practices"] },
        { title: "The Pragmatic Programmer", author: "Andrew Hunt & David Thomas", isbn: "978-0-13-595705-9", category: "Programming", description: "Your journey to mastery — from journeyman to master.", publisher: "Addison-Wesley", publishedYear: 2019, quantity: 4, availableCopies: 4, tags: ["pragmatic", "software engineering"] },
        { title: "Design Patterns", author: "Gang of Four", isbn: "978-0-20-163361-5", category: "Software Engineering", description: "Elements of reusable object-oriented software. The classic patterns book.", publisher: "Addison-Wesley", publishedYear: 1994, quantity: 3, availableCopies: 3, tags: ["patterns", "oop", "architecture"] },
        { title: "Introduction to Algorithms", author: "Cormen, Leiserson, Rivest, Stein", isbn: "978-0-26-204630-5", category: "Computer Science", description: "The definitive reference for algorithms — used in universities worldwide.", publisher: "MIT Press", publishedYear: 2009, quantity: 6, availableCopies: 6, tags: ["algorithms", "data structures", "computer science"] },
        { title: "Database System Concepts", author: "Silberschatz, Korth, Sudarshan", isbn: "978-0-07-352332-3", category: "Databases", description: "The comprehensive textbook on database management systems.", publisher: "McGraw-Hill", publishedYear: 2019, quantity: 4, availableCopies: 4, tags: ["databases", "sql", "dbms"] },
        { title: "Artificial Intelligence: A Modern Approach", author: "Stuart Russell & Peter Norvig", isbn: "978-0-13-604259-4", category: "Artificial Intelligence", description: "The leading textbook in Artificial Intelligence — used by universities globally.", publisher: "Pearson", publishedYear: 2020, quantity: 3, availableCopies: 3, tags: ["ai", "machine learning", "nlp"] },
        { title: "Computer Networks", author: "Andrew S. Tanenbaum", isbn: "978-0-13-212695-3", category: "Networking", description: "A detailed exploration of computer networking fundamentals and protocols.", publisher: "Pearson", publishedYear: 2010, quantity: 5, availableCopies: 5, tags: ["networking", "protocols", "tcp/ip"] },
        { title: "Operating System Concepts", author: "Silberschatz, Galvin, Gagne", isbn: "978-1-11-856333-3", category: "Operating Systems", description: "The dinosaur book — the most widely used OS textbook.", publisher: "Wiley", publishedYear: 2018, quantity: 4, availableCopies: 4, tags: ["os", "processes", "memory management"] },
      ]);
      console.log("✅ 8 sample books seeded");
    }

    console.log("\n🎉 Setup complete!");
    console.log("   Login: admin@library.com");
    console.log("   Password: Admin@123");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed failed:", err.message);
    process.exit(1);
  }
}

seed();
