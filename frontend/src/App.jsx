import React, { useEffect, useState, useMemo } from 'react';
import {
  LayoutDashboard, TrendingUp, TrendingDown, Target, BarChart3,
  ArrowLeftRight, Search, LogOut, Plus, Pencil, Trash2, Eye,
  Wallet, Bell, Settings, CalendarDays
} from 'lucide-react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement,
  BarElement, ArcElement, Tooltip, Legend, Filler
} from 'chart.js';
import { Doughnut, Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend, Filler);

const API = 'http://localhost:8080/api';
const CATEGORIES = ['Salary', 'Freelance', 'Investment', 'Food & Dining', 'Utilities', 'Transport', 'Shopping', 'Healthcare', 'Other'];

export default function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('coinest_user') || 'null'));
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ fullName: '', email: '', password: '' });
  const [authErr, setAuthErr] = useState('');

  const [tab, setTab] = useState('dashboard');
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [summary, setSummary] = useState({
    totalIncome: 0, totalExpense: 0, balance: 0, savings: 0, financeScore: 85, expenseByCategory: {}
  });

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('ALL');
  const [filterCat, setFilterCat] = useState('ALL');

  const [txModal, setTxModal] = useState(null);
  const [detailTx, setDetailTx] = useState(null);
  const [budgetForm, setBudgetForm] = useState({
    category: 'Food & Dining',
    monthlyLimit: '',
    month: new Date().toISOString().slice(0, 7)
  });

  const loadData = async () => {
    try {
      const [tRes, bRes, sRes] = await Promise.all([
        fetch(`${API}/transactions`),
        fetch(`${API}/budgets`),
        fetch(`${API}/reports/summary`)
      ]);
      if (tRes.ok) setTransactions(await tRes.json());
      if (bRes.ok) setBudgets(await bRes.json());
      if (sRes.ok) setSummary(await sRes.json());
    } catch (e) {
      console.error('API Error:', e);
    }
  };

  useEffect(() => { if (user) loadData(); }, [user]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setAuthErr('');
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
    try {
      const res = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(authForm)
      });
      const data = await res.json();
      if (!res.ok) return setAuthErr(data.message || 'Authentication failed');
      localStorage.setItem('coinest_user', JSON.stringify(data));
      setUser(data);
    } catch {
      setAuthErr('Cannot connect to Spring Boot backend (port 8080).');
    }
  };

  const logout = () => {
    localStorage.removeItem('coinest_user');
    setUser(null);
  };

  const saveTx = async (e) => {
    e.preventDefault();
    const { mode, data } = txModal;
    const url = mode === 'edit' ? `${API}/transactions/${data.id}` : `${API}/transactions`;
    const method = mode === 'edit' ? 'PUT' : 'POST';
    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...data, amount: Number(data.amount) })
    });
    setTxModal(null);
    loadData();
  };

  const deleteTx = async (id) => {
    if (!window.confirm('Delete this transaction?')) return;
    await fetch(`${API}/transactions/${id}`, { method: 'DELETE' });
    loadData();
  };

  const saveBudget = async (e) => {
    e.preventDefault();
    await fetch(`${API}/budgets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...budgetForm, monthlyLimit: Number(budgetForm.monthlyLimit) })
    });
    setBudgetForm({ ...budgetForm, monthlyLimit: '' });
    loadData();
  };

  const deleteBudget = async (id) => {
    await fetch(`${API}/budgets/${id}`, { method: 'DELETE' });
    loadData();
  };

  const openAddTx = (type = 'EXPENSE') => {
    setTxModal({
      mode: 'add',
      data: {
        title: '', amount: '', type,
        category: type === 'INCOME' ? 'Salary' : 'Food & Dining',
        account: 'Main Account', status: 'Completed',
        date: new Date().toISOString().slice(0, 10), note: ''
      }
    });
  };

  const filteredTx = useMemo(() => {
    return transactions.filter(t => {
      const mSearch = t.title?.toLowerCase().includes(search.toLowerCase()) || t.category?.toLowerCase().includes(search.toLowerCase());
      const mType = filterType === 'ALL' || t.type === filterType;
      const mCat = filterCat === 'ALL' || t.category === filterCat;
      return mSearch && mType && mCat;
    });
  }, [transactions, search, filterType, filterCat]);

  const spentByCat = useMemo(() => {
    const map = {};
    transactions.filter(t => t.type === 'EXPENSE').forEach(t => {
      map[t.category] = (map[t.category] || 0) + Number(t.amount);
    });
    return map;
  }, [transactions]);

  // Voom Donut Chart (Orange, Navy, Soft Grey)
  const catEntries = Object.entries(summary.expenseByCategory || {});
  const totalExp = summary.totalExpense || 1;
  const donutData = {
    labels: catEntries.length ? catEntries.map(([k]) => k) : ['Food', 'Utilities', 'Other'],
    datasets: [{
      data: catEntries.length ? catEntries.map(([, v]) => v) : [45, 30, 25],
      backgroundColor: ['#f97316', '#111827', '#cbd5e1', '#fb923c', '#334155'],
      borderWidth: 0
    }]
  };

  // Voom Bar Chart (Rounded Pill Orange & Navy bars)
  const barData = {
    labels: ['Income', 'Expense', 'Balance', 'Savings'],
    datasets: [{
      label: 'Amount (₹)',
      data: [summary.totalIncome, summary.totalExpense, Math.max(0, summary.balance), summary.savings],
      backgroundColor: ['#f97316', '#111827', '#fb923c', '#334155'],
      borderRadius: 12,
      barThickness: 28
    }]
  };

  const todayDate = new Date().getDate();
  const monthLabel = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  if (!user) {
    return (
      <div className="auth-wrapper">
        <div className="auth-card">
          <div className="auth-brand"><div className="auth-logo">V</div> Voom Finance</div>
          <h2 className="auth-title">{authMode === 'login' ? 'Welcome back' : 'Create account'}</h2>
          <p className="auth-sub">{authMode === 'login' ? 'Sign in to manage your income & expenses' : 'Start tracking your finances cleanly'}</p>
          {authErr && <div className="badge badge-down" style={{ marginBottom: 14, display: 'block', padding: 10 }}>{authErr}</div>}
          <form onSubmit={handleAuth}>
            {authMode === 'register' && (
              <div className="form-group">
                <label>Full Name</label>
                <input className="input" required value={authForm.fullName} onChange={e => setAuthForm({ ...authForm, fullName: e.target.value })} placeholder="Sridhar Sekar" />
              </div>
            )}
            <div className="form-group">
              <label>Email</label>
              <input className="input" type="email" required value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })} placeholder="you@example.com" />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input className="input" type="password" required value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })} placeholder="••••••••" />
            </div>
            <button className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 6 }}>
              {authMode === 'login' ? 'Login' : 'Register'}
            </button>
          </form>
          <p style={{ marginTop: 18, fontSize: 13, textAlign: 'center', color: 'var(--text-muted)' }}>
            {authMode === 'login' ? "Don't have an account? " : 'Already have an account? '}
            <button style={{ border: 'none', background: 'none', color: 'var(--orange)', fontWeight: 700, cursor: 'pointer' }}
              onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}>
              {authMode === 'login' ? 'Register' : 'Login'}
            </button>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div>
          <div className="brand"><div className="auth-logo">V</div> Voom</div>
          {[
            ['dashboard', 'Dashboard', LayoutDashboard],
            ['income', 'Income', TrendingUp],
            ['expense', 'Expenses', TrendingDown],
            ['budgets', 'Budgets', Target],
            ['reports', 'Reports', BarChart3],
            ['history', 'Transactions', ArrowLeftRight]
          ].map(([id, label, Icon]) => (
            <button key={id} className={`nav-item ${tab === id ? 'active' : ''}`} onClick={() => setTab(id)}>
              <Icon size={18} /> {label}
            </button>
          ))}
        </div>
        <div className="sidebar-footer">
          <button className="quick-btn" onClick={() => openAddTx('EXPENSE')}>
            <Plus size={16} /> Add Expense
          </button>
        </div>
      </aside>

      {/* Main Area */}
      <main className="main-area">
        <header className="topbar">
          <div>
            <div className="page-title">
              {{
                dashboard: 'Dashboard',
                income: 'Income',
                expense: 'Expenses',
                budgets: 'Budgets',
                reports: 'Reports & Analytics',
                history: 'Transactions'
              }[tab]}
            </div>
            <div className="page-sub">Hello {user.fullName}, welcome back!</div>
          </div>

          <div className="topbar-right">
            <div className="search-box">
              <Search size={16} color="#9ca3af" />
              <input placeholder="Search anything" value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <button className="icon-circle" title="Alerts" onClick={() => setTab('budgets')}><Bell size={16} /></button>
            <button className="icon-circle" title="Logout" onClick={logout}><LogOut size={16} /></button>
            <div className="user-chip">
              <div className="avatar">{user.fullName?.[0]?.toUpperCase() || 'U'}</div>
              <div className="user-meta">
                <div className="user-name">{user.fullName}</div>
                <div className="user-role">Personal</div>
              </div>
            </div>
          </div>
        </header>

        {/* 1. DASHBOARD (Voom Layout) */}
        {tab === 'dashboard' && (
          <div className="voom-layout">
            {/* Left Main Column */}
            <div>
              {/* 3 Orange Icon KPI Cards */}
              <div className="stats-row-3">
                <div className="card kpi-card">
                  <div className="kpi-icon"><Wallet size={20} /></div>
                  <div>
                    <div className="kpi-label">Total Balance</div>
                    <div className="kpi-val">₹{summary.balance.toLocaleString('en-IN')}</div>
                  </div>
                </div>
                <div className="card kpi-card">
                  <div className="kpi-icon"><TrendingUp size={20} /></div>
                  <div>
                    <div className="kpi-label">Total Income</div>
                    <div className="kpi-val">₹{summary.totalIncome.toLocaleString('en-IN')}</div>
                  </div>
                </div>
                <div className="card kpi-card">
                  <div className="kpi-icon"><TrendingDown size={20} /></div>
                  <div>
                    <div className="kpi-label">Total Expenses</div>
                    <div className="kpi-val">₹{summary.totalExpense.toLocaleString('en-IN')}</div>
                  </div>
                </div>
              </div>

              {/* Donut + Revenue Bar Row */}
              <div className="mid-grid">
                <div className="card">
                  <div className="card-head">
                    <span className="card-title">Expense Split</span>
                    <span className="pill-select">This Month</span>
                  </div>
                  <div className="donut-wrap">
                    <Doughnut data={donutData} options={{ cutout: '72%', plugins: { legend: { display: false } } }} />
                    <div className="donut-center">
                      <small>Total Spent</small>
                      <strong>₹{summary.totalExpense.toLocaleString('en-IN')}</strong>
                    </div>
                  </div>
                  {(catEntries.length ? catEntries.slice(0, 3) : [['Food & Dining', 0], ['Utilities', 0], ['Other', 0]]).map(([cat, amt], idx) => {
                    const colors = ['#f97316', '#111827', '#cbd5e1'];
                    const pct = summary.totalExpense > 0 ? Math.round((amt / totalExp) * 100) : 0;
                    return (
                      <div className="breakdown-row" key={cat}>
                        <div className="bd-left">
                          <span className="bd-bar" style={{ background: colors[idx % 3] }} />
                          <div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{cat}</div>
                            <div style={{ fontSize: 14, fontWeight: 700 }}>₹{Number(amt).toLocaleString('en-IN')}</div>
                          </div>
                        </div>
                        <span className="bd-pct">{pct}%</span>
                      </div>
                    );
                  })}
                </div>

                <div className="card">
                  <div className="card-head">
                    <span className="card-title">Cashflow Summary</span>
                    <span className="pill-select">Overview</span>
                  </div>
                  <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>Estimated Savings</div>
                    <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--navy)' }}>₹{summary.savings.toLocaleString('en-IN')}</div>
                  </div>
                  <Bar data={barData} options={{
                    responsive: true,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, grid: { color: '#f1f5f9' } }, x: { grid: { display: false } } }
                  }} />
                </div>
              </div>

              {/* Popular Categories / Budgets Progress */}
              <div className="card" style={{ marginBottom: 20 }}>
                <div className="card-head">
                  <span className="card-title">Top Spending Categories</span>
                  <button className="pill-select" style={{ cursor: 'pointer' }} onClick={() => setTab('budgets')}>Manage</button>
                </div>
                {(catEntries.length ? catEntries.slice(0, 3) : [['Food & Dining', 0], ['Utilities', 0], ['Shopping', 0]]).map(([cat, amt], i) => {
                  const pct = summary.totalExpense > 0 ? Math.min(100, Math.round((amt / totalExp) * 100)) : 0;
                  return (
                    <div className="pop-row" key={cat}>
                      <div className="pop-meta">
                        <strong>{cat}</strong>
                        <span style={{ color: 'var(--text-muted)' }}>₹{Number(amt).toLocaleString('en-IN')}</span>
                      </div>
                      <div className="progress-track">
                        <div className={`progress-fill ${i === 1 ? 'fill-orange' : 'fill-navy'}`} style={{ width: `${Math.max(pct, 12)}%` }}>
                          {pct}%
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Recent Transactions Cards */}
              <div className="card">
                <div className="card-head">
                  <span className="card-title">Recent Transactions</span>
                  <button className="pill-select" style={{ cursor: 'pointer' }} onClick={() => setTab('history')}>View All</button>
                </div>
                <div className="cards-3">
                  {transactions.slice(0, 3).map(tx => (
                    <div className="mini-tx-card" key={tx.id}>
                      <span className={`badge ${tx.type === 'INCOME' ? 'badge-up' : 'badge-orange'}`}>{tx.category}</span>
                      <div style={{ fontWeight: 700, fontSize: 14, marginTop: 10 }}>{tx.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{tx.date}</div>
                      <div className={tx.type === 'INCOME' ? 'amt-in' : 'amt-out'} style={{ marginTop: 8, fontSize: 15 }}>
                        {tx.type === 'INCOME' ? '+' : '-'}₹{Number(tx.amount).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                  {transactions.length === 0 && (
                    <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>No transactions yet. Click "+ Add Expense" to start.</div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Sidebar Panel (Voom Highlight + Mini Calendar + Recent List) */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="card">
                <div className="card-head"><span className="card-title">Savings Highlight</span></div>
                <div className="highlight-banner">
                  <span className="highlight-tag">Finance Score</span>
                  <div style={{ fontSize: 28, fontWeight: 800 }}>{summary.financeScore}%</div>
                  <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>
                    {summary.financeScore >= 75 ? 'Healthy savings pace this month.' : 'Keep an eye on category budgets.'}
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
                    <CalendarDays size={14} /> {monthLabel}
                  </span>
                  <button className="btn-primary" style={{ padding: '7px 12px', fontSize: 12 }} onClick={() => setTab('reports')}>View Report</button>
                </div>
              </div>

              <div className="card">
                <div className="card-head"><span className="card-title">{monthLabel}</span></div>
                <table className="mini-cal">
                  <thead><tr><th>Su</th><th>Mo</th><th>Tu</th><th>We</th><th>Th</th><th>Fr</th><th>Sa</th></tr></thead>
                  <tbody>
                    {[
                      [1,2,3,4,5,6,7],
                      [8,9,10,11,12,13,14],
                      [15,16,17,18,19,20,21],
                      [22,23,24,25,26,27,28]
                    ].map((week, wi) => (
                      <tr key={wi}>
                        {week.map(d => <td key={d} className={d === todayDate ? 'today' : ''}>{d}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="card">
                <div className="card-head"><span className="card-title">Latest Activity</span></div>
                {transactions.slice(0, 3).map((tx, idx) => (
                  <div className="agenda-item" key={tx.id}>
                    <div className={`agenda-date ${idx % 2 === 0 ? 'agenda-navy' : 'agenda-orange'}`}>
                      {tx.date?.slice(8, 10) || '01'}
                      <span>{tx.type === 'INCOME' ? 'IN' : 'OUT'}</span>
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tx.title}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{tx.category} • ₹{Number(tx.amount).toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                ))}
                {transactions.length === 0 && <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>No activity yet.</div>}
              </div>
            </div>
          </div>
        )}

        {/* 2. INCOME & EXPENSE */}
        {(tab === 'income' || tab === 'expense') && (
          <div className="card">
            <div className="card-head">
              <span className="card-title">{tab === 'income' ? 'All Income Records' : 'All Expense Records'}</span>
              <button className="btn-primary" onClick={() => openAddTx(tab.toUpperCase())}>
                <Plus size={15} /> Add {tab === 'income' ? 'Income' : 'Expense'}
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Title</th><th>Category</th><th>Account</th><th>Date</th><th>Amount</th><th>Actions</th></tr></thead>
                <tbody>
                  {transactions.filter(t => t.type === tab.toUpperCase()).map(tx => (
                    <tr key={tx.id}>
                      <td><strong>{tx.title}</strong></td>
                      <td><span className="badge badge-orange">{tx.category}</span></td>
                      <td>{tx.account}</td>
                      <td>{tx.date}</td>
                      <td className={tx.type === 'INCOME' ? 'amt-in' : 'amt-out'}>₹{Number(tx.amount).toLocaleString('en-IN')}</td>
                      <td>
                        <button className="btn-sm" onClick={() => setTxModal({ mode: 'edit', data: tx })}><Pencil size={13} /></button>
                        <button className="btn-sm btn-danger" onClick={() => deleteTx(tx.id)}><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                  {transactions.filter(t => t.type === tab.toUpperCase()).length === 0 && (
                    <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No records found.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. BUDGETS */}
        {tab === 'budgets' && (
          <div className="voom-layout">
            <div className="card">
              <div className="card-head"><span className="card-title">Monthly Budget Progress</span></div>
              {budgets.map(b => {
                const spent = spentByCat[b.category] || 0;
                const pct = Math.min(100, Math.round((spent / b.monthlyLimit) * 100));
                const over = spent > b.monthlyLimit;
                return (
                  <div className="pop-row" key={b.id}>
                    <div className="pop-meta">
                      <strong>{b.category} ({b.month})</strong>
                      <span>
                        ₹{spent.toLocaleString('en-IN')} / ₹{Number(b.monthlyLimit).toLocaleString('en-IN')}
                        <button className="btn-sm btn-danger" style={{ marginLeft: 8 }} onClick={() => deleteBudget(b.id)}><Trash2 size={12} /></button>
                      </span>
                    </div>
                    <div className="progress-track">
                      <div className={`progress-fill ${over ? 'fill-danger' : 'fill-orange'}`} style={{ width: `${Math.max(pct, 8)}%` }}>
                        {pct}%
                      </div>
                    </div>
                  </div>
                );
              })}
              {budgets.length === 0 && <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No budgets set yet.</p>}
            </div>

            <div className="card">
              <div className="card-head"><span className="card-title">Set Monthly Budget</span></div>
              <form onSubmit={saveBudget}>
                <div className="form-group">
                  <label>Category</label>
                  <select className="input" value={budgetForm.category} onChange={e => setBudgetForm({ ...budgetForm, category: e.target.value })}>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Month</label>
                  <input type="month" className="input" value={budgetForm.month} onChange={e => setBudgetForm({ ...budgetForm, month: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Monthly Limit (₹)</label>
                  <input type="number" className="input" value={budgetForm.monthlyLimit} onChange={e => setBudgetForm({ ...budgetForm, monthlyLimit: e.target.value })} required placeholder="5000" />
                </div>
                <button className="btn-primary" style={{ width: '100%', justifyContent: 'center' }}>Save Budget</button>
              </form>
            </div>
          </div>
        )}

        {/* 4. REPORTS */}
        {tab === 'reports' && (
          <div className="mid-grid">
            <div className="card">
              <div className="card-head"><span className="card-title">Income vs Expense Report</span></div>
              <Bar data={barData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
            </div>
            <div className="card">
              <div className="card-head"><span className="card-title">Expense Category Share</span></div>
              <div style={{ maxWidth: 260, margin: '0 auto' }}>
                <Doughnut data={donutData} options={{ cutout: '65%', plugins: { legend: { position: 'bottom' } } }} />
              </div>
            </div>
          </div>
        )}

        {/* 5. TRANSACTIONS HISTORY */}
        {tab === 'history' && (
          <div className="card">
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
              <select style={{ width: 160 }} value={filterType} onChange={e => setFilterType(e.target.value)}>
                <option value="ALL">All Types</option>
                <option value="INCOME">Income</option>
                <option value="EXPENSE">Expense</option>
              </select>
              <select style={{ width: 180 }} value={filterCat} onChange={e => setFilterCat(e.target.value)}>
                <option value="ALL">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <button className="btn-primary" onClick={() => openAddTx('EXPENSE')}><Plus size={15} /> New Transaction</button>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Title</th><th>Type</th><th>Category</th><th>Date</th><th>Amount</th><th>Actions</th></tr></thead>
                <tbody>
                  {filteredTx.map(tx => (
                    <tr key={tx.id}>
                      <td><strong>{tx.title}</strong></td>
                      <td><span className={`badge ${tx.type === 'INCOME' ? 'badge-up' : 'badge-down'}`}>{tx.type}</span></td>
                      <td>{tx.category}</td>
                      <td>{tx.date}</td>
                      <td className={tx.type === 'INCOME' ? 'amt-in' : 'amt-out'}>₹{Number(tx.amount).toLocaleString('en-IN')}</td>
                      <td>
                        <button className="btn-sm" onClick={() => setDetailTx(tx)} title="Details"><Eye size={13} /></button>
                        <button className="btn-sm" onClick={() => setTxModal({ mode: 'edit', data: tx })}><Pencil size={13} /></button>
                        <button className="btn-sm btn-danger" onClick={() => deleteTx(tx.id)}><Trash2 size={13} /></button>
                      </td>
                    </tr>
                  ))}
                  {filteredTx.length === 0 && (
                    <tr><td colSpan="6" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>No matching transactions.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>

      {/* Add/Edit Modal */}
      {txModal && (
        <div className="modal-backdrop" onClick={() => setTxModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 16 }}>{txModal.mode === 'edit' ? 'Edit' : 'Add'} {txModal.data.type}</h3>
            <form onSubmit={saveTx}>
              <div className="form-group">
                <label>Title</label>
                <input className="input" required value={txModal.data.title} onChange={e => setTxModal({ ...txModal, data: { ...txModal.data, title: e.target.value } })} />
              </div>
              <div className="form-group">
                <label>Amount (₹)</label>
                <input type="number" className="input" required value={txModal.data.amount} onChange={e => setTxModal({ ...txModal, data: { ...txModal.data, amount: e.target.value } })} />
              </div>
              <div className="form-group">
                <label>Category</label>
                <select className="input" value={txModal.data.category} onChange={e => setTxModal({ ...txModal, data: { ...txModal.data, category: e.target.value } })}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Date</label>
                <input type="date" className="input" required value={txModal.data.date} onChange={e => setTxModal({ ...txModal, data: { ...txModal.data, date: e.target.value } })} />
              </div>
              <div className="form-group">
                <label>Note</label>
                <input className="input" value={txModal.data.note || ''} onChange={e => setTxModal({ ...txModal, data: { ...txModal.data, note: e.target.value } })} placeholder="Optional note" />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn-sm" onClick={() => setTxModal(null)}>Cancel</button>
                <button type="submit" className="btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {detailTx && (
        <div className="modal-backdrop" onClick={() => setDetailTx(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: 14 }}>Transaction Details</h3>
            <p><strong>Title:</strong> {detailTx.title}</p>
            <p><strong>Type:</strong> {detailTx.type}</p>
            <p><strong>Category:</strong> {detailTx.category}</p>
            <p><strong>Amount:</strong> ₹{Number(detailTx.amount).toLocaleString('en-IN')}</p>
            <p><strong>Account:</strong> {detailTx.account}</p>
            <p><strong>Date:</strong> {detailTx.date}</p>
            <p><strong>Status:</strong> {detailTx.status}</p>
            <p><strong>Note:</strong> {detailTx.note || '—'}</p>
            <button className="btn-navy" style={{ marginTop: 16 }} onClick={() => setDetailTx(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}