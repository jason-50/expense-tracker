import express, { type Response, type NextFunction, type Request } from "express";
import cors from "cors";
const app = express();
import pool from "./db";
import { DatabaseError } from "pg";
const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;


app.use(
  cors({
    origin: "http://localhost:5173",
  }),
);

app.use(express.json());

function validateExpense(body: Record<string, unknown>) {
  const today = new Date().toISOString().slice(0, 10);
  if (typeof body.name !== "string" || body.name.trim() === "") {
    return "Error!, check the name";
  }
  if (typeof body.amount !== "number" || !Number.isFinite(body.amount) || body.amount <= 0) {
    return "Amount must be a number greater than 0";
  }
  if (Math.round(body.amount * 100) / 100 !== body.amount) {
    return "Amount can have at most 2 decimal places";
  }
  if (typeof body.date !== "string" || !dateRegex.test(body.date)) {
    return "Error!, check the date";
  }
  if (body.date > today) {
    return "Date cannot be in the future"
  }
  if (
    typeof body.category_id !== "string" ||
    !uuidRegex.test(body.category_id)
  ) {
    return "Error!, check the category_id";
  }
  return null;
}

const dbErrors: Record<string, string> = {
  "22008": "Date is out of range",
  "22003": "Amount is too large",
  "22P02": "One of the values is in the wrong format",
  "23503": "That category does not exist. Choose another one",
};


const columns: Record<string, string> = {
  date: "expenses.date",
  amount: "expenses.amount",
  name: "expenses.name",
};

const orders = ["asc", "desc"];

function sendDbError(err: unknown, res: Response) {
  console.error(err);
  if(err instanceof DatabaseError && err.code) {
  const message = dbErrors[err.code];
  if (message) return res.status(400).json({ error: message });
}
  res.status(500).json({ error: "Server Error" });
}

app.post("/categories", async (req, res) => {
  try {
    const category = req.body ?? {};
    if (typeof category.name !== "string" || category.name.trim() === "") {
      return res.status(400).json({ error: "Name is required" });
    }
    const result = await pool.query(
      "INSERT INTO categories (name) VALUES ($1) RETURNING *",
      [category.name.trim()],
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    if(err instanceof DatabaseError) {
    if (err.code === "23505") {
      return res.status(409).json({
        error: "Category already exists",
      });
    }
    }
    res.status(500).json({
      error: "Server Error",
    });
  }
});

app.post("/expenses", async (req, res) => {
  try {
    const expense = req.body ?? {};
    const problem = validateExpense(expense);
    if (problem) return res.status(400).json({ error: problem });
    const inserted = await pool.query(
      `WITH inserted AS (
             INSERT INTO expenses (name, amount, date, category_id)
             VALUES ($1, $2, $3, $4)
             RETURNING *
            )
            SELECT inserted.expense_id, inserted.name, inserted.amount,
            TO_CHAR(inserted.date, 'YYYY-MM-DD') AS date,
            inserted.category_id, categories.name AS category_name
            FROM inserted
            JOIN categories ON categories.category_id = inserted.category_id`,
      [expense.name.trim(), expense.amount, expense.date, expense.category_id],
    );
    res.status(201).json(inserted.rows[0]);
  } catch (err) {
    sendDbError(err, res);
  }
});

app.get("/categories", async (req, res) => {
  const result = await pool.query("SELECT * FROM categories ORDER BY name");
  res.json(result.rows);
});

app.get("/expenses", async (req, res) => {
  const sort = req.query.sort ?? "date";
  const order = req.query.order ?? "desc";

  if (typeof sort !== "string" || !Object.hasOwn(columns, sort) || typeof order !== "string" || !orders.includes(order)) {
    return res.status(400).json({ error: "Invalid sort or order" });
  }

  const result = await pool.query(`
        SELECT expenses.expense_id,
               expenses.name,
               expenses.amount,
               TO_CHAR(expenses.date, 'YYYY-MM-DD') AS date,
               expenses.category_id,
               categories.name AS category_name
        FROM expenses
        JOIN categories ON categories.category_id = expenses.category_id
        ORDER BY ${columns[sort]} ${order}, expenses.expense_id
    `);
  res.status(200).json(result.rows);
});

app.get("/expenses/summary", async (req, res, next) => {
  try {
    const result = await pool.query(`
      SELECT categories.category_id, categories.name AS category_name,
             COUNT(expenses.expense_id)::int AS expense_count,
             COALESCE(SUM(expenses.amount), 0.00) AS total
      FROM categories
      LEFT JOIN expenses ON expenses.category_id = categories.category_id
      GROUP BY categories.category_id, categories.name
      ORDER BY total DESC
    `);
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

app.put("/expenses/:id", async (req, res) => {
  if (!uuidRegex.test(req.params.id)) {
    return res.status(400).json({ error: "Invalid id" });
  }
  const expense = req.body ?? {};
  const problem = validateExpense(expense);
  if (problem) return res.status(400).json({ error: problem });
  try {
    const updated = await pool.query(
      `WITH updated AS(
            UPDATE expenses 
            SET name = $1, amount = $2, date = $3, category_id = $4
            WHERE expense_id = $5
            RETURNING *
        )
        SELECT updated.expense_id, updated.name, updated.amount,
            TO_CHAR(updated.date, 'YYYY-MM-DD') AS date,
            updated.category_id, categories.name AS category_name
            FROM updated
            JOIN categories ON categories.category_id = updated.category_id`,
      [
        expense.name.trim(),
        expense.amount,
        expense.date,
        expense.category_id,
        req.params.id,
      ],
    );
    if (updated.rows.length === 0) {
      return res.status(404).json({ error: "Expense not found" });
    }
    res.json(updated.rows[0]);
  } catch (err) {
    sendDbError(err, res);
  }
});

app.delete("/expenses/:id", async (req, res, next) => {
  if (!uuidRegex.test(req.params.id)) {
    return res.status(400).json({ error: "Invalid id" });
  }
  try {
    const result = await pool.query(
      "DELETE FROM expenses WHERE expense_id = $1 RETURNING *",
      [req.params.id],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Expense not found" });
    }
    res.sendStatus(204);
  } catch (err) {
    next(err);
  }
});

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof SyntaxError && "type" in err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Body is not valid JSON" });
  }
  console.log(err);
  res.status(500).json({ error: "Server error" });
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});