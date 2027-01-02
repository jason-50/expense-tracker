import { useEffect, useState } from "react";
import type { Expense, Category, SummaryRow } from "./type";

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
  const [summary, setSummary] = useState<SummaryRow[]>([]);
  const [editingId, setEditingId] = useState("");
  const [editName, setEditName] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editCategoryId, setEditCategoryId] = useState("");

  async function loadSummary() {
    try {
      const res = await fetch(`${API_URL}/expenses/summary`);
      if (!res.ok) return;
      setSummary(await res.json());
    } catch {
      setFormError("Could not load summary");
    }
  }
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
        await loadSummary();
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
    if (date > today) {
      setFormError("Pick a valid date");
      return;
    }
    if (categoryId === "") {
      setFormError("Choose a category");
      return;
    }

    const expenseLoad = {
      name: name.trim(),
      amount: Number(amount.trim()),
      date: date.trim(),
      category_id: categoryId.trim(),
    };

    try {
      const res = await fetch(`${API_URL}/expenses`, {
        method: "POST",
        headers: { "Content-type": "application/json" },
        body: JSON.stringify(expenseLoad),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error);
        return;
      }
      setExpenses((prev) => [data, ...prev]);
      loadSummary();
      setAmount("");
      setCategoryId("");
      setDate("");
      setName("");
    } catch {
      setFormError("Cannot Reach Server");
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
      loadSummary();
    } catch {
      setFormError("Cannot Reach Server");
    }
  }

  function startEdit(expense: Expense) {
    setEditingId(expense.expense_id);
    setEditName(expense.name);
    setEditAmount(expense.amount);
    setEditDate(expense.date);
    setEditCategoryId(expense.category_id);
  }

  async function updateExpense(id: string) {
    setFormError("");
    const updatedExpenseLoad = {
      name: editName.trim(),
      amount: Number(editAmount),
      date: editDate,
      category_id: editCategoryId,
    };

    try {
      const res = await fetch(`${API_URL}/expenses/${id}`, {
        method: "PUT",
        headers: { "Content-type": "application/json" },
        body: JSON.stringify(updatedExpenseLoad),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error);
        return;
      }

      setExpenses((prev) => prev.map((n) => (n.expense_id === id ? data : n)));
      setEditingId("");
      loadSummary();
    } catch {
      setFormError("Cannot Reach Server");
    }
  }

  const total = summary.reduce((sum, s) => sum + Number(s.total), 0);
  const transactions = summary.reduce((sum, s) => sum + s.expense_count, 0);
  const totalCategories = summary.filter((s) => s.expense_count > 0).length;
  const sorted = [...summary].sort((a, b) => Number(b.total) - Number(a.total));
  const topCategory = sorted[0];

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
        <div className="flex items-center gap-2">
          <span className="text-base font-semibold text-gray-900">
            Expense Tracker
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button className="rounded bg-gray-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-800">
            Add Expense
          </button>
          <button className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50">
            Add Category
          </button>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700">
            P
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl grid-cols-12 items-start gap-4 p-6">
        <div className="col-span-12 grid grid-cols-4 gap-4">
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Total Expenses</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              ${total.toFixed(2)}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Transactions</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {transactions}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Categories</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {totalCategories} active{" "}
              {totalCategories <= 1 ? "category" : "categories"}
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">Top Category</p>
            <p className="mt-1 text-2xl font-semibold text-gray-900">
              {topCategory ? topCategory.category_name : "—"}
            </p>
          </div>
        </div>

        <div className="col-span-8 rounded-lg border border-gray-200 bg-white p-4">
          <h2 className="mb-3 font-medium text-gray-800">Expense History</h2>
          {loading && <p className="text-sm text-gray-500">...loading</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
          {!loading && !error && expenses.length === 0 && (
            <p className="text-sm text-gray-500">No Expenses Yet</p>
          )}
          {!loading && !error && (
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-gray-200 bg-gray-50 font-medium text-gray-600">
                  <tr>
                    <th className="p-3">Date</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody id="tableBody" className="divide-y divide-gray-100">
                  {expenses.map((expense) => (
                    <tr key={expense.expense_id} className="hover:bg-gray-50">
                      <td className="p-3 text-gray-500">
                        {editingId === expense.expense_id ? (
                          <input
                            type="date"
                            value={editDate}
                            onChange={(e) => setEditDate(e.target.value)}
                            className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-gray-500 focus:outline-none"
                          />
                        ) : (
                          expense.date
                        )}
                      </td>
                      <td className="p-3 font-medium text-gray-800">
                        {editingId === expense.expense_id ? (
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-gray-500 focus:outline-none"
                          />
                        ) : (
                          expense.name
                        )}
                      </td>
                      <td className="p-3">
                        {editingId === expense.expense_id ? (
                          <select
                            value={editCategoryId}
                            onChange={(e) => setEditCategoryId(e.target.value)}
                            className="w-full rounded border border-gray-300 bg-white px-2 py-1 text-sm focus:border-gray-500 focus:outline-none"
                          >
                            <option value="">Select Expense Category</option>
                            {categories.map((category) => (
                              <option
                                key={category.category_id}
                                value={category.category_id}
                              >
                                {category.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                            {expense.category_name}
                          </span>
                        )}
                      </td>
                      <td className="p-3 font-semibold text-gray-800">
                        {editingId === expense.expense_id ? (
                          <input
                            type="number"
                            step="0.01"
                            value={editAmount}
                            onChange={(e) => setEditAmount(e.target.value)}
                            className="w-full rounded border border-gray-300 px-2 py-1 text-sm focus:border-gray-500 focus:outline-none"
                          />
                        ) : (
                          `$${Number(expense.amount).toFixed(2)}`
                        )}
                      </td>
                      <td className="whitespace-nowrap p-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {editingId === expense.expense_id ? (
                            <button
                              onClick={() => updateExpense(expense.expense_id)}
                              className="rounded px-2 py-1 text-xs font-medium text-green-600 transition hover:bg-green-50 hover:text-green-800"
                            >
                              Done
                            </button>
                          ) : (
                            <button
                              onClick={() => startEdit(expense)}
                              className="rounded px-2 py-1 text-xs font-medium text-gray-600 transition hover:bg-gray-100 hover:text-gray-900"
                            >
                              Edit
                            </button>
                          )}
                          <button
                            onClick={() => handleDelete(expense.expense_id)}
                            className="rounded px-2 py-1 text-xs font-medium text-red-500 transition hover:bg-red-50 hover:text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="col-span-4 flex flex-col gap-4">
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <h2 className="mb-3 font-medium text-gray-800">Category Summary</h2>
            {loading && <p className="text-sm text-gray-500">...loading</p>}
            {error && <p className="text-sm text-red-600">{error}</p>}
            {!loading && !error && summary.length === 0 && (
              <p className="text-sm text-gray-500">No Summary</p>
            )}
            <div className="divide-y divide-gray-100">
              {summary.map((s) => (
                <div
                  key={s.category_id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium text-gray-800">
                      {s.category_name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {s.expense_count}{" "}
                      {s.expense_count <= 1 ? "item" : "items"}
                    </p>
                  </div>
                  <p className="font-semibold text-gray-900">
                    ${Number(s.total).toFixed(2)}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <h2 className="mb-3 font-medium text-gray-800">
              Quick Add Expense
            </h2>
            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  Name
                </label>
                <input
                  placeholder="Expense name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-gray-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-gray-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  Date
                </label>
                <input
                  max={today}
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-gray-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-600">
                  Category
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="rounded border border-gray-300 bg-white px-3 py-1.5 text-sm focus:border-gray-500 focus:outline-none"
                >
                  <option value="">Select Expense Category</option>
                  {categories.map((category) => (
                    <option
                      key={category.category_id}
                      value={category.category_id}
                    >
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="col-span-2 rounded bg-gray-900 px-4 py-1.5 text-sm font-medium text-white hover:bg-gray-800"
              >
                Add
              </button>

              {formError && (
                <p className="col-span-2 text-sm text-red-600">{formError}</p>
              )}
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
