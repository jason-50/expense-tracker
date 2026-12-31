export type Expense = {expense_id: string, name: string, amount: string, date: string, category_id: string, category_name: string}
export type Category = { category_id: string; name: string };
export type SummaryRow = { category_id: string; category_name: string; expense_count: number; total: string }