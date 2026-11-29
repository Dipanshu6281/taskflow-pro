import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import mongoose from 'mongoose';

test('TaskFlow API: authentication, task lifecycle and account isolation', { timeout: 90000 }, async t => {
  const dbName = 'taskflow_test_' + randomBytes(8).toString('hex');
  const uri = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27017';
  const conn = await mongoose.createConnection(uri, { dbName, serverSelectionTimeoutMS: 10000 }).asPromise();
  const child = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, MONGODB_URI: uri, MONGODB_DB_NAME: dbName, JWT_SECRET: randomBytes(32).toString('hex'), PORT: '0' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk; });
  t.after(async () => {
    try {
      if (child.exitCode === null && child.signalCode === null) {
        const closed = once(child, 'exit');
        child.kill();
        await closed;
      }
      await conn.dropDatabase();
    } finally { await conn.close(); }
  });
  const base = await new Promise((resolve, reject) => {
    let out = '';
    const timer = setTimeout(() => reject(new Error('Server startup timeout: ' + stderr)), 20000);
    child.stdout.on('data', chunk => {
      out += chunk;
      const match = out.match(/TaskFlow ready on port (\d+)/);
      if (match) { clearTimeout(timer); resolve('http://127.0.0.1:' + match[1]); }
    });
    child.once('error', e => { clearTimeout(timer); reject(e); });
    child.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited: ' + code + ' ' + stderr)); });
  });
  async function request(path, method = 'GET', body, token) {
    const res = await fetch(base + '/api/' + path, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10000)
    });
    return { status: res.status, body: await res.json() };
  }
  const password = 'Test-only-password-42';
  const a = { email: 'alpha@example.test', password };
  const b = { email: 'beta@example.test', password };
  assert.equal((await request('tasks')).status, 401);
  assert.equal((await request('auth/register', 'POST', {})).status, 400);
  const registered = await request('auth/register', 'POST', a);
  assert.equal(registered.status, 200);
  assert.ok(registered.body.token);
  assert.equal((await request('auth/register', 'POST', a)).status, 409);
  assert.equal((await request('auth/login', 'POST', { ...a, password: 'wrong-password' })).status, 401);
  const loggedIn = await request('auth/login', 'POST', a);
  assert.equal(loggedIn.status, 200);
  const token = loggedIn.body.token;
  const other = await request('auth/register', 'POST', b);
  assert.equal(other.status, 200);
  const otherToken = other.body.token;
  const created = await request('tasks', 'POST', { title: 'Portfolio test', priority: 'High', due: '2030-01-01' }, token);
  assert.equal(created.status, 201);
  assert.equal(created.body.priority, 'High');
  assert.equal(created.body.status, 'Todo');
  const id = created.body._id;
  assert.equal((await request('tasks', 'GET', undefined, token)).body.length, 1);
  assert.equal((await request('tasks', 'GET', undefined, otherToken)).body.length, 0);
  assert.equal((await request('tasks/' + id, 'PATCH', { status: 'Done' }, otherToken)).status, 404);
  assert.equal((await request('tasks/' + id, 'DELETE', undefined, otherToken)).status, 404);
  assert.equal((await request('tasks/' + id, 'PATCH', { priority: 'invalid' }, token)).status, 400);
  const updated = await request('tasks/' + id, 'PATCH', { status: 'Done', priority: 'Low' }, token);
  assert.equal(updated.status, 200);
  assert.equal(updated.body.status, 'Done');
  assert.equal(updated.body.priority, 'Low');
  assert.equal((await request('tasks/' + id, 'DELETE', undefined, token)).status, 200);
  assert.deepEqual((await request('tasks', 'GET', undefined, token)).body, []);
});
