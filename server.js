const express = require("express");
const cors = require("cors");
const db = require("./db");
const PORT = process.env.PORT || 5000;

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Library Management Backend Running");
});

/* GET all books */
app.get("/books", (req, res) => {
  const sql = "SELECT * FROM books";
  db.query(sql, (err, result) => {
    if (err) return res.json(err);
    res.json(result);
  });
});

/* ADD new book */
app.post("/books", (req, res) => {
  const { title, author, category, quantity } = req.body;
  const sql =
    "INSERT INTO books (title, author, category, quantity) VALUES (?, ?, ?, ?)";

  db.query(sql, [title, author, category, quantity], (err, result) => {
    if (err) return res.json(err);
    res.json({ message: "Book added successfully" });
  });
});

/* DELETE a book */
app.delete("/books/:id", (req, res) => {
  const { id } = req.params;
  const sql = "DELETE FROM books WHERE id = ?";

  db.query(sql, [id], (err) => {
    if (err) return res.json(err);
    res.json({ message: "Book deleted successfully" });
  });
});

/* UPDATE a book */
app.put("/books/:id", (req, res) => {
  const { id } = req.params;
  const { title, author, category, quantity } = req.body;

  const sql =
    "UPDATE books SET title=?, author=?, category=?, quantity=? WHERE id=?";

  db.query(sql, [title, author, category, quantity, id], (err) => {
    if (err) return res.json(err);
    res.json({ message: "Book updated successfully" });
  });
});

// Search by title
app.get("/books/search/:keyword", (req, res) => {
  const keyword = `%${req.params.keyword}%`;
  const sql = "SELECT * FROM books WHERE title LIKE ?";

  db.query(sql, [keyword], (err, result) => {
    if (err) return res.json(err);
    res.json(result);
  });
});

// ISSUED books
app.post("/issue", (req, res) => {
  const { book_id, student_name, student_id } = req.body;

  const issueSql =
    "INSERT INTO issued_books (book_id, student_name, student_id, issue_date, status) VALUES (?, ?, ?, CURDATE(), 'issued')";

  const updateQtySql =
    "UPDATE books SET quantity = quantity - 1 WHERE id = ? AND quantity > 0";

  db.query(updateQtySql, [book_id], (err, result) => {
    if (err || result.affectedRows === 0) {
      return res.json({ message: "Book not available" });
    }

    db.query(issueSql, [book_id, student_name, student_id], (err) => {
      if (err) return res.json(err);
      res.json({ message: "Book issued successfully" });
    });
  });
});

// Return book api
app.put("/return/:id", (req, res) => {
  const { id } = req.params;

  const returnSql =
    "UPDATE issued_books SET status='returned', return_date=CURDATE() WHERE id=?";

  const getBookSql = "SELECT book_id FROM issued_books WHERE id=?";

  db.query(getBookSql, [id], (err, result) => {
    if (err || result.length === 0) return res.json(err);

    const bookId = result[0].book_id;

    db.query(returnSql, [id], (err) => {
      if (err) return res.json(err);

      db.query(
        "UPDATE books SET quantity = quantity + 1 WHERE id=?",
        [bookId],
        () => res.json({ message: "Book returned successfully" })
      );
    });
  });
});

// View Issued Books
app.get("/issued", (req, res) => {
  const sql = `
    SELECT issued_books.id, books.title, issued_books.student_name,
           issued_books.student_id, issued_books.issue_date,
           issued_books.return_date, issued_books.status
    FROM issued_books
    JOIN books ON issued_books.book_id = books.id
  `;

  db.query(sql, (err, result) => {
    if (err) return res.json(err);
    res.json(result);
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
