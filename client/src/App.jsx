import { useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { CalendarClock, Check, CircleAlert, Download, Gift, History as HistoryIcon, LayoutDashboard, Pencil, Plus, RotateCcw, Search, ShieldCheck, Trash2, X } from 'lucide-react';
import { itemsApi, statsApi } from './services/api';
import { formatCurrency } from './utils/currency';
import { calculateDeadlineDate, formatDate, todayString, urgency } from './utils/dates';
import { downloadCsv, exportItemsToCsv } from './utils/exportCsv';

const typeMeta = {
  trial: { label: 'Free trial', icon: CalendarClock, tone: 'violet' },
  return: { label: 'Return window', icon: RotateCcw, tone: 'amber' },
  gift_card: { label: 'Gift card', icon: Gift, tone: 'rose' },
  warranty: { label: 'Warranty', icon: ShieldCheck, tone: 'blue' }
};

function AppShell({ children }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/" aria-label="Nummus dashboard"><span className="brand-mark">N</span><span>Nummus</span></Link>
        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end><LayoutDashboard size={18} />Dashboard</NavLink>
          <NavLink to="/history"><HistoryIcon size={18} />Handled history</NavLink>
        </nav>
        <div className="sidebar-note"><CircleAlert size={16} /><span>Local demo<br /><b>No account required</b></span></div>
      </aside>
      <main className="page">{children}</main>
    </div>
  );
}

function Modal({ title, children, onClose }) {
  return <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
    <section className="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title" onMouseDown={e => e.stopPropagation()}>
      <div className="modal-head"><h2 id="dialog-title">{title}</h2><button className="icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
      {children}
    </section>
  </div>;
}

function ItemCard({ item, onHandle, onDelete }) {
  const meta = typeMeta[item.type];
  const Icon = meta.icon;
  const urgencyInfo = urgency(item);
  return (
    <article className={`item-card urgency-${urgencyInfo.key}`}>
      <div className={`type-icon ${meta.tone}`}><Icon size={20} /></div>
      <div className="item-main">
        <div className="item-top"><div><span className="type-label">{meta.label}</span><h3>{item.title}</h3></div><strong>{formatCurrency(item.amount, item.currency)}</strong></div>
        {item.provider && <p className="provider">{item.provider}</p>}
        <div className="item-bottom"><span className={`urgency-label ${urgencyInfo.key === '3' ? 'due-three' : urgencyInfo.key === '7' ? 'due-seven' : urgencyInfo.key}`}><CircleAlert size={13} />{urgencyInfo.label}</span><span>Due {formatDate(item.deadline)}</span></div>
      </div>
      <div className="item-actions">
        <Link className="icon-button" to={`/items/${item._id}/edit`} aria-label={`Edit ${item.title}`}><Pencil size={17} /></Link>
        <button className="icon-button" onClick={() => onDelete(item)} aria-label={`Delete ${item.title}`}><Trash2 size={17} /></button>
        <button className="handle-button" onClick={() => onHandle(item)}><Check size={16} />Mark handled</button>
      </div>
    </article>
  );
}

function EmptyState({ filtered, onReset, onSeed, seeding }) {
  if (filtered) {
    return (
      <div className="empty-state">
        <div className="empty-icon"><Search size={24} /></div>
        <h2>No matching items</h2>
        <p>Try another search or clear the current filters.</p>
        <button className="secondary-button" onClick={onReset}>Reset filters</button>
      </div>
    );
  }
  return (
    <div className="empty-state">
      <div className="empty-icon"><Check size={24} /></div>
      <h2>Nothing at risk right now</h2>
      <p>Add a trial, return window, gift card, or warranty to get started.</p>
      <div className="empty-actions">
        <Link className="primary-button" to="/items/new"><Plus size={17} />Add your first item</Link>
        <button className="secondary-button" onClick={onSeed} disabled={seeding}>{seeding ? 'Loading samples...' : 'Load sample data'}</button>
      </div>
    </div>
  );
}

function Dashboard() {
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState({ moneyAtRisk: 0, moneySaved: 0, activeCount: 0, overdueCount: 0 });
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [handleItem, setHandleItem] = useState(null);
  const [deleteItem, setDeleteItem] = useState(null);

  async function load() {
    setLoading(true); setError('');
    try {
      const [itemsData, statsData] = await Promise.all([itemsApi.list({ status: 'active' }), statsApi()]);
      setItems(itemsData); setStats(statsData);
      return true;
    } catch (e) {
      setError(e.response?.data?.message || 'Could not load your dashboard.');
      return false;
    }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function loadSamples() {
    setSeeding(true);
    setError('');
    try {
      await itemsApi.seed();
      if (await load()) setToast('Sample data loaded successfully.');
    } catch (e) {
      setError(e.response?.data?.message || 'Could not load sample data.');
    } finally {
      setSeeding(false);
    }
  }

  async function confirmHandle(outcome) {
    await itemsApi.handle(handleItem._id, outcome);
    setHandleItem(null); await load();
  }
  async function confirmDelete() {
    await itemsApi.remove(deleteItem._id);
    setDeleteItem(null); await load();
  }

  const normalizedSearch = search.trim().toLowerCase();
  const visibleItems = items.filter(item => {
    const matchesType = !filter || item.type === filter;
    const matchesSearch = !normalizedSearch
      || item.title.toLowerCase().includes(normalizedSearch)
      || (item.provider || '').toLowerCase().includes(normalizedSearch);
    const matchesUrgency = !overdueOnly || urgency(item).key === 'overdue';
    return matchesType && matchesSearch && matchesUrgency;
  });
  const filtersActive = Boolean(filter || overdueOnly || search.trim());
  const groups = [
    { key: 'overdue', title: 'Overdue', items: visibleItems.filter(i => urgency(i).key === 'overdue') },
    { key: '3', title: 'Due soon', items: visibleItems.filter(i => urgency(i).key === '3') },
    { key: '7', title: 'Next 7 days', items: visibleItems.filter(i => urgency(i).key === '7') },
    { key: 'later', title: 'Later', items: visibleItems.filter(i => urgency(i).key === 'later') }
  ];

  return (
    <>
      <header className="page-header"><div><p className="eyebrow">Your money, protected</p><h1>Dashboard</h1></div><div className="header-actions"><button className="secondary-button export-button" onClick={() => downloadCsv(exportItemsToCsv(visibleItems))} disabled={!visibleItems.length}><Download size={16} />Export CSV</button><Link className="primary-button" to="/items/new"><Plus size={18} />Add item</Link></div></header>
      {error && <div className="error-banner">{error}<button onClick={load}>Try again</button></div>}
      {toast && <div className="success-toast" role="status">{toast}</div>}
      <section className="stats-grid" aria-label="Financial summary">
        <article className="stat-card featured"><span>Money at risk</span><strong>{formatCurrency(stats.moneyAtRisk, 'INR')}</strong><small>{stats.activeCount} active items</small></article>
        <article className="stat-card"><span>Money saved</span><strong>{formatCurrency(stats.moneySaved, 'INR')}</strong><small>From handled items</small></article>
        <article className="stat-card"><span>Active items</span><strong>{stats.activeCount}</strong><small>Needs your attention</small></article>
        <article className="stat-card"><span>Overdue</span><strong>{stats.overdueCount}</strong><small>Past deadline</small></article>
      </section>
      <div className="filter-toolbar">
        <label className="search-control"><Search size={17} /><span className="sr-only">Search by title or store</span><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search by title or store..." /></label>
        <div className="filters" aria-label="Filter by item type">
          <button className={!filter ? 'active' : ''} aria-pressed={!filter} onClick={() => setFilter('')}>All types</button>
          {Object.entries(typeMeta).map(([key, meta]) => <button key={key} className={filter === key ? 'active' : ''} aria-pressed={filter === key} onClick={() => setFilter(key)}>{meta.label}</button>)}
          <button className={`overdue-filter ${overdueOnly ? 'active' : ''}`} aria-pressed={overdueOnly} onClick={() => setOverdueOnly(value => !value)}>Overdue only</button>
        </div>
      </div>
      {loading ? <div className="loading">Loading your items...</div> : visibleItems.length === 0 ? <EmptyState filtered={filtersActive} onReset={() => { setFilter(''); setSearch(''); setOverdueOnly(false); }} onSeed={loadSamples} seeding={seeding} /> :
        <div className="urgency-list">{groups.filter(g => g.items.length).map(group => <section key={group.key} className="urgency-section"><div className="section-heading"><h2>{group.title}</h2><span>{group.items.length}</span></div>{group.items.map(item => <ItemCard key={item._id} item={item} onHandle={setHandleItem} onDelete={setDeleteItem} />)}</section>)}</div>}
      {handleItem && <HandleDialog item={handleItem} onClose={() => setHandleItem(null)} onConfirm={confirmHandle} />}
      {deleteItem && <Modal title="Delete item?" onClose={() => setDeleteItem(null)}><p className="modal-copy">This will permanently remove <b>{deleteItem.title}</b>. This action cannot be undone.</p><div className="modal-actions"><button className="secondary-button" onClick={() => setDeleteItem(null)}>Cancel</button><button className="danger-button" onClick={confirmDelete}>Delete item</button></div></Modal>}
    </>
  );
}

function HandleDialog({ item, onClose, onConfirm }) {
  const [outcome, setOutcome] = useState(item.type === 'trial' ? 'cancelled' : item.type === 'return' ? 'returned' : item.type === 'gift_card' ? 'used' : 'other');
  const options = [{ value: 'cancelled', label: 'Cancelled' }, { value: 'returned', label: 'Returned' }, { value: 'used', label: 'Used' }, { value: 'other', label: 'Other' }];
  return <Modal title="Mark item handled" onClose={onClose}><p className="modal-copy">Confirm how you handled <b>{item.title}</b>. The saved amount will be added to your history.</p><label className="field-label">Outcome<select value={outcome} onChange={e => setOutcome(e.target.value)}>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label><div className="modal-actions"><button className="secondary-button" onClick={onClose}>Cancel</button><button className="primary-button" onClick={() => onConfirm(outcome)}><Check size={16} />Confirm handled</button></div></Modal>;
}

function ItemForm({ item, onSaved }) {
  const navigate = useNavigate();
  const [form, setForm] = useState(item ? {
    title: item.title, type: item.type, amount: item.amount, currency: item.currency,
    deadlineMode: item.deadlineMode, deadline: item.deadline?.slice(0, 10),
    startDate: item.startDate?.slice(0, 10) || todayString(),
    durationValue: item.durationValue ?? item.durationDays ?? 7,
    durationUnit: item.durationUnit || 'days', notes: item.notes || '', provider: item.provider || ''
  } : {
    title: '', type: 'trial', amount: '', currency: 'INR', deadlineMode: 'fixed',
    deadline: todayString(), startDate: todayString(), durationValue: 7,
    durationUnit: 'days', notes: '', provider: ''
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function update(key, value) { setForm(v => ({ ...v, [key]: value })); setErrors(e => ({ ...e, [key]: '' })); }
  function calculatedDeadline() {
    if (form.deadlineMode === 'fixed') return form.deadline;
    return calculateDeadlineDate(form.startDate, form.durationValue, form.durationUnit);
  }
  function validate() {
    const next = {};
    if (!form.title.trim()) next.title = 'Title is required';
    if (form.amount === '' || Number(form.amount) < 0) next.amount = 'Enter a valid amount';
    if (!/^[A-Za-z]{3}$/.test(form.currency)) next.currency = 'Use a three-letter code';
    if (form.deadlineMode === 'fixed' && !form.deadline) next.deadline = 'Choose a deadline';
    if (form.deadlineMode === 'duration' && !form.startDate) next.startDate = 'Choose a start date';
    if (form.deadlineMode === 'duration' && (!Number.isInteger(Number(form.durationValue)) || Number(form.durationValue) < 1)) next.durationValue = 'Enter a positive whole number';
    setErrors(next);
    return Object.keys(next).length === 0;
  }
  async function submit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = { ...form, amount: Number(form.amount), currency: form.currency.toUpperCase() };
      if (item) await itemsApi.update(item._id, payload); else await itemsApi.create(payload);
      onSaved?.(); navigate('/');
    } catch (e) {
      const fieldErrors = {};
      (e.response?.data?.errors || []).forEach(x => { fieldErrors[x.field] = x.message; });
      setErrors(fieldErrors); if (!Object.keys(fieldErrors).length) setErrors({ submit: e.response?.data?.message || 'Could not save item.' });
    } finally { setSaving(false); }
  }

  return (
    <form className="item-form" onSubmit={submit} noValidate>
      {errors.submit && <div className="error-banner">{errors.submit}</div>}
      <section className="form-section"><h2>Item details</h2>
        <label className="field">Title<input value={form.title} onChange={e => update('title', e.target.value)} placeholder="e.g. Adobe free trial" />{errors.title && <small>{errors.title}</small>}</label>
        <label className="field">Type<select value={form.type} onChange={e => update('type', e.target.value)}>{Object.entries(typeMeta).map(([key, meta]) => <option value={key} key={key}>{meta.label}</option>)}</select></label>
        <div className="field-row"><label className="field">Amount at stake<input type="number" min="0" step="0.01" value={form.amount} onChange={e => update('amount', e.target.value)} placeholder="0" />{errors.amount && <small>{errors.amount}</small>}</label><label className="field currency-field">Currency<input value={form.currency} maxLength={3} onChange={e => update('currency', e.target.value.toUpperCase())} />{errors.currency && <small>{errors.currency}</small>}</label></div>
        <div className="field-row"><label className="field">Provider / store<input value={form.provider} onChange={e => update('provider', e.target.value)} placeholder="Optional" /></label><label className="field">Notes<input value={form.notes} onChange={e => update('notes', e.target.value)} placeholder="Policy or reminder" /></label></div>
      </section>
      <section className="form-section"><h2>Deadline</h2>
        <div className="mode-toggle"><button type="button" className={form.deadlineMode === 'fixed' ? 'active' : ''} onClick={() => update('deadlineMode', 'fixed')}>Fixed date</button><button type="button" className={form.deadlineMode === 'duration' ? 'active' : ''} onClick={() => update('deadlineMode', 'duration')}>Start date + duration</button></div>
        {form.deadlineMode === 'fixed' ? <label className="field">Exact deadline<input type="date" value={form.deadline} onChange={e => update('deadline', e.target.value)} />{errors.deadline && <small>{errors.deadline}</small>}</label> :
          <div className="field-row duration-row"><label className="field">Start date<input type="date" value={form.startDate} onChange={e => update('startDate', e.target.value)} />{errors.startDate && <small>{errors.startDate}</small>}</label><label className="field">Duration<input type="number" min="1" step="1" value={form.durationValue} onChange={e => update('durationValue', e.target.value)} />{errors.durationValue && <small>{errors.durationValue}</small>}</label><label className="field">Unit<select value={form.durationUnit} onChange={e => update('durationUnit', e.target.value)}><option value="days">Days</option><option value="months">Months</option><option value="years">Years</option></select></label></div>}
        {calculatedDeadline() && <div className="deadline-preview"><CalendarClock size={18} /><div><span>Calculated deadline</span><strong>{formatDate(calculatedDeadline())}</strong></div></div>}
      </section>
      <div className="form-actions"><Link className="secondary-button" to="/">Cancel</Link><button className="primary-button" type="submit" disabled={saving}>{saving ? 'Saving...' : item ? 'Save changes' : 'Add item'}</button></div>
    </form>
  );
}

function NewItem() { return <><header className="page-header"><div><p className="eyebrow">Add to your watchlist</p><h1>New item</h1></div></header><ItemForm /></>; }
function EditItem() {
  const { id } = useParams(); const [item, setItem] = useState(null); const [error, setError] = useState('');
  useEffect(() => { itemsApi.get(id).then(setItem).catch(e => setError(e.response?.data?.message || 'Could not load item')); }, [id]);
  if (error) return <div className="error-banner">{error}</div>;
  if (!item) return <div className="loading">Loading item...</div>;
  return <><header className="page-header"><div><p className="eyebrow">Update deadline details</p><h1>Edit item</h1></div></header><ItemForm item={item} /></>;
}

function History() {
  const [items, setItems] = useState([]); const [stats, setStats] = useState({ moneySaved: 0 }); const [loading, setLoading] = useState(true);
  useEffect(() => { Promise.all([itemsApi.list({ status: 'handled' }), statsApi()]).then(([i, s]) => { setItems(i); setStats(s); }).finally(() => setLoading(false)); }, []);
  return <><header className="page-header"><div><p className="eyebrow">Completed actions</p><h1>Handled history</h1></div></header><section className="history-summary"><span>Money saved</span><strong>{formatCurrency(stats.moneySaved, 'INR')}</strong><small>{items.length} handled items</small></section>{loading ? <div className="loading">Loading history...</div> : items.length === 0 ? <div className="empty-state"><div className="empty-icon"><HistoryIcon size={24} /></div><h2>No handled items yet</h2><p>Items you mark handled will appear here.</p></div> : <div className="history-list">{items.map(item => { const meta = typeMeta[item.type]; const Icon = meta.icon; return <article className="history-card" key={item._id}><div className={`type-icon ${meta.tone}`}><Icon size={20} /></div><div><span className="type-label">{meta.label}</span><h3>{item.title}</h3><p>{item.handledOutcome} on {formatDate(item.handledAt)}</p></div><strong>{formatCurrency(item.amount, item.currency)}</strong></article>; })}</div>}</>;
}

export default function App() {
  return <AppShell><Routes><Route path="/" element={<Dashboard />} /><Route path="/items/new" element={<NewItem />} /><Route path="/items/:id/edit" element={<EditItem />} /><Route path="/history" element={<History />} /></Routes></AppShell>;
}
