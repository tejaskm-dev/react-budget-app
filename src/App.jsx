import { useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'tejaskm-ledger-budget-v2';

const CATEGORIES = ['Food', 'Transit', 'Housing', 'Study', 'Utilities', 'Personal', 'Income'];

const DEFAULT_STATE = {
  monthlyBudget: 18000,
  transactions: [
    { id: '1', label: 'Freelance Landing Page', amount: 22000, type: 'income', category: 'Income', date: '2026-12-02' },
    { id: '2', label: 'Hostel & Mess Fees', amount: 6800, type: 'expense', category: 'Housing', date: '2026-12-04' },
    { id: '3', label: 'Kochi1 Metro & Bus Pass', amount: 1450, type: 'expense', category: 'Transit', date: '2026-12-06' },
    { id: '4', label: 'Lab Printouts & Spiral Binding', amount: 420, type: 'expense', category: 'Study', date: '2026-12-11' },
    { id: '5', label: 'Canteen & Evening Coffee', amount: 1960, type: 'expense', category: 'Food', date: '2026-12-15' },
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
    const income = state.transactions.filter((t) => t.type === 'income').reduce((a, t) => a + t.amount, 0);
    const expenses = state.transactions.filter((t) => t.type === 'expense').reduce((a, t) => a + t.amount, 0);
    const balance = income - expenses;
    const usedPct = state.monthlyBudget > 0 ? Math.min(100, Math.round((expenses / state.monthlyBudget) * 100)) : 0;
    return { income, expenses, balance, usedPct, over: expenses > state.monthlyBudget };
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

  function handleAdd(e) {
    e.preventDefault();
    const clean = label.trim();
    const num = Number(amount);
    if (!clean || !Number.isFinite(num) || num <= 0) return;
    setState((prev) => ({
      ...prev,
      transactions: [
        {
          id: crypto.randomUUID?.() || String(Date.now()),
          label: clean,
          amount: Math.round(num),
          type,
          category,
          date: new Date().toISOString().slice(0, 10),
        },
        ...prev.transactions,
      ],
    }));
    setLabel('');
    setAmount('');
  }

  function removeTx(id) {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
  }

  function saveLimit(e) {
    e.preventDefault();
    const next = Number(budgetInput);
    if (!Number.isFinite(next) || next <= 0) return;
    setState((prev) => ({ ...prev, monthlyBudget: Math.round(next) }));
  }

  return (
    <main className="ledger-shell">
      <header className="top-bar">
        <div>
          <p className="eyebrow">PERSONAL LEDGER · DEC 2026</p>
          <h1>Monthly Budget</h1>
        </div>
        <form className="limit-form" onSubmit={saveLimit}>
          <label htmlFor="limit-input">Monthly Cap</label>
          <div className="limit-row">
            <input
              id="limit-input"
              type="number"
              min="500"
              step="100"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
            />
            <button type="submit" className="btn ghost">Update</button>
          </div>
        </form>
      </header>

      <section className="summary-strip" aria-label="Monthly totals">
        <div className="metric">
          <span className="m-label">Net Balance</span>
          <strong className={`m-val ${summary.balance >= 0 ? 'pos' : 'neg'}`}>{formatINR(summary.balance)}</strong>
        </div>
        <div className="metric">
          <span className="m-label">Income</span>
          <strong className="m-val pos">{formatINR(summary.income)}</strong>
        </div>
        <div className="metric">
          <span className="m-label">Spent</span>
          <strong className="m-val neg">{formatINR(summary.expenses)}</strong>
        </div>
        <div className="metric">
          <span className="m-label">Cap Used ({summary.usedPct}%)</span>
          <strong className="m-val">{formatINR(Math.max(0, state.monthlyBudget - summary.expenses))} left</strong>
          <div className="bar-track">
            <div className={`bar-fill ${summary.over ? 'is-over' : ''}`} style={{ width: `${summary.usedPct}%` }} />
          </div>
        </div>
      </section>

      <div className="ledger-grid">
        <section className="box">
          <h2>Record Entry</h2>
          <form className="entry-form" onSubmit={handleAdd}>
            <div className="field">
              <label htmlFor="tx-desc">Description</label>
              <input
                id="tx-desc"
                type="text"
                placeholder="e.g. Mess bill, Metro top-up"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                required
              />
            </div>
            <div className="two-col">
              <div className="field">
                <label htmlFor="tx-amt">Amount (₹)</label>
                <input
                  id="tx-amt"
                  type="number"
                  min="1"
                  placeholder="350"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="tx-kind">Type</label>
                <select id="tx-kind" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="expense">Expense</option>
                  <option value="income">Income</option>
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="tx-cat">Category</label>
              <select id="tx-cat" value={category} onChange={(e) => setCategory(e.target.value)}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn solid full">Add Entry</button>
          </form>

          <div className="breakdown">
            <h3>Spending Split</h3>
            {categoryTotals.length === 0 ? (
              <p className="muted">No expenses yet.</p>
            ) : (
              <ul className="split-list">
                {categoryTotals.map(([cat, total]) => {
                  const pct = summary.expenses > 0 ? Math.round((total / summary.expenses) * 100) : 0;
                  return (
                    <li key={cat}>
                      <div className="split-row">
                        <span>{cat}</span>
                        <span className="mono">{formatINR(total)} · {pct}%</span>
                      </div>
                      <div className="bar-track thin">
                        <div className="bar-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <section className="box">
          <div className="box-head">
            <h2>Entries ({visibleTransactions.length})</h2>
            <div className="filters">
              <input
                type="search"
                placeholder="Filter entries..."
                aria-label="Search entries"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} aria-label="Filter type">
                <option value="all">All</option>
                <option value="expense">Expenses</option>
                <option value="income">Income</option>
              </select>
            </div>
          </div>

          {visibleTransactions.length === 0 ? (
            <p className="empty-note">No entries match your filter.</p>
          ) : (
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th className="num">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visibleTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="item-col">{tx.label}</td>
                    <td><span className="cat-tag">{tx.category}</span></td>
                    <td className="mono muted">{tx.date}</td>
                    <td className={`num mono ${tx.type === 'income' ? 'pos' : 'neg'}`}>
                      {tx.type === 'income' ? '+' : '-'}{formatINR(tx.amount)}
                    </td>
                    <td className="act-col">
                      <button type="button" className="rm-btn" onClick={() => removeTx(tx.id)} aria-label={`Delete ${tx.label}`}>
                        ×
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    </main>
  );
}
