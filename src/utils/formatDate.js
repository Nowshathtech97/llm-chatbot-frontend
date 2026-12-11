import { DAY_GROUP_LABELS } from './constants';

export function parseDate(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfDay(date) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Buckets a timestamp into Today / Yesterday / Previous 7 Days / Older.
 */
export function dayGroupKey(value) {
  const date = parseDate(value);
  if (!date) return 'older';

  const diffDays = Math.round(
    (startOfDay(new Date()) - startOfDay(date)) / MS_PER_DAY
  );

  if (diffDays <= 0) return 'today';
  if (diffDays === 1) return 'yesterday';
  if (diffDays <= 7) return 'week';
  return 'older';
}

export function dayGroupLabel(key) {
  return DAY_GROUP_LABELS[key] || DAY_GROUP_LABELS.older;
}

/**
 * Compact date used on conversation list items.
 */
export function formatConversationDate(value) {
  const date = parseDate(value);
  if (!date) return '';

  const key = dayGroupKey(value);
  if (key === 'today') {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  if (key === 'yesterday') return 'Yesterday';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

/**
 * Timestamp shown under chat bubbles.
 */
export function formatMessageTime(value) {
  const date = parseDate(value);
  if (!date) return '';

  const isToday =
    startOfDay(date).getTime() === startOfDay(new Date()).getTime();

  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Groups an array of conversations (each with updatedAt/createdAt) into
 * ordered buckets. Returns [{ key, label, items }].
 */
export function groupConversationsByDay(conversations, accessor = (c) => c.updatedAt || c.createdAt) {
  const order = ['today', 'yesterday', 'week', 'older'];
  const buckets = new Map(order.map((key) => [key, []]));

  conversations.forEach((conversation) => {
    const key = dayGroupKey(accessor(conversation));
    buckets.get(key).push(conversation);
  });

  return order
    .map((key) => ({
      key,
      label: dayGroupLabel(key),
      items: buckets.get(key),
    }))
    .filter((group) => group.items.length > 0);
}
