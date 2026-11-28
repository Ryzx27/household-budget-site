// Hearth router and wiring: hash routes, the month the household is looking at,
// and every form and button on the page. The site is one page per section:
//   #/                dashboard
//   #/transactions    add, edit, delete and filter transactions
//   #/budgets         set a monthly budget per category
//   #/planner         savings goals
//   #/insights        three-month trend and the 50/30/20 split
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { loadState, saveState, resetState, latestMonth, addTransaction, updateTransaction, deleteTransaction, setBudget, addToGoal, addGoal } from './store.js';
import { drawDonut, drawBars } from './charts.js';
import { dashboard, transactionsView, budgetsView, plannerView, insightsView, notFound } from './views.js';

const app = document.getElementById('app');
const state = loadState();
let month = latestMonth(state.transactions);
let filters = { cat: '', q: '' };
let editing = null;

function drawCharts() {
  const donut = document.getElementById('donut');
  if (donut) {
    try {
      const slices = JSON.parse(donut.dataset.donut || '[]');
      drawDonut(donut, slices, donut.dataset.center || '');
    } catch { /* a chart that cannot read its data stays blank */ }
  }
  const bars = document.getElementById('bars');
  if (bars) {
    try {
      drawBars(bars, JSON.parse(bars.dataset.bars || '[]'));
    } catch { /* same */ }
  }
}

function setActiveNav(route) {
  document.querySelectorAll('[data-nav]').forEach((a) => {
    a.classList.toggle('active', a.dataset.nav === route);
  });
}

function render() {
  window.__shotReady = false;
  const hash = location.hash || '#/';
  const route = hash.replace(/^#\/?/, '').split('/')[0] || 'dashboard';
  let html;
  if (route === 'dashboard') { html = dashboard(state, month); setActiveNav('dashboard'); }
  else if (route === 'transactions') { html = transactionsView(state, month, filters, editing); setActiveNav('transactions'); }
  else if (route === 'budgets') { html = budgetsView(state, month); setActiveNav('budgets'); }
  else if (route === 'planner') { html = plannerView(state); setActiveNav('planner'); }
  else if (route === 'insights') { html = insightsView(state, month); setActiveNav('insights'); }
  else { html = notFound(); setActiveNav(''); }
  app.innerHTML = html;
  drawCharts();
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function rerender() {
  saveState(state);
  render();
}

// Month arrows, edit/delete/reset buttons: one listener for the whole page.
app.addEventListener('click', (event) => {
  const nav = event.target.closest('[data-month-nav]');
  if (nav) { month = nav.dataset.monthNav; render(); return; }
  const editBtn = event.target.closest('[data-edit]');
  if (editBtn) { editing = editBtn.dataset.edit; render(); return; }
  const cancel = event.target.closest('[data-cancel-edit]');
  if (cancel) { editing = null; render(); return; }
  const del = event.target.closest('[data-delete]');
  if (del) {
    const tx = state.transactions.find((t) => t.id === del.dataset.delete);
    if (tx && window.confirm(`Delete “${tx.desc}” (${tx.amount.toFixed(2)})?`)) {
      deleteTransaction(state, del.dataset.delete);
      render();
    }
    return;
  }
  const reset = event.target.closest('[data-reset-demo]');
  if (reset) {
    if (window.confirm('Reset to the Rivera household demo data? Your changes will be lost.')) {
      const fresh = resetState();
      state.transactions = fresh.transactions;
      state.budgets = fresh.budgets;
      state.goals = fresh.goals;
      editing = null;
      month = latestMonth(state.transactions);
      render();
    }
  }
});

// All forms on the page: add/edit transaction, budget lines, goal top-ups,
// the new-goal form, and the transaction filters.
app.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.target;
  const data = new FormData(form);
  if (form.id === 'tx-form') {
    const tx = {
      date: String(data.get('date')),
      desc: String(data.get('desc')).trim(),
      cat: String(data.get('cat')),
      type: String(data.get('type')),
      amount: Math.round(Number(data.get('amount')) * 100) / 100,
    };
    if (!tx.desc || !(tx.amount > 0) || !/^\d{4}-\d{2}-\d{2}$/.test(tx.date)) return;
    const editingId = form.dataset.editing;
    if (editingId) updateTransaction(state, editingId, tx);
    else addTransaction(state, tx);
    editing = null;
    month = tx.date.slice(0, 7);
    rerender();
    return;
  }
  if (form.classList.contains('budget-form')) {
    const amount = Math.max(0, Math.round(Number(data.get('budget'))));
    setBudget(state, form.dataset.cat, amount);
    rerender();
    return;
  }
  if (form.classList.contains('goal-form')) {
    const amount = Math.round(Number(data.get('amount')));
    if (amount > 0) addToGoal(state, form.dataset.goal, amount);
    rerender();
    return;
  }
  if (form.id === 'goal-new') {
    addGoal(state, {
      name: String(data.get('name')).trim(),
      target: Math.max(1, Math.round(Number(data.get('target')))),
      note: String(data.get('note') || '').trim() || 'A new pot to fill, a little at a time.',
    });
    rerender();
  }
});

app.addEventListener('input', (event) => {
  if (event.target.id === 'filter-cat') {
    filters.cat = event.target.value;
    const keepFocus = event.target;
    render();
    const again = document.getElementById('filter-cat');
    if (again) { again.value = keepFocus.value; again.focus(); }
  }
  if (event.target.id === 'filter-q') {
    filters.q = event.target.value;
    const pos = event.target.selectionStart;
    render();
    const again = document.getElementById('filter-q');
    if (again) { again.focus(); again.setSelectionRange(pos, pos); }
  }
});

window.addEventListener('hashchange', () => { editing = null; render(); });
window.addEventListener('resize', drawCharts);
render();
