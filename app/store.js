// Hearth state: everything the household changes is kept in localStorage under
// one key, so the site works offline and remembers itself between visits.
// Nothing here ever talks to a server.

import { CATEGORIES, MONTHLY_BUDGETS, SEED_GOALS, SEED_TRANSACTIONS } from './data.js';

const KEY = 'hearth-budget-v1';

export function monthKey(dateStr) {
  return dateStr.slice(0, 7);
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function prevMonth(key) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function nextMonth(key) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function latestMonth(transactions) {
  let latest = '2026-09';
  for (const t of transactions) {
    const k = monthKey(t.date);
    if (k > latest) latest = k;
  }
  return latest;
}

function seed() {
  return {
    transactions: SEED_TRANSACTIONS.map((t) => ({ ...t })),
    budgets: { ...MONTHLY_BUDGETS },
    goals: SEED_GOALS.map((g) => ({ ...g })),
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seed();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed.transactions) || typeof parsed.budgets !== 'object' || !Array.isArray(parsed.goals)) {
      return seed();
    }
    return parsed;
  } catch {
    return seed();
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function resetState() {
  localStorage.removeItem(KEY);
  return seed();
}

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || { id, name: 'Other', color: '#7a8a80' };
}

export function money(n) {
  return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function money0(n) {
  return '$' + Math.round(n).toLocaleString('en-US');
}

export function sumWhere(transactions, type, month) {
  return transactions
    .filter((t) => t.type === type && (!month || monthKey(t.date) === month))
    .reduce((s, t) => s + t.amount, 0);
}

export function spentByCategory(transactions, month) {
  const out = {};
  for (const c of CATEGORIES) out[c.id] = 0;
  for (const t of transactions) {
    if (t.type !== 'expense') continue;
    if (month && monthKey(t.date) !== month) continue;
    out[t.cat] = (out[t.cat] || 0) + t.amount;
  }
  return out;
}

export function addTransaction(state, tx) {
  const id = 't-' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
  state.transactions.push({ id, ...tx });
  saveState(state);
  return id;
}

export function updateTransaction(state, id, tx) {
  const i = state.transactions.findIndex((t) => t.id === id);
  if (i === -1) return false;
  state.transactions[i] = { id, ...tx };
  saveState(state);
  return true;
}

export function deleteTransaction(state, id) {
  state.transactions = state.transactions.filter((t) => t.id !== id);
  saveState(state);
}

export function setBudget(state, catId, amount) {
  state.budgets[catId] = amount;
  saveState(state);
}

export function addToGoal(state, goalId, amount) {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return false;
  goal.saved = Math.min(goal.target, Math.max(0, goal.saved + amount));
  saveState(state);
  return true;
}

export function addGoal(state, goal) {
  const id = 'g-' + Date.now().toString(36);
  state.goals.push({ id, saved: 0, ...goal });
  saveState(state);
  return id;
}
