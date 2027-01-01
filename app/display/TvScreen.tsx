/* eslint-disable @next/next/no-img-element */
'use client';

import { useEffect, useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, MapPin, Maximize2, Minimize2, Pause, Play } from 'lucide-react';
import QRCode from 'qrcode';
import PhysicsMark from '@/components/PhysicsMark';
import { campusZone } from '@/lib/event-time';
import { sanitizeWebUrl } from '@/lib/url-security';
import type { DisplayEvent, DisplayNotice } from '@/lib/tv-events';
import useTvFeed from './useTvFeed';
import s from './screen.module.css';

const day = new Intl.DateTimeFormat('en-GB', { timeZone: campusZone, day: 'numeric', month: 'short', year: 'numeric' });
const time = new Intl.DateTimeFormat('en-US', { timeZone: campusZone, hour: 'numeric', minute: '2-digit', hour12: true });
const fullDay = new Intl.DateTimeFormat('en-GB', { timeZone: campusZone, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function schedule(event: DisplayEvent) {
  const start = new Date(event.startDate);
  const end = event.endDate && new Date(event.endDate);
  if (!Number.isFinite(+start)) return '';
  const from = day.format(start) + ' · ' + time.format(start);
  if (!end || !(end > start)) return from;
  const otherDay = day.format(start) !== day.format(end);
  return from + ' – ' + (otherDay ? day.format(end) + ' · ' : '') + time.format(end);
}

function Clock() {
  const [now, setNow] = useState<Date>();
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, []);
  return now && <div className={s.clock}><strong>{time.format(now)} <small>IST</small></strong>{fullDay.format(now)}</div>;
}

function EventCode({ event }: { event: DisplayEvent }) {
  const [image, setImage] = useState('');
  const link = sanitizeWebUrl(event.applyLink);
  const brochure = sanitizeWebUrl(event.brochure);
  const target = link || brochure || '/events/' + event.id;
  useEffect(() => {
    let active = true;
    const url = new URL(target, location.origin);
    // A phone cannot open a URL pointing to the presentation computer's loopback address.
    if (['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) return;
    QRCode.toDataURL(url.href, { width: 540, margin: 4 })
      .then(data => { if (active) setImage(data); })
      .catch(() => {});
    return () => { active = false; };
  }, [target]);
  return image && <div className={s.code}>
    <img src={image} alt="Event QR code" />
    {link ? 'Scan to visit event link' : brochure ? 'Scan for the brochure' : 'Scan for event details'}
  </div>;
}

function Slide({ event }: { event: DisplayEvent }) {
  const [failed, setFailed] = useState(false);
  const date = schedule(event);
  return <main className={s.slide}>
    <div className={s.copy}>
      <h2 data-long={event.title.length > 70}>{event.title}</h2>
      <p>{event.description}</p>
      <div className={s.details}>
        {date && <div><CalendarDays />{date}</div>}
        {event.venue && <div><MapPin /><span>{event.venue}</span></div>}
      </div>
      <EventCode key={JSON.stringify([event.applyLink, event.brochure])} event={event} />
    </div>
    <div className={s.poster}>
      {event.image && !failed
        ? <img src={event.image} alt={event.title} onError={() => setFailed(true)} />
        : <PhysicsMark />}
    </div>
  </main>;
}

function Notices({ notices }: { notices: DisplayNotice[] }) {
  const text = notices.map(n => [n.title, n.content].filter(Boolean).join(' — ')).join('     •     ');
  return <footer className={s.notices}>
    <strong>Notices</strong>
    <div><div className={s.track} style={{ animationDuration: Math.max(16, text.length / 10) + 's' }}>
      <span>{text}</span><span aria-hidden="true">{text}</span>
    </div></div>
  </footer>;
}

async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen?.();
  } catch { /* Browser fullscreen shortcuts remain available. */ }
}

function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | undefined;
    let pending = false;
    let disposed = false;
    async function acquire() {
      if (!navigator.wakeLock || document.hidden || pending || (lock && !lock.released)) return;
      pending = true;
      try {
        lock = await navigator.wakeLock.request('screen');
        if (disposed) await lock.release();
      } catch { /* Some TVs manage sleep at the OS level. */ }
      finally { pending = false; }
    }
    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release().catch(() => {});
    };
  }, []);
}

export default function TvScreen() {
  const feed = useTvFeed();
  const [selected, select] = useState<number>();
  const [paused, setPaused] = useState(false);
  const [full, setFull] = useState(false);
  const [controls, setControls] = useState(false);
  const timeout = useRef<number | undefined>(undefined);
  const events = feed?.events;
  const current = events?.find(e => e.id === selected) ?? events?.[0];
  const index = current && events ? events.indexOf(current) : 0;
  const count = events?.length ?? 0;
  const canRotate = count > 1;
  const nextId = events?.[(index + 1) % count]?.id;
  const duration = current?.tvDuration || 12;
  useWakeLock();

  function reveal() {
    setControls(true);
    clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setControls(false), 2700);
  }

  function move(delta: number) {
    if (canRotate && events) select(events[(index + delta + count) % count].id);
  }

  useEffect(() => {
    // A periodic snapshot must not restart long slides.
    if (!canRotate || paused || nextId === undefined) return;
    const timer = setTimeout(() => select(nextId), duration * 1000);
    return () => clearTimeout(timer);
  }, [canRotate, paused, current?.id, nextId, duration]);

  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.key === ' ' && e.target instanceof HTMLButtonElement && controls) return;
      switch (e.key.toLowerCase()) {
        case 'f': void toggleFullscreen(); break;
        case 'p': if (canRotate) setPaused(prev => !prev); break;
        case 'arrowleft': move(-1); break;
        case ' ': case 'arrowright': move(1); break;
        case 'enter': if (!controls) reveal(); else return; break;
        default: return;
      }
      e.preventDefault();
    }
    function sync() { setFull(Boolean(document.fullscreenElement)); }
    window.addEventListener('keydown', key);
    document.addEventListener('fullscreenchange', sync);
    return () => {
      window.removeEventListener('keydown', key);
      document.removeEventListener('fullscreenchange', sync);
    };
  });

  useEffect(() => () => clearTimeout(timeout.current), []);

  return <div className={s.screen} data-idle={!controls}
    onPointerMove={reveal} onPointerDown={reveal} onFocus={reveal}>
    <header className={s.header}>
      <PhysicsMark />
      <div className={s.brand}>
        <h1>Department of Physics</h1>
        <p>Cochin University of Science and Technology</p>
      </div>
      <Clock />
    </header>
    {current
      ? <Slide key={current.id + ':' + current.image} event={current} />
      : <main className={s.poster}><PhysicsMark /></main>}
    {!!feed?.notices.length && <Notices notices={feed.notices} />}
    <div className={s.controls} role="group" aria-label="TV controls">
      {canRotate && <>
        <button onClick={() => move(-1)} aria-label="Previous slide"><ChevronLeft /></button>
        <span>{index + 1} / {count}</span>
        <button onClick={() => setPaused(!paused)} title={paused ? 'Resume (P)' : 'Pause (P)'}>{paused ? <Play /> : <Pause />}</button>
        <button onClick={() => move(1)} aria-label="Next slide"><ChevronRight /></button>
      </>}
      <button onClick={toggleFullscreen} title={full ? 'Exit fullscreen (F)' : 'Fullscreen (F)'}>{full ? <Minimize2 /> : <Maximize2 />}</button>
    </div>
  </div>;
}
