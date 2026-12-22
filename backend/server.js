const express = require('express')
const cors = require('cors')
const app = express();
const pool = require("./db");
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const dateRegex = /^\d{4}-\d{2}-\d{2}$/;

app.use(cors({
    origin: 'http://localhost:5173'
}));

app.use(express.json())

app.post("/categories" , async (req, res) => {
    try {
    const category = req.body ?? {}
    if (typeof category.name !== "string" || category.name.trim() === '') {
        return res.status(400).send("Error!, check the name")
    }
    const result = await pool.query(
        "INSERT INTO categories (name) VALUES ($1) RETURNING *",
        [category.name.trim()]
    );
    res.status(201).json(result.rows[0])
    } 
    catch(err) {
        console.error(err)
        if(err.code === "23505") {
            return res.status(409).json({
                error: "Category already exists"
            })
        }
        res.status(500).json({
            error: "Server Error"
        })
    }  
})

function validateExpense(body) {
     if (typeof body.name !== "string" || body.name.trim() === '') {
            return "Error!, check the name";
        }
        if (!Number.isFinite(body.amount) || body.amount <= 0) {
            return "Amount must be a number greater than 0";
        }
        if (Math.round(body.amount * 100) / 100 !== body.amount) {
            return "Amount can have at most 2 decimal places";
        }
        if (typeof body.date !== "string" || !dateRegex.test(body.date)) {
            return "Error!, check the date";
        }
        if (typeof body.category_id !== "string" || !uuidRegex.test(body.category_id)) {
            return "Error!, check the category_id";
        }
        return null;
}

app.post("/expenses", async (req, res) => {
    try {
        const expense = req.body ?? {};
        const problem = validateExpense(req.body ?? {})
        if (problem) return res.status(400).json({ error: problem })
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
            [expense.name.trim(), expense.amount, expense.date, expense.category_id]
            );
        res.status(201).json(inserted.rows[0]);
    }
    catch (err) {
        console.error(err);
        if (err.code === "22008") return res.status(400).json({ error: "Date is out of range" });
        if (err.code === "22003") return res.status(400).json({ error: "Amount is too large" });
        if (err.code === "22P02") return res.status(400).json({ error: "One of the values is in the wrong format" });
        if (err.code === "23503") return res.status(400).json({ error: "That category does not exist. Choose another one" });
        res.status(500).json({ error: "Server Error" });
    }
});


app.get("/categories" , async (req, res) => {
    const result = await pool.query("SELECT * FROM categories ORDER BY name")
    res.json(result.rows)   
})

app.get("/expenses", async (req, res) => {
    const result = await pool.query(`
        SELECT expenses.expense_id,
               expenses.name,
               expenses.amount,
               TO_CHAR(expenses.date, 'YYYY-MM-DD') AS date,
               expenses.category_id,
               categories.name AS category_name
        FROM expenses
        JOIN categories ON categories.category_id = expenses.category_id
        ORDER BY expenses.date DESC
    `);
    res.status(200).json(result.rows);
});

app.delete("/expenses/:id", async (req, res, next) => {
    if(!uuidRegex.test(req.params.id)) {
       return res.status(400).json({ error: "Invalid id"})
    }
    try {
        const result = await pool.query(
            "DELETE FROM expenses WHERE expense_id = $1 RETURNING *",
            [req.params.id]
        );
        if(result.rowCount === 0){
          return res.status(404).json({error: "Expense not found"})
        }
        res.sendStatus(204)
    }
    catch(err) {
        next(err)
    }   
});

app.use((req, res) => {
    res.status(404).send("Not Found")
})

app.use((err, req, res, next) => {                              
  if (err.type === "entity.parse.failed") {       
    return res.status(400).json({ error: "Body is not valid JSON" })   
  }
  console.log(err)                               
  res.status(500).json({ error: "Server error" })   
})


app.listen(3000, () => {
    console.log('Server running on port 3000');
});