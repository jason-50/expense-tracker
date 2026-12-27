import { useEffect, useState } from "react";
import type { Expense } from "./type";


function App() {
const [expenses, setExpenses] = useState<Expense[]>([])
const [loading, setLoading] = useState(true)
const [error, setError] = useState('')

  useEffect(() => {
   async function load() {
    try {
      setLoading(true)
      const res = await fetch("http://localhost:3000/expenses");
      if(!res.ok) {
        throw new Error("Bad Response")
      }
      const data = await res.json()
      setExpenses(data)
    }
    catch {
      setError("Error Loading Data")
    }
    finally {
      setLoading(false)
    }
   }
   load()
  },[])

  return (
  <>
   <h1 className="text-3xl font-bold text-blue-600">Expense Tracker</h1>
  {loading && <p>...loading</p>}
  {error && <p>{error}</p>}
  {!loading && !error && expenses.length === 0 && <p>No Expenses Yet</p>}
  {!loading && !error && (
    <div>
    <ul>
      {expenses.map((expense) => (
        <li key={expense.expense_id}>Name: {expense.name} Category: {expense.category_name} Amount: {expense.amount} Date: {expense.date}</li>
      ))}
    </ul>
   </div>
   )}
  </>
  )
}

export default App