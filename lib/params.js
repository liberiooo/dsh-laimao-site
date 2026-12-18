import { createHash } from 'node:crypto';

export function pick(values, wanted, fallback) {
  return Array.isArray(values) && values.includes(wanted) ? wanted : fallback;
}

export function hashTaskKey(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

export function isReusableSucceeded(task, now, ttl) {
  if (!task || task.status !== 'succeeded' || !task.url) return false;
  const age = now - Date.parse(task.createdAt || 0);
  return Number.isFinite(age) && age < ttl;
}
