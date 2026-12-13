import { describe, it, expect } from 'vitest';

import {
  parseDate,
  dayGroupKey,
  formatConversationDate,
  groupConversationsByDay,
} from './formatDate';

function daysAgo(n) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() - n);
  return date;
}

describe('parseDate', () => {
  it('returns null for empty or invalid values', () => {
    expect(parseDate(null)).toBeNull();
    expect(parseDate('')).toBeNull();
    expect(parseDate('not-a-date')).toBeNull();
  });
});

describe('dayGroupKey', () => {
  it('buckets timestamps into today / yesterday / week / older', () => {
    expect(dayGroupKey(daysAgo(0))).toBe('today');
    expect(dayGroupKey(daysAgo(1))).toBe('yesterday');
    expect(dayGroupKey(daysAgo(3))).toBe('week');
    expect(dayGroupKey(daysAgo(30))).toBe('older');
  });

  it('treats a missing date as "older"', () => {
    expect(dayGroupKey(null)).toBe('older');
  });
});

describe('formatConversationDate', () => {
  it('labels yesterday explicitly and blanks invalid input', () => {
    expect(formatConversationDate(daysAgo(1))).toBe('Yesterday');
    expect(formatConversationDate('nonsense')).toBe('');
  });
});

describe('groupConversationsByDay', () => {
  it('orders buckets and drops empty ones', () => {
    const conversations = [
      { id: 'a', updatedAt: daysAgo(0).toISOString() },
      { id: 'b', updatedAt: daysAgo(1).toISOString() },
      { id: 'c', updatedAt: daysAgo(40).toISOString() },
    ];

    const groups = groupConversationsByDay(conversations);

    expect(groups.map((group) => group.key)).toEqual(['today', 'yesterday', 'older']);
    expect(groups[0].items.map((c) => c.id)).toEqual(['a']);
    expect(groups.every((group) => group.items.length > 0)).toBe(true);
  });
});
