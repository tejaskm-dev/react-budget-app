import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'tejaskm-react-budget-v1';

const CATEGORIES = ['Food', 'Transport', 'Housing', 'Education', 'Utilities', 'Entertainment', 'Salary', 'Other'];

const DEFAULT_STATE = {
  monthlyBudget: 25000,
  transactions: [
    { id: '1', label: 'Monthly Stipend', amount: 30000, type: 'income', category: 'Salary', date: '2026-12-01' },
    { id: '2', label: 'Hostel & Mess', amount: 7500, type: 'expense', category: 'Housing', date: '2026-12-03' },
    { id: '3', label: 'College Bus Pass', amount: 1800, type: 'expense', category: 'Transport', date: '2026-12-05' },
    { id: '4', label: 'Cloud & Domain Renewal', amount: 1200, type: 'expense', category: 'Education', date: '2026-12-10' },
    { id: '5', label: 'Groceries & Snacks', amount: 2400, type: 'expense', category: 'Food', date: '2026-12-14' },
  ],
};

function formatINR(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_STATE;
    } catch {
      return DEFAULT_STATE;
    }
  });

  const [label, setLabel] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [category, setCategory] = useState('Food');
  const [filterType, setFilterType] = useState('all');
  const [search, setSearch] = useState('');
  const [budgetInput, setBudgetInput] = useState(String(state.monthlyBudget));

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }, [state]);

  const summary = useMemo(() => {
    const income = state.transactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);
    const expenses = state.transactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
    const balance = income - expenses;
    const budgetUsedPct = state.monthlyBudget > 0 ? Math.min(100, Math.round((expenses / state.monthlyBudget) * 100)) : 0;
    const overBudget = expenses > state.monthlyBudget;
    return { income, expenses, balance, budgetUsedPct, overBudget };
  }, [state]);

  const categoryTotals = useMemo(() => {
    const map = {};
    for (const tx of state.transactions) {
      if (tx.type !== 'expense') continue;
      map[tx.category] = (map[tx.category] || 0) + tx.amount;
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [state.transactions]);

  const visibleTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.transactions.filter((tx) => {
      if (filterType !== 'all' && tx.type !== filterType) return false;
      if (q && !`${tx.label} ${tx.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [state.transactions, filterType, search]);

  function handleAddTransaction(e) {
    e.preventDefault();
    const cleanLabel = label.trim();
    const numericAmount = Number(amount);
    if (!cleanLabel || !Number.isFinite(numericAmount) || numericAmount <= 0) return;

    const nextTx = {
      id: crypto.randomUUID?.() || String(Date.now()),
      label: cleanLabel,
      amount: Math.round(numericAmount),
      type,
      category,
      date: new Date().toISOString().slice(0, 10),
    };

    setState((prev) => ({
      ...prev,
      transactions: [nextTx, ...prev.transactions],
    }));
    setLabel('');
    setAmount('');
  }

  function deleteTransaction(id) {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  }

  function updateMonthlyBudget(e) {
    e.preventDefault();
    const next = Number(budgetInput);
    if (!Number.isFinite(next) || next <= 0) return;
    setState((prev) => ({ ...prev, monthlyBudget: Math.round(next) }));
  }

  return (
    <main className="page">
      <header className="top-header">
        <div>
          <h1>Budget Tracker</h1>
          <p className="muted">Track monthly income, category expenses, and budget limits.</p>
        </div>
        <form className="budget-limit-form" onSubmit={updateMonthlyBudget}>
          <label htmlFor="budget-limit">Monthly Limit (₹)</label>
          <div className="budget-limit-row">
            <input
              id="budget-limit"
              type="number"
              min="100"
              step="100"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
            />
            <button type="submit" className="btn secondary">
              Save
            </button>
          </div>
        </form>
      </header>

      <section className="kpi-grid" aria-label="Financial summary">
        <article className="kpi-card">
          <span className="kpi-label">Net Balance</span>
          <strong className={`kpi-value ${summary.balance >= 0 ? 'pos' : 'neg'}`}>
            {formatINR(summary.balance)}
          </strong>
        </article>
        <article className="kpi-card">
          <span className="kpi-label">Total Income</span>
          <strong className="kpi-value pos">{formatINR(summary.income)}</strong>
        </article>
        <article className="kpi-card">
          <span className="kpi-label">Total Expenses</span>
          <strong className="kpi-value neg">{formatINR(summary.expenses)}</strong>
        </article>
        <article className="kpi-card">
          <span className="kpi-label">Budget Used ({summary.budgetUsedPct}%)</span>
          <strong className={`kpi-value ${summary.overBudget ? 'neg' : ''}`}>
            {formatINR(Math.max(0, state.monthlyBudget - summary.expenses))} left
          </strong>
          <div className="progress-track" aria-hidden="true">
            <div
              className={`progress-fill ${summary.overBudget ? 'over' : ''}`}
              style={{ width: `${summary.budgetUsedPct}%` }}
            />
          </div>
        </article>
      </section>

      <div className="content-grid">
        <section className="panel">
          <h2>Add Transaction</h2>
          <form className="tx-form" onSubmit={handleAddTransaction}>
            <div className="field">
              <label htmlFor="tx-label">Description</label>
              <input
                id="tx-label"
                type="text"
                placeholder="e.g. Lunch, Freelance payment"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="tx-amount">Amount (₹)</label>
                <input
                  id="tx-amount"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="500"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="tx-type">Type</label>
                <select id="tx-type" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label htmlFor="tx-cat">Category</label>
              <select id="tx-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" className="btn primary full">
              Add Transaction
            </button>
          </form>

          <h2 className="subhead">Spending by Category</h2>
          {categoryTotals.length === 0 ? (
            <p className="muted">No expenses recorded yet.</p>
          ) : (
            <ul className="cat-list">
              {categoryTotals.map(([cat, total]) => {
                const pct = summary.expenses > 0 ? Math.round((total / summary.expenses) * 100) : 0;
                return (
                  <li key={cat} className="cat-item">
                    <div className="cat-row">
                      <span>{cat}</span>
                      <span>
                        {formatINR(total)} ({pct}%)
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="panel">
          <div className="panel-header">
            <h2>Transactions ({visibleTransactions.length})</h2>
            <div className="filter-controls">
              <input
                type="search"
                placeholder="Search..."
                aria-label="Search transactions"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                aria-label="Filter by type"
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
              >
                <option value="all">All</option>
                <option value="expense">Expenses</option>
                <option value="income">Income</option>
              </select>
            </div>
          </div>

          {visibleTransactions.length === 0 ? (
            <p className="empty-box">No transactions match the current filter.</p>
          ) : (
            <ul className="tx-list">
              {visibleTransactions.map((tx) => (
                <li key={tx.id} className="tx-item">
                  <div className="tx-info">
                    <strong>{tx.label}</strong>
                    <span className="tx-meta">
                      {tx.category} · {tx.date}
                    </span>
                  </div>
                  <div className="tx-right">
                    <span className={`tx-amount ${tx.type === 'income' ? 'pos' : 'neg'}`}>
                      {tx.type === 'income' ? '+' : '-'}
                      {formatINR(tx.amount)}
                    </span>
                    <button
                      type="button"
                      className="del-btn"
                      onClick={() => deleteTransaction(tx.id)}
                      aria-label={`Delete ${tx.label}`}
                    >
                      ×
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
