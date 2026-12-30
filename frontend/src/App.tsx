import { useEffect, useState } from "react";
import type { Expense, Category } from "./type";

const API_URL = import.meta.env.VITE_API_URL;

function App() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [formError, setFormError] = useState("");
  const today = new Date().toISOString().slice(0, 10);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${API_URL}/expenses`);
        const catRes = await fetch(`${API_URL}/categories`);
        if (!res.ok || !catRes.ok) {
          throw new Error("Bad Response");
        }
        setExpenses(await res.json());
        setCategories(await catRes.json());
      } catch {
        setError("Error Loading Data");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

   async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError("");

    if (name.trim() === "") {
      setFormError("Expense name is empty");
      return;
    }
    if (Number(amount) <= 0) {
      setFormError("Amount must be greater than 0");
      return;
    }
    if (date === "") {
      setFormError("Date is empty");
      return;
    }
    if(date > today) {
      setFormError("Pick a valid date");
      return;
    }
    if (categoryId === "") {
      setFormError("Choose a category");
      return;
    }

    console.log({ name, amount: Number(amount), date, categoryId });

    const expenseLoad = {
      name: name.trim(),
      amount: Number(amount.trim()),
      date: date.trim(),
      category_id: categoryId.trim()
    }
    
    try {
    const res = await fetch(`${API_URL}/expenses`, {
      method: "POST",
      headers: {"Content-type": "application/json"},
      body: JSON.stringify(expenseLoad),
    })
     const data = await res.json()
     if(!res.ok) {
        setFormError(data.error)
        return
     }
    setExpenses((prev) => [data, ...prev])
    setAmount('')
    setCategoryId('')
    setDate('')
    setName('')
    }
    catch {
      setFormError("Server Error")
    }
  }

async function handleDelete(id: string) {
  setFormError("");
  try {
    const res = await fetch(`${API_URL}/expenses/${id}`, {
      method: "DELETE",
    });

    if (!res.ok) {
      const data = await res.json();
      setFormError(data.error);
      return;
    }

    setExpenses((prev) => prev.filter((n) => n.expense_id !== id));
  } catch {
    setFormError("Cannot Reach Server");
  }
}

  return (
    <>
      <h1 className="text-3xl font-bold text-blue-600">Expense Tracker</h1>
      {loading && <p>...loading</p>}
      {error && <p>{error}</p>}
      {!loading && !error && expenses.length === 0 && <p>No Expenses Yet</p>}
      {!loading && !error && (
        <ul>
          {expenses.map((expense) => (
            <li key={expense.expense_id}>
              Name: {expense.name} Category: {expense.category_name} Amount: {expense.amount} Date: {expense.date}
              <button className="border rounded px-2 py-1" onClick={() => handleDelete(expense.expense_id)}>X</button>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleSubmit}>
        <input value={name} onChange={(e) => setName(e.target.value)} className="border rounded px-2 py-1"/>
        <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="border rounded px-2 py-1"/>
        <input max={today} type="date" value={date} onChange={(e) => setDate(e.target.value)} className="border rounded px-2 py-1"/>
        <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Select Expense Category</option>
          {categories.map((category) => (
            <option key={category.category_id} value={category.category_id}>
              {category.name}
            </option>
          ))}
        </select>
        <button className="border rounded px-2 py-1">Add</button>
        {formError && <p>{formError}</p>}
      </form>
    </>
  );
}

export default App;