import {Icon} from '@iconify/react';
import {useMemo, useState} from 'react';
import {useDispatch} from 'react-redux';
import {Favicon, type HistoryItem} from 'renderer/components/ToolBar/AddressBar/SuggestionList';
// Section headers stick over the list, so they share the modal panel's fill.
import {setAddress} from 'renderer/store/features/renderer';
import {
  displayUrl,
  filterHistory,
  groupHistoryByDay,
  removeHistoryEntry,
  sanitizeHistory,
  visitTime,
} from './history';

interface Props {
  onClose: () => void;
}

const readHistory = (): HistoryItem[] => sanitizeHistory(window.electron.store.get('history'));

/**
 * Every visited page (the store keeps the latest 100), grouped by day. The
 * store isn't reactive, so the panel reads it once when it mounts — it
 * mounts on each open — and writes back on every change.
 */
const HistoryPanel = ({onClose}: Props) => {
  const dispatch = useDispatch();
  const [history, setHistory] = useState<HistoryItem[]>(readHistory);
  const [query, setQuery] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const groups = useMemo(
    () => groupHistoryByDay(filterHistory(history, query), Date.now()),
    [history, query]
  );

  const save = (next: HistoryItem[]) => {
    window.electron.store.set('history', next);
    setHistory(next);
  };

  const open = (url: string) => {
    dispatch(setAddress(url));
    onClose();
  };

  return (
    <div
      className="flex w-[min(560px,calc(100vw-96px))] flex-col gap-3"
      data-testid="history-panel"
    >
      <div className="flex h-[34px] items-center gap-2 rounded-full border border-line-soft bg-input px-3">
        <Icon icon="lucide:search" className="shrink-0 text-muted" aria-hidden />
        <input
          // The panel opens to search: focusing it is the expected first step.
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search history"
          aria-label="Search history"
          className="min-w-0 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-muted"
        />
      </div>

      <div className="max-h-[55vh] min-h-[120px] overflow-y-auto pr-1">
        {groups.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted">
            {history.length === 0 ? 'No history yet. Pages you open show up here.' : 'No matches.'}
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.day} aria-label={group.label} className="mb-3 last:mb-0">
              <h3 className="sticky top-0 z-1 bg-slate-200 py-1 text-[11px] font-bold tracking-[0.06em] text-muted uppercase dark:bg-slate-800">
                {group.label}
              </h3>
              <ul>
                {group.items.map((item) => (
                  <li
                    key={item.url}
                    data-testid="history-item"
                    className="group flex items-center gap-1 rounded-[7px] hover:bg-hover"
                  >
                    <button
                      type="button"
                      onClick={() => open(item.url)}
                      title={item.url}
                      aria-label={`Open ${item.title || displayUrl(item.url)}`}
                      className="flex min-w-0 flex-1 items-center gap-3 rounded-[7px] px-2 py-[6px] text-left focus:outline-none focus-visible:ring-1 focus-visible:ring-accent"
                    >
                      <span className="w-10 shrink-0 font-mono text-[11px] text-muted">
                        {visitTime(item.lastVisited)}
                      </span>
                      <span className="flex shrink-0 items-center">
                        <Favicon url={item.url} />
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-[13px] text-fg">
                          {item.title || displayUrl(item.url)}
                        </span>
                        <span className="truncate text-[11px] text-muted">
                          {displayUrl(item.url)}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => save(removeHistoryEntry(history, item.url))}
                      title="Remove from history"
                      aria-label={`Remove ${item.title || displayUrl(item.url)} from history`}
                      className="mr-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-muted opacity-0 transition-opacity group-hover:opacity-100 hover:text-fg focus:opacity-100 focus:outline-none focus-visible:ring-1 focus-visible:ring-accent"
                    >
                      <Icon icon="lucide:x" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-[12px] text-muted">
          {history.length} {history.length === 1 ? 'page' : 'pages'} · latest 100 are kept
        </span>
        <div className="flex gap-2">
          {confirmClear ? (
            <>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="rounded-full px-3 py-[6px] text-[12.5px] text-muted hover:bg-hover hover:text-fg focus:outline-none focus-visible:ring-1 focus-visible:ring-accent"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  save([]);
                  setConfirmClear(false);
                }}
                className="rounded-full bg-red-600 px-3 py-[6px] text-[12.5px] font-bold text-white hover:bg-red-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-300"
              >
                Clear all history
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={history.length === 0}
              onClick={() => setConfirmClear(true)}
              className="flex items-center gap-2 rounded-full px-3 py-[6px] text-[12.5px] text-muted hover:bg-hover hover:text-fg focus:outline-none focus-visible:ring-1 focus-visible:ring-accent disabled:pointer-events-none disabled:opacity-40"
            >
              <Icon icon="carbon:trash-can" aria-hidden />
              Clear history
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default HistoryPanel;
