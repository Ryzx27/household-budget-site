// Hearth views: HTML for each page, built from the household's own numbers.
// Every value is escaped before it goes into the page.

import { CATEGORIES, MONTHLY_BUDGETS } from './data.js';
import {
  categoryById,
  money,
  money0,
  monthKey,
  monthLabel,
  nextMonth,
  prevMonth,
  spentByCategory,
  sumWhere,
} from './store.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function monthBar(month) {
  return `<div class="monthbar">
    <button class="ghost" data-month-nav="${prevMonth(month)}" type="button">&larr; ${monthLabel(prevMonth(month))}</button>
    <span class="month-name">${monthLabel(month)}</span>
    <button class="ghost" data-month-nav="${nextMonth(month)}" type="button">${monthLabel(nextMonth(month))} &rarr;</button>
  </div>`;
}

function budgetBar(spent, budget) {
  const pct = budget > 0 ? Math.min(100, Math.round((spent / budget) * 100)) : 0;
  const cls = spent > budget ? 'bar over' : pct >= 85 ? 'bar warnbar' : 'bar';
  const left = budget - spent;
  const leftTxt = left >= 0 ? `${money(left)} left` : `<span class="over-txt">${money(-left)} over</span>`;
  return `<div class="${cls}"><i style="width:${pct}%"></i></div>
  <div class="subline"><span>${money(spent)} of ${money(budget)} (${pct}%)</span><span>${leftTxt}</span></div>`;
}

export function dashboard(state, month) {
  const income = sumWhere(state.transactions, 'income', month);
  const spent = sumWhere(state.transactions, 'expense', month);
  const saved = income - spent;
  const rate = income > 0 ? Math.round((saved / income) * 100) : 0;
  const byCat = spentByCategory(state.transactions, month);
  const topCats = CATEGORIES.map((c) => ({ ...c, spent: byCat[c.id] || 0 }))
    .sort((a, b) => b.spent - a.spent)
    .slice(0, 5);
  const recent = state.transactions
    .filter((t) => monthKey(t.date) === month)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 6);
  const donutSlices = CATEGORIES.map((c) => ({ label: c.name, value: byCat[c.id] || 0, color: c.color }));
  const legend = CATEGORIES.map((c) => {
    const v = byCat[c.id] || 0;
    if (v <= 0) return '';
    return `<li><span class="cat-dot" style="background:${c.color}"></span>${esc(c.name)}<span class="amt">${money(v)}</span></li>`;
  }).join('');
  const budgetRows = topCats
    .map((c) => {
      const budget = state.budgets[c.id] ?? MONTHLY_BUDGETS[c.id] ?? 0;
      return `<div class="budget-row">
        <div class="topline"><span>${esc(c.name)}</span><a href="#/budgets">Adjust</a></div>
        ${budgetBar(c.spent, budget)}
      </div>`;
    })
    .join('');
  const goal = state.goals[0];
  const goalPct = goal ? Math.round((goal.saved / goal.target) * 100) : 0;

  return `${monthBar(month)}
  <div class="stats">
    <div class="stat good"><div class="label">Income</div><div class="value">${money(income)}</div><div class="sub">${monthLabel(month)}</div></div>
    <div class="stat"><div class="label">Spent</div><div class="value">${money(spent)}</div><div class="sub">across ${CATEGORIES.filter((c) => (byCat[c.id] || 0) > 0).length} categories</div></div>
    <div class="stat ${saved >= 0 ? 'good' : 'warn'}"><div class="label">Left over</div><div class="value">${money(saved)}</div><div class="sub">income minus spending</div></div>
    <div class="stat good"><div class="label">Savings rate</div><div class="value">${rate}%</div><div class="sub">of income kept</div></div>
  </div>
  <div class="grid2">
    <section class="card">
      <h2>Where the money went</h2>
      <canvas class="chart" id="donut" width="640" height="320" data-donut='${JSON.stringify(donutSlices)}' data-center="${money0(spent)}"></canvas>
      <ul class="legend">${legend}</ul>
    </section>
    <section class="card">
      <h2>Biggest budget lines</h2>
      ${budgetRows}
      <p class="hint"><a href="#/budgets">See all budgets &rarr;</a></p>
    </section>
  </div>
  <div class="grid2" style="margin-top:16px">
    <section class="card">
      <h2>Recent spending</h2>
      <table class="tx"><tbody>
        ${recent.map((t) => `<tr><td>${esc(t.desc)}</td><td>${t.date.slice(5)}</td><td class="num ${t.type === 'expense' ? 'amount-expense' : 'amount-income'}">${t.type === 'expense' ? '−' : '+'}${money(t.amount)}</td></tr>`).join('')}
      </tbody></table>
      <p class="hint"><a href="#/transactions">All transactions &rarr;</a></p>
    </section>
    <section class="card">
      <h2>Saving towards</h2>
      ${goal ? `<p><b>${esc(goal.name)}</b> — ${money(goal.saved)} of ${money(goal.target)}</p>
      <div class="bar"><i style="width:${goalPct}%"></i></div>
      <p class="hint">${goalPct}% there. ${esc(goal.note)}</p>` : '<p>No savings goals yet.</p>'}
      <p><a class="btn ghost" href="#/planner">Open the planner &rarr;</a></p>
    </section>
  </div>`;
}

