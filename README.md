# Smart Fin

Personal finance web app: record income and expenses, follow savings goals, automate recurring payments and see where the money goes.

**Stack:** React · Vite · Tailwind CSS · Recharts · Node.js · Express · PostgreSQL

![Dashboard with balance, income and expenses](docs/dashboard.png)

*Sample data. The interface is in Spanish.*

## Features

- **Transactions:** income and expenses by category, with running totals.
- **Savings goals:** each deposit updates the goal and records the matching expense in one SQL transaction.
- **Recurring payments:** a daily job records what is due. It charges each payment once per month, even if it runs twice or in parallel, and handles days 29 to 31 in short months.
- **Reports:** expenses by category, income vs. expenses over the last six months, and rule-based insights on savings rate and spending.

![Reports with charts and insights](docs/reports.png)

## Project structure

```text
backend/
  src/controllers/   Request handling and SQL
  src/services/      Daily recurring-payments job (node-cron)
  src/database/      Schema and base categories, applied on startup
  test/              Integration tests against PostgreSQL
frontend/
  src/components/    Dashboard, goals, recurring payments and reports
  src/context/       Shared state
  src/services/      API client
```

## Run it locally

You need Node.js 22 and PostgreSQL.

1. Create the database: `createdb smart_fin`
2. Start the API (http://localhost:5000):

   ```bash
   cd backend
   cp .env.example .env   # set your PostgreSQL user and password
   npm install
   npm run dev
   ```

3. In another terminal, start the web app (http://localhost:3000):

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

If the API runs elsewhere, set `VITE_API_URL` (for example, `https://example.com/api`).

## Tests

The tests use a real PostgreSQL database and **delete its records**, so they only run if its name ends in `_test`:

```bash
createdb smart_fin_test
cd backend
DB_NAME=smart_fin_test DB_USER=postgres DB_PASSWORD=<password> npm test
```

GitHub Actions runs them, plus the frontend build, on every pull request.

## Limitations

The app is single-user and has no login, so it is meant to run locally.

---

**En español:** aplicación web de finanzas personales con movimientos, metas de ahorro, pagos recurrentes automáticos y reportes. Hecha con React, Express y PostgreSQL.
