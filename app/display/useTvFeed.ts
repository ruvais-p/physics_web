import { useEffect, useState } from 'react';
import type { TvDisplayPayload } from '@/lib/tv-events';

export default function useTvFeed() {
  const [feed, setFeed] = useState<TvDisplayPayload>();

  useEffect(() => {
    let source: EventSource | undefined;
    let request: AbortController | undefined;
    let disposed = false;
    let latest = -Infinity;

    function accept(data: TvDisplayPayload) {
      if (disposed || !data?.success || !Array.isArray(data.events) || !Array.isArray(data.notices)) return;
      const timestamp = Date.parse(data.timestamp);
      if (!Number.isFinite(timestamp) || timestamp < latest) return;
      latest = timestamp;
      setFeed(data);
    }

    async function poll() {
      request?.abort();
      request = new AbortController();
      try {
        const response = await fetch('/api/display/events', { cache: 'no-store', signal: request.signal });
        if (response.ok) accept(await response.json());
      } catch {
        // Keep the last successful snapshot on screen during outages.
      }
    }

    function refresh() {
      if (!document.hidden) void poll();
    }

    void poll();
    try {
      source = new EventSource('/api/display/stream');
      source.onmessage = ({ data }) => {
        try { accept(JSON.parse(data)); } catch { /* Polling will resync the feed. */ }
      };
    } catch {
      // Older TVs may only support polling.
    }
    const timer = setInterval(refresh, 30_000);
    window.addEventListener('online', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      disposed = true;
      request?.abort();
      source?.close();
      clearInterval(timer);
      window.removeEventListener('online', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return feed;
}
