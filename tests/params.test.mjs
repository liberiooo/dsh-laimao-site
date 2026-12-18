import test from 'node:test';
import assert from 'node:assert/strict';
import { hashTaskKey, isReusableSucceeded, pick } from '../lib/params.js';

test('pick returns an allowed value and falls back otherwise', () => {
  assert.equal(pick(['1:1', '16:9'], '16:9', '1:1'), '16:9');
  assert.equal(pick(['1:1', '16:9'], '4:3', '1:1'), '1:1');
  assert.equal(pick(undefined, '16:9', '1:1'), '1:1');
});

test('hashTaskKey is stable and changes with inputs', () => {
  const first = hashTaskKey({ type: 'image', prompt: 'a' });
  assert.equal(first, hashTaskKey({ type: 'image', prompt: 'a' }));
  assert.notEqual(first, hashTaskKey({ type: 'image', prompt: 'b' }));
  assert.equal(first.length, 64);
});

test('isReusableSucceeded only reuses fresh successful tasks with a URL', () => {
  const now = Date.parse('2026-12-18T10:00:00Z');
  const fresh = { status: 'succeeded', url: 'https://example.test/a.png', createdAt: '2026-12-18T09:55:00Z' };
  assert.equal(isReusableSucceeded(fresh, now, 15 * 60 * 1000), true);
  assert.equal(isReusableSucceeded({ ...fresh, url: '' }, now, 15 * 60 * 1000), false);
  assert.equal(isReusableSucceeded({ ...fresh, status: 'running' }, now, 15 * 60 * 1000), false);
  assert.equal(isReusableSucceeded({ ...fresh, createdAt: '2026-12-18T09:00:00Z' }, now, 15 * 60 * 1000), false);
});
