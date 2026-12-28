// Pruebas de integración: usan una base PostgreSQL real (ver README, sección Pruebas).
// Borran todos los movimientos, así que solo corren si el nombre de la base termina en _test.
const { test, before, beforeEach, after } = require('node:test');
const assert = require('node:assert/strict');

if (!/_test$/.test(process.env.DB_NAME || '')) {
  throw new Error('Define DB_NAME con una base de pruebas cuyo nombre termine en _test.');
}

const app = require('../src/app');
const { initDatabase, pool, query } = require('../src/config/database');
const { processRecurringForDate } = require('../src/services/cronService');

let server;
let base;

const request = async (method, path, body) => {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
};

before(async () => {
  await initDatabase();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}/api`;
});

beforeEach(() =>
  query('TRUNCATE transactions, savings_goals, savings_deposits, recurring_transactions, recurring_logs RESTART IDENTITY CASCADE')
);

after(async () => {
  server?.close();
  await pool.end();
});

test('registra una transacción con su categoría y su fecha', async () => {
  const { body: categories } = await request('GET', '/transactions/categories');
  const food = categories.find((c) => c.name === 'Comida');
  const { status, body } = await request('POST', '/transactions', {
    description: 'Despensa', amount: 350.5, type: 'expense', category_id: food.id, date: '2026-05-10',
  });
  assert.equal(status, 201);
  assert.equal(body.category_name, 'Comida');
  assert.equal(body.amount, '350.50');
  assert.equal(body.date, '2026-05-10');
});

test('rechaza montos y tipos no válidos', async () => {
  for (const change of [{ amount: -5 }, { amount: 'abc' }, { type: 'otro' }]) {
    const { status } = await request('POST', '/transactions', {
      description: 'X', amount: 10, type: 'expense', ...change,
    });
    assert.equal(status, 400);
  }
});

test('un aporte actualiza la meta una sola vez y registra el egreso', async () => {
  const { body: goal } = await request('POST', '/goals', {
    name: 'Vacaciones', target_amount: 1000, deadline: '2027-01-01',
  });
  const { body: updated } = await request('POST', `/goals/${goal.id}/deposits`, { amount: 250 });
  assert.equal(updated.current_amount, '250.00');
  assert.equal(updated.progress_percentage, '25.00');
  const { body: transactions } = await request('GET', '/transactions');
  assert.equal(transactions.length, 1);
  assert.equal(transactions[0].type, 'expense');
});

test('pausar una recurrente conserva los datos de su categoría', async () => {
  const { body: categories } = await request('GET', '/transactions/categories');
  const { body: created } = await request('POST', '/recurring', {
    description: 'Streaming', amount: 200, type: 'expense', category_id: categories[0].id, day_of_month: 5,
  });
  const { body: paused } = await request('PATCH', `/recurring/${created.id}/toggle`, { is_active: false });
  assert.equal(paused.is_active, false);
  assert.equal(paused.category_name, categories[0].name);
});

test('el proceso manual usa la fecha pedida, sin desfase de zona horaria', async () => {
  await request('POST', '/recurring', { description: 'Renta', amount: 100, type: 'expense', day_of_month: 15 });
  const { body } = await request('POST', '/recurring/trigger-cron', { date: '2026-05-15' });
  assert.equal(body.processed, 1);
  const { body: transactions } = await request('GET', '/transactions');
  assert.equal(transactions[0].date, '2026-05-15');
});

test('una recurrente se cobra una vez al mes aunque el proceso corra en paralelo', async () => {
  await request('POST', '/recurring', { description: 'Luz', amount: 100, type: 'expense', day_of_month: 15 });
  const day = new Date(2026, 4, 15);
  await Promise.all([processRecurringForDate(day), processRecurringForDate(day)]);
  await processRecurringForDate(day);
  const { body: transactions } = await request('GET', '/transactions');
  assert.equal(transactions.length, 1);
});

test('el último día de un mes corto cobra también los días 29 a 31', async () => {
  await request('POST', '/recurring', { description: 'Agua', amount: 100, type: 'expense', day_of_month: 31 });
  const { processed } = await processRecurringForDate(new Date(2026, 1, 28));
  assert.equal(processed, 1);
});
