'use client';

import Image from 'next/image';
import Recognitions from './Recognitions';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, ChevronRight } from 'lucide-react';

export type Slide = {
  id: string;
  title: string[];
  subtitle: string;
  image: string;
};

interface HeroProps {
  title?: string;
  subtitle?: string;
  badge?: string;
  bgImage?: string;
  slides?: Slide[];
  align?: 'center' | 'left';
}

function sentenceCase(text: string) {
  if (text !== text.toUpperCase()) return text;
  return text.toLowerCase().replace(/^\w/, c => c.toUpperCase())
    .replace(/\b(cusat|phd|ugc|dst|ugc-dae|iqac|msc|xrd)\b/gi, word => word.toUpperCase());
}

const number = (n: number) => String(n).padStart(2, '0');

function Spotlight({ slides }: { slides: Slide[] }) {
  const [index, setIndex] = useState(0);
  const touch = useRef<number | null>(null);
  const count = slides.length;
  const current = slides[index] ?? slides[0];
  const change = (direction: number) => {
    if (count < 2) return;
    setIndex(i => (i + direction + count) % count);
  };

  useEffect(() => {
    if (count < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = setInterval(() => {
      if (!document.hidden) setIndex(i => (i + 1) % count);
    }, 8500);
    return () => clearInterval(timer);
  }, [count, index]);

  if (!current) return null;
  const headline = current.title.join(' ').trim();
  // Give short closing phrases emphasis without imposing line breaks on CMS titles.
  const closing = headline.match(/^(.+) (&|and) (\S+(?: \S+){0,2})$/i);
  const showHonours = /excellence in physical sciences\s*(?:&|and)\s*quantum research/i.test(headline);
  return (
    <section className="spotlight" aria-label="Department highlights" aria-roledescription="carousel"
      onTouchStart={e => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        if (touch.current === null) return;
        const diff = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(diff) > 65) change(diff > 0 ? -1 : 1);
        touch.current = null;
      }}>
      <div className="spot-art" key={current.id}>
        <Image src={current.image} fill alt="" sizes="100vw" preload={index === 0} />
      </div>
      <div className="wrap spotlight-inner">
        <div className="spot-copy">
          <div className="eyebrow">Cochin University of Science and Technology</div>
          <div key={index} className="slide-in">
            <h1 className="slide-title" data-long={headline.length > 64}>
              {closing ? <>{closing[1]} {closing[2]} <em>{closing[3]}</em></> : headline}
            </h1>
            <p>{current.subtitle}</p>
          </div>
          <div className="hero-actions">
            <Link className="action" href="/courses">Explore programmes <ArrowRight /></Link>
            <Link href="/research" className="action outline-action">Our research <ArrowUpRight /></Link>
          </div>
        </div>
        {showHonours && <Recognitions />}
        {count > 1 && <div className="slide-controls">
          <button onClick={() => change(-1)} aria-label="Previous slide"><ArrowLeft /></button>
          <button onClick={() => change(1)} aria-label="Next slide"><ArrowRight /></button>
          <span>{number(index + 1)}</span>
          <div className="slide-track">
            {Array.from({ length: count }, (_, i) => <button key={i} aria-label={'Show slide ' + (i + 1)}
              aria-pressed={index === i} onClick={() => change(i - index)} />)}
          </div>
          <span>{number(count)}</span>
        </div>}
      </div>
    </section>
  );
}

export default function Hero({ title, badge, subtitle, bgImage, slides, align }: HeroProps) {
  if (title === undefined) return <Spotlight slides={slides || []} />;
  const crumbs = badge?.split('>').map(t => t.trim()) || [];
  return (
    <section className="page-banner" data-align={align}>
      <Image alt="" src={bgImage || '/prism.png'} fill sizes="100vw" loading="eager" />
      <div className="wrap">
        <nav aria-label="Breadcrumb">
          {crumbs.map((label, i) => (
            <span key={i}>
              {i !== 0 && <ChevronRight size={14} />}
              {i === crumbs.length - 1 ? sentenceCase(label) :
                <Link href={i === 0 ? '/' : '/people'}>{sentenceCase(label)}</Link>}
            </span>
          ))}
        </nav>
        <h1>{sentenceCase(title)}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
    </section>
  );
}
