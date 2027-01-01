'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { ArrowUpRight, Megaphone } from 'lucide-react';

export interface NotificationItem {
  id: string;
  title: string;
  category: string;
  link: string;
  date: string;
}

export default function NotificationsTicker({ notifications }: { notifications: NotificationItem[] }) {
  const track = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = track.current;
    if (!row) return;
    // A complete loop travels one copy of the list at 48 pixels per second.
    const observer = new ResizeObserver(([entry]) => {
      row.style.animationDuration = (entry.contentRect.width / 2 / 48) + 's';
    });
    observer.observe(row);
    return () => observer.disconnect();
  }, [notifications.length]);

  if (!notifications.length) return null;
  return (
    <section className="notice" aria-label="Announcements">
      <div className="wrap">
        <Link href="/announcements" className="notice-label" aria-label="Announcements">
          <Megaphone size={19}/><span>Announcements</span>
        </Link>
        <div className="notice-body" onBlur={e => {
          if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.scrollLeft = 0;
        }}>
          <div ref={track} className="notice-track">
            {[false, true].map(copy => (
              <div className="notice-list" key={String(copy)} aria-hidden={copy || undefined}>
                {notifications.map(item => (
                  <Link key={item.id} href={item.link === '#' ? '/announcements' : item.link}
                    tabIndex={copy ? -1 : undefined}
                    target={/^(https?:)|\.pdf$/i.test(item.link) ? '_blank' : undefined} rel="noopener noreferrer">
                    <time>{item.date}</time>{item.title}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
        <Link className="more" href="/announcements">View all <ArrowUpRight size={16}/></Link>
      </div>
    </section>
  );
}
