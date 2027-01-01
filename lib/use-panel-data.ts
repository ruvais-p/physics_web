'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// The first request starts on mount. Refreshes cancel any older request so
// a delayed response cannot replace newer data after an edit.
export function usePanelData(load: (signal: AbortSignal) => Promise<void>) {
  const [loading, setLoading] = useState(true);
  const pending = useRef<AbortController | null>(null);

  const run = useCallback(async () => {
    pending.current?.abort();
    const controller = new AbortController();
    pending.current = controller;
    try {
      await load(controller.signal);
    } finally {
      if (!controller.signal.aborted) {
        pending.current = null;
        setLoading(false);
      }
    }
  }, [load]);

  useEffect(() => {
    void run();
    return () => pending.current?.abort();
  }, [run]);

  const refresh = useCallback(() => {
    setLoading(true);
    return run();
  }, [run]);

  return { loading, refresh };
}