export function transactionsView(state, month, filters, editing) {
  const catOptions = ['<option value="">All categories</option>'].concat(
    CATEGORIES.map((c) => `<option value="${c.id}"${filters.cat === c.id ? ' selected' : ''}>${esc(c.name)}</option>`),
  ).join('');
  let rows = state.transactions
    .filter((t) => monthKey(t.date) === month)
    .filter((t) => !filters.cat || t.cat === filters.cat)
    .filter((t) => !filters.q || t.desc.toLowerCase().includes(filters.q.toLowerCase()))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const edit = editing ? state.transactions.find((t) => t.id === editing) : null;
  const form = `<form id="tx-form" data-editing="${edit ? esc(edit.id) : ''}">
    <div class="row">
      <label>Date<input type="date" name="date" value="${edit ? esc(edit.date) : month + '-28'}" required></label>
      <label>Description<input type="text" name="desc" value="${edit ? esc(edit.desc) : ''}" placeholder="e.g. Weekly shop — GreenMart" required maxlength="80"></label>
    </div>
    <div class="row">
      <label>Category<select name="cat">${CATEGORIES.map((c) => `<option value="${c.id}"${edit && edit.cat === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
      <label>Type<select name="type"><option value="expense"${edit && edit.type === 'expense' ? ' selected' : ''}>Expense</option><option value="income"${edit && edit.type === 'income' ? ' selected' : ''}>Income</option></select></label>
      <label>Amount ($)<input type="number" name="amount" min="0.01" step="0.01" value="${edit ? edit.amount : ''}" placeholder="0.00" required></label>
    </div>
    <div class="form-actions">
      <button type="submit">${edit ? 'Save changes' : 'Add transaction'}</button>
      ${edit ? '<button type="button" class="ghost" data-cancel-edit>Cancel edit</button>' : ''}
      <span class="hint">Saved in this browser only.</span>
    </div>
  </form>`;
  const body = rows.length
    ? rows.map((t) => {
        const cat = categoryById(t.cat);
        return `<tr>
          <td><span class="cat-dot" style="background:${cat.color}"></span>${esc(t.desc)}</td>
          <td>${t.date}</td>
          <td>${esc(cat.name)}</td>
          <td class="num ${t.type === 'expense' ? 'amount-expense' : 'amount-income'}">${t.type === 'expense' ? '−' : '+'}${money(t.amount)}</td>
          <td class="num"><button class="small ghost" type="button" data-edit="${esc(t.id)}">Edit</button>
          <button class="small danger" type="button" data-delete="${esc(t.id)}">Delete</button></td>
        </tr>`;
      }).join('')
    : `<tr><td colspan="5">Nothing matches. Try another month, category or search.</td></tr>`;

  return `${monthBar(month)}
  <section class="card"><h2>${edit ? 'Edit transaction' : 'Add a transaction'}</h2>${form}</section>
  <section class="card">
    <h2>${rows.length} transaction${rows.length === 1 ? '' : 's'} in ${monthLabel(month)}</h2>
    <div class="filters">
      <label>Category<select id="filter-cat">${catOptions}</select></label>
      <label>Search<input id="filter-q" type="search" value="${esc(filters.q)}" placeholder="Search descriptions"></label>
    </div>
    <table class="tx">
      <thead><tr><th>Description</th><th>Date</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>${body}</tbody>
    </table>
    <p style="margin-top:14px"><button class="danger" type="button" data-reset-demo>Reset demo data</button>
    <span class="hint">Restores the Rivera household's starting figures.</span></p>
  </section>`;
}

export function budgetsView(state, month) {
  const byCat = spentByCategory(state.transactions, month);
  const totalBudget = Object.values(state.budgets).reduce((s, v) => s + v, 0);
  const totalSpent = CATEGORIES.reduce((s, c) => s + (byCat[c.id] || 0), 0);
  const rows = CATEGORIES.map((c) => {
    const spent = byCat[c.id] || 0;
    const budget = state.budgets[c.id] ?? MONTHLY_BUDGETS[c.id] ?? 0;
    return `<div class="budget-row">
      <div class="topline"><span><span class="cat-dot" style="background:${c.color}"></span>${esc(c.name)}</span>
      <form class="budget-form" data-cat="${c.id}" style="display:flex;gap:6px;align-items:center">
        <span>$</span><input type="number" name="budget" min="0" step="1" value="${budget}" style="width:90px" aria-label="Monthly budget for ${esc(c.name)}">
        <button class="small" type="submit">Save</button>
      </form></div>
      ${budgetBar(spent, budget)}
    </div>`;
  }).join('');

  return `${monthBar(month)}
  <section class="card">
    <h2>Monthly budgets — ${monthLabel(month)}</h2>
    <p class="lede">Set what each category may cost. The bars show what is already spent; anything over its line turns red.</p>
    <div class="kv"><span>Budgeted in total</span><b>${money(totalBudget)}</b></div>
    <div class="kv"><span>Spent so far</span><b>${money(totalSpent)}</b></div>
    <div class="kv"><span>Still to spend</span><b>${money(totalBudget - totalSpent)}</b></div>
    ${rows}
  </section>
  <section class="card">
    <h2>How to set a budget that holds</h2>
    <p>Start from last month's real spending, not from a wish. Keep one buffer category — “Other” at $100 — so a surprise does not break the plan. If a line goes over two months running, raise the budget and cut somewhere visible, rather than pretending it will be different next month.</p>
  </section>`;
}

export function plannerView(state) {
  const goals = state.goals.map((g) => {
    const pct = g.target > 0 ? Math.min(100, Math.round((g.saved / g.target) * 100)) : 0;
    const remaining = g.target - g.saved;
    return `<div class="budget-row">
      <div class="topline"><span>${esc(g.name)}</span><span>${money(g.saved)} of ${money(g.target)}</span></div>
      <div class="bar"><i style="width:${pct}%"></i></div>
      <div class="subline"><span>${pct}% saved</span><span>${remaining > 0 ? money(remaining) + ' to go' : 'Fully funded — well done!'}</span></div>
      <p class="hint">${esc(g.note)}</p>
      <form class="goal-form" data-goal="${esc(g.id)}" style="display:flex;gap:6px">
        <input type="number" name="amount" min="1" step="1" placeholder="Amount ($)" style="width:130px" required aria-label="Amount to add to ${esc(g.name)}">
        <button class="small" type="submit">Add to goal</button>
      </form>
    </div>`;
  }).join('');
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);

  return `<section class="card">
    <h2>Savings planner</h2>
    <p class="lede">Three pots, one rule: pay the future first, on payday, before the month spends it. ${money(totalSaved)} saved towards ${money(totalTarget)} in total.</p>
    ${goals || '<p>No goals yet — add one below.</p>'}
  </section>
  <section class="card">
    <h2>Start a new goal</h2>
    <form id="goal-new">
      <div class="row">
        <label>Goal name<input type="text" name="name" placeholder="e.g. Christmas fund" required maxlength="60"></label>
        <label>Target ($)<input type="number" name="target" min="1" step="1" placeholder="1000" required></label>
      </div>
      <div class="row">
        <label>Why this one? (optional)<input type="text" name="note" placeholder="What is it for?" maxlength="140"></label>
      </div>
      <div class="form-actions"><button type="submit">Add goal</button></div>
    </form>
  </section>
  <section class="card">
    <h2>The 50/30/20 habit</h2>
    <p>Half the income covers needs, up to 30% is for wants, and at least 20% is saved or used to pay debt down. The Insights page shows where this household actually sits against that split this month.</p>
    <p><a class="btn ghost" href="#/insights">See the split &rarr;</a></p>
  </section>`;
}

export function insightsView(state, month) {
  const income = sumWhere(state.transactions, 'income', month);
  const spent = sumWhere(state.transactions, 'expense', month);
  const byCat = spentByCategory(state.transactions, month);
  const prev = prevMonth(month);
  const prevSpent = sumWhere(state.transactions, 'expense', prev);
  const prevIncome = sumWhere(state.transactions, 'income', prev);
  const change = prevSpent > 0 ? Math.round(((spent - prevSpent) / prevSpent) * 100) : 0;
  const daysInMonth = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const daily = spent / daysInMonth;
  const top = CATEGORIES.map((c) => ({ ...c, spent: byCat[c.id] || 0 })).sort((a, b) => b.spent - a.spent)[0];
  const biggest = state.transactions
    .filter((t) => t.type === 'expense' && monthKey(t.date) === month)
    .sort((a, b) => b.amount - a.amount)[0];
  const needsIds = ['housing', 'utilities', 'groceries', 'transport', 'health', 'kids'];
  const wantsIds = ['dining', 'entertainment', 'personal', 'other'];
  const needs = needsIds.reduce((s, id) => s + (byCat[id] || 0), 0);
  const wants = wantsIds.reduce((s, id) => s + (byCat[id] || 0), 0);
  const saved = Math.max(0, income - spent);
  const pct = (v) => (income > 0 ? Math.round((v / income) * 100) : 0);
  const months = [prevMonth(prev), prev, month].map((m) => ({
    label: monthLabel(m).split(' ')[0].slice(0, 3),
    value: sumWhere(state.transactions, 'expense', m),
  }));

  return `${monthBar(month)}
  <div class="grid2">
    <section class="card">
      <h2>Spending over three months</h2>
      <canvas class="chart" id="bars" width="640" height="300" data-bars='${JSON.stringify(months)}'></canvas>
      <p class="hint">Bars show total spending per month. This month is the green one.</p>
    </section>
    <section class="card">
      <h2>The month in numbers</h2>
      <div class="kv"><span>Top category</span><b>${esc(top.name)} — ${money(top.spent)}</b></div>
      <div class="kv"><span>Average day</span><b>${money(daily)} a day</b></div>
      <div class="kv"><span>Biggest single spend</span><b>${biggest ? esc(biggest.desc) + ' — ' + money(biggest.amount) : '—'}</b></div>
      <div class="kv"><span>vs ${monthLabel(prev)}</span><b>${change >= 0 ? '+' : ''}${change}% spending</b></div>
      <div class="kv"><span>Income last month</span><b>${money(prevIncome)}</b></div>
    </section>
  </div>
  <section class="card" style="margin-top:16px">
    <h2>The 50 / 30 / 20 split</h2>
    <p class="lede">Needs should take about half the income, wants up to 30%, and at least 20% should be saved. Here is this month:</p>
    <div class="rule50">
      <div class="slice"><div class="pct">${pct(needs)}%</div><b>Needs</b><div>${money(needs)}</div><div class="target">target 50%</div></div>
      <div class="slice wants"><div class="pct">${pct(wants)}%</div><b>Wants</b><div>${money(wants)}</div><div class="target">target 30%</div></div>
      <div class="slice save"><div class="pct">${pct(saved)}%</div><b>Saved</b><div>${money(saved)}</div><div class="target">target 20%</div></div>
    </div>
  </section>
  <section class="card">
    <h2>Three things worth doing</h2>
    <div class="tip"><b>Groceries run the month.</b> At ${money(byCat.groceries || 0)} they are the biggest flexible line after rent. One planned shop a week, with a list, beats five small trips.</div>
    <div class="tip"><b>Keep the buffer.</b> “Other” is budgeted at ${money(state.budgets.other || 0)} so a birthday or a broken kettle does not eat the savings.</div>
    <div class="tip"><b>Pay the goals on payday.</b> The planner moves money to the emergency fund first; what is left is what the month may spend.</div>
  </section>`;
}

export function notFound() {
  return `<h1>Not found</h1>
  <p>There is no page at this address. <a href="#/">Back to the dashboard</a>.</p>`;
}
