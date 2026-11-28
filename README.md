# Hearth — Household Budget

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Ryzx27/household-budget-site/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Ryzx27/household-budget-site/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

Hearth is a household budget site for one family keeping its money straight. It runs entirely in the browser from static files: no account, no server, no network at all. Everything the household changes is saved to localStorage and sent nowhere.

## What it does

- **Dashboard** — the month at a glance: income, spending, what is left over, the savings rate, a donut of spending by category, the biggest budget lines, recent transactions and the nearest savings goal.
- **Transactions** — every transaction for the month, with a search box and a category filter. Add, edit or delete any of them.
- **Budgets** — a monthly budget per category, with a progress bar that turns red over its line and a plain-English guide to setting a budget that holds.
- **Planner** — savings goals with progress bars and top-ups, plus the 50/30/20 habit explained.
- **Insights** — spending over three months as a bar chart, the month in numbers (top category, daily average, biggest spend, change on last month) and the household's real 50/30/20 split, with three practical tips.

## Run it locally

```sh
cd app && python3 -m http.server 8080
```

Then open <http://localhost:8080>. The demo data is the Rivera household, September to November 2026 — two salaries, one school-age child, a rented flat. “Reset demo data” on the Transactions page restores it.

## Layout

- `app/index.html` — the shell: header, navigation, mount point.
- `app/style.css` — all styling, warm paper-and-green palette, responsive down to a phone.
- `app/data.js` — the seed data: categories, monthly budgets, savings goals, three months of transactions.
- `app/store.js` — state: localStorage persistence and every add/edit/delete.
- `app/charts.js` — the donut and bar charts, drawn on canvas by hand.
- `app/views.js` — the HTML for each page.
- `app/main.js` — the hash router and all the wiring.
- `main.ts` — the hand-in program: copies `app/` and `screenshots/` to the output and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=9x59d2et&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
