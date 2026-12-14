import { useCallback, useEffect, useRef, useState } from 'react';

/** Returns `value` once it has stopped changing for `delay` ms. */
export function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

/**
 * Runs `fetcher(params)` whenever `key` changes and keeps only the newest answer,
 * so a slow early response can never overwrite the results of a later keystroke.
 * `initial` is true until the first answer arrives; `refreshing` covers later searches.
 */
export function useLiveQuery(fetcher, params, key, enabled = true) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(true);
  const latest = useRef(0);
  const run = useCallback(async () => {
    const ticket = ++latest.current;
    setPending(true); setError('');
    try {
      const result = await fetcher(params);
      if (ticket === latest.current) setData(result);
    } catch (err) {
      if (ticket === latest.current) setError(err);
    } finally {
      if (ticket === latest.current) setPending(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => { if (enabled) run(); }, [run, enabled]);
  return { data, error, initial: pending && data === null, refreshing: pending && data !== null, retry: run };
}
