import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fetchWithRetry, isRetryableStatus } from './fetch-with-retry.mjs';

function fakeFetch(sequence) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init });
    const next = sequence.shift();
    if (next instanceof Error) throw next;
    return next;
  };
  return { impl, calls };
}

function recorder() {
  const waits = [];
  const logs = [];
  return {
    waits,
    logs,
    sleepImpl: async (ms) => { waits.push(ms); },
    log: (msg) => { logs.push(msg); },
  };
}

const res = (status, body = 'ok', headers = {}) => new Response(body, { status, headers });

describe('isRetryableStatus', () => {
  it('retries 429 and 5xx only', () => {
    for (const s of [429, 500, 502, 503, 504]) assert.equal(isRetryableStatus(s), true, String(s));
    for (const s of [200, 301, 400, 403, 404]) assert.equal(isRetryableStatus(s), false, String(s));
  });
});

describe('fetchWithRetry', () => {
  it('returns immediately on success', async () => {
    const f = fakeFetch([res(200, 'csv')]);
    const r = recorder();
    const out = await fetchWithRetry('https://x/books.csv', {}, { fetchImpl: f.impl, ...r });
    assert.equal(await out.text(), 'csv');
    assert.equal(f.calls.length, 1);
    assert.deepEqual(r.waits, []);
  });

  it('retries 503 (Backend.max_conn reached) with exponential backoff and then succeeds', async () => {
    const f = fakeFetch([res(503, 'Backend.max_conn reached'), res(503, 'Backend.max_conn reached'), res(200, 'csv')]);
    const r = recorder();
    const out = await fetchWithRetry('https://x/books.csv', {}, { fetchImpl: f.impl, jitter: 0, ...r });
    assert.equal(out.status, 200);
    assert.equal(await out.text(), 'csv');
    assert.equal(f.calls.length, 3);
    assert.deepEqual(r.waits, [2000, 4000]);
    assert.equal(r.logs.length, 2);
    assert.match(r.logs[0], /tentativa 1\/5 falhou \(HTTP 503/);
  });

  it('retries network errors and rethrows the last one after 5 attempts', async () => {
    const err = () => new TypeError('fetch failed');
    const f = fakeFetch([err(), err(), err(), err(), err()]);
    const r = recorder();
    await assert.rejects(
      fetchWithRetry('https://x', {}, { fetchImpl: f.impl, jitter: 0, ...r }),
      /fetch failed/,
    );
    assert.equal(f.calls.length, 5);
    assert.deepEqual(r.waits, [2000, 4000, 8000, 16000]);
  });

  it('returns the last 5xx response after exhausting attempts', async () => {
    const f = fakeFetch([res(503), res(502), res(503), res(500), res(503, 'still down')]);
    const r = recorder();
    const out = await fetchWithRetry('https://x', {}, { fetchImpl: f.impl, jitter: 0, ...r });
    assert.equal(out.status, 503);
    assert.equal(await out.text(), 'still down');
    assert.equal(f.calls.length, 5);
    assert.deepEqual(r.waits, [2000, 4000, 8000, 16000]);
  });

  it('does not retry 4xx other than 429', async () => {
    const f = fakeFetch([res(404)]);
    const r = recorder();
    const out = await fetchWithRetry('https://x', {}, { fetchImpl: f.impl, ...r });
    assert.equal(out.status, 404);
    assert.equal(f.calls.length, 1);
  });

  it('retries 429 and honors Retry-After', async () => {
    const f = fakeFetch([res(429, '', { 'retry-after': '3' }), res(200)]);
    const r = recorder();
    const out = await fetchWithRetry('https://x', {}, { fetchImpl: f.impl, ...r });
    assert.equal(out.status, 200);
    assert.deepEqual(r.waits, [3000]);
  });

  it('keeps jitter within 25% of the backoff', async () => {
    const f = fakeFetch([res(503), res(503), res(200)]);
    const r = recorder();
    await fetchWithRetry('https://x', {}, { fetchImpl: f.impl, ...r });
    assert.ok(r.waits[0] >= 2000 && r.waits[0] <= 2500, String(r.waits[0]));
    assert.ok(r.waits[1] >= 4000 && r.waits[1] <= 5000, String(r.waits[1]));
  });

  it('creates a fresh timeout signal for each attempt', async () => {
    const f = fakeFetch([res(503), res(200)]);
    const r = recorder();
    await fetchWithRetry('https://x', { timeoutMs: 1000, headers: { a: 'b' } }, { fetchImpl: f.impl, ...r });
    assert.equal(f.calls.length, 2);
    for (const c of f.calls) {
      assert.ok(c.init.signal instanceof AbortSignal);
      assert.equal(c.init.timeoutMs, undefined);
      assert.deepEqual(c.init.headers, { a: 'b' });
    }
    assert.notEqual(f.calls[0].init.signal, f.calls[1].init.signal);
  });
});
