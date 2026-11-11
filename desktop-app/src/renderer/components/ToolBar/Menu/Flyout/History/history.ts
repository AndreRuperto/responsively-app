import type {HistoryItem} from 'renderer/components/ToolBar/AddressBar/SuggestionList';

export interface HistoryGroup {
  /** Local-midnight timestamp of the day, stable as a React key. */
  day: number;
  label: string;
  items: HistoryItem[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

const startOfDay = (time: number): number => {
  const date = new Date(time);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

/**
 * The store is user-writable JSON: keep only entries with a URL and give
 * missing titles and timestamps safe defaults instead of "Invalid Date".
 */
export const sanitizeHistory = (stored: unknown): HistoryItem[] => {
  if (!Array.isArray(stored)) {
    return [];
  }
  return stored.flatMap((entry) => {
    if (typeof entry !== 'object' || entry === null) {
      return [];
    }
    const {url, title, lastVisited} = entry as Partial<HistoryItem>;
    if (typeof url !== 'string' || url === '') {
      return [];
    }
    return [
      {
        url,
        title: typeof title === 'string' ? title : '',
        lastVisited:
          typeof lastVisited === 'number' && Number.isFinite(lastVisited) ? lastVisited : 0,
      },
    ];
  });
};

/** Case-insensitive match on title or URL; a blank query keeps everything. */
export const filterHistory = (items: HistoryItem[], query: string): HistoryItem[] => {
  const needle = query.trim().toLowerCase();
  if (needle === '') {
    return items;
  }
  return items.filter(
    (item) => item.url.toLowerCase().includes(needle) || item.title.toLowerCase().includes(needle)
  );
};

export const dayLabel = (day: number, now: number): string => {
  const today = startOfDay(now);
  if (day === today) {
    return 'Today';
  }
  // Compare calendar days, not 24h windows (DST days are 23 or 25 hours).
  if (day === startOfDay(today - DAY_MS / 2)) {
    return 'Yesterday';
  }
  // The rest of the UI is English, so the day names are too ("Today" next to
  // a system-locale "sexta-feira" reads as a bug). Times stay in system
  // format since digits read the same everywhere.
  return new Date(day).toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: new Date(day).getFullYear() === new Date(now).getFullYear() ? undefined : 'numeric',
  });
};

/** Newest first, grouped by the local calendar day of the visit. */
export const groupHistoryByDay = (items: HistoryItem[], now: number): HistoryGroup[] => {
  const sorted = [...items].sort((a, b) => b.lastVisited - a.lastVisited);
  const groups: HistoryGroup[] = [];
  sorted.forEach((item) => {
    const day = startOfDay(item.lastVisited);
    const last = groups[groups.length - 1];
    if (last !== undefined && last.day === day) {
      last.items.push(item);
    } else {
      groups.push({day, label: dayLabel(day, now), items: [item]});
    }
  });
  return groups;
};

export const removeHistoryEntry = (items: HistoryItem[], url: string): HistoryItem[] =>
  items.filter((item) => item.url !== url);

export const visitTime = (time: number): string =>
  new Date(time).toLocaleTimeString(undefined, {hour: '2-digit', minute: '2-digit'});

/** Host plus path, without the scheme noise, for the secondary line. */
export const displayUrl = (url: string): string => {
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      const rest = `${parsed.pathname}${parsed.search}`;
      return `${parsed.host}${rest === '/' ? '' : rest}`;
    }
    return url;
  } catch {
    return url;
  }
};
