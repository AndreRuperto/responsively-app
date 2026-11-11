import {describe, expect, it} from 'vitest';
import {
  dayLabel,
  displayUrl,
  filterHistory,
  groupHistoryByDay,
  removeHistoryEntry,
  sanitizeHistory,
} from './history';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
const NOW = at(2026, 11, 10, 15);

const items = [
  {
    url: 'https://truco.up.railway.app/restaurante',
    title: 'Truco',
    lastVisited: at(2026, 11, 10, 9),
  },
  {url: 'https://example.com/', title: 'Example Domain', lastVisited: at(2026, 11, 9, 20)},
  {url: 'http://localhost:3000/login', title: '', lastVisited: at(2026, 11, 10, 14)},
  {url: 'https://docs.dev/guide', title: 'Guide', lastVisited: at(2026, 10, 2)},
];

describe('history helpers', () => {
  it('filters by title or url, ignoring case and blank queries', () => {
    expect(filterHistory(items, '  ')).toHaveLength(4);
    expect(filterHistory(items, 'TRUCO').map((i) => i.url)).toEqual([items[0].url]);
    expect(filterHistory(items, 'domain').map((i) => i.url)).toEqual([items[1].url]);
    expect(filterHistory(items, 'localhost:3000').map((i) => i.url)).toEqual([items[2].url]);
    expect(filterHistory(items, 'nothing-here')).toEqual([]);
  });

  it('groups newest first by calendar day with friendly labels', () => {
    const groups = groupHistoryByDay(items, NOW);
    expect(groups.map((g) => g.label.toLowerCase())).toEqual([
      'today',
      'yesterday',
      expect.stringMatching(/2/),
    ]);
    expect(groups[0].items.map((i) => i.url)).toEqual([items[2].url, items[0].url]);
    expect(groups[1].items).toEqual([items[1]]);
  });

  it('labels only the previous calendar day as yesterday', () => {
    expect(dayLabel(new Date(2026, 10, 9).getTime(), NOW)).toBe('Yesterday');
    expect(dayLabel(new Date(2026, 10, 8).getTime(), NOW)).not.toBe('Yesterday');
    // Visits from another year spell the year out.
    expect(dayLabel(new Date(2025, 0, 3).getTime(), NOW)).toMatch(/2025/);
  });

  it('sanitizes whatever the store holds', () => {
    expect(sanitizeHistory(undefined)).toEqual([]);
    expect(sanitizeHistory('junk')).toEqual([]);
    expect(
      sanitizeHistory([
        {url: 'https://example.com'},
        null,
        {title: 'no url'},
        {url: 'https://a.dev', title: 'A', lastVisited: 5},
        {url: 'https://b.dev', title: 7, lastVisited: Number.NaN},
      ])
    ).toEqual([
      {url: 'https://example.com', title: '', lastVisited: 0},
      {url: 'https://a.dev', title: 'A', lastVisited: 5},
      {url: 'https://b.dev', title: '', lastVisited: 0},
    ]);
  });

  it('removes a single entry by url', () => {
    expect(removeHistoryEntry(items, items[1].url)).toHaveLength(3);
    expect(removeHistoryEntry(items, 'https://missing/')).toHaveLength(4);
  });

  it('shows urls without the scheme', () => {
    expect(displayUrl('https://example.com/')).toBe('example.com');
    expect(displayUrl('https://truco.up.railway.app/restaurante?x=1')).toBe(
      'truco.up.railway.app/restaurante?x=1'
    );
    expect(displayUrl('file:///C:/site/index.html')).toBe('file:///C:/site/index.html');
    expect(displayUrl('not a url')).toBe('not a url');
  });
});
