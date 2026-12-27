'use client';

import { useState } from 'react';
import Link from 'next/link';
import { 
  Search,
  Bell, 
  ExternalLink, 
  Calendar, 
  Tag, 
  ArrowUpRight,
  FileText
} from 'lucide-react';
import Hero from '@/components/Hero';

export interface AnnouncementItem {
  id: string;
  title: string;
  content?: string | null;
  category: string;
  link: string;
  pdfUrl?: string | null;
  date: string;
  rawDate?: string;
}

export default function AnnouncementsPageClient({
  announcements,
  heroData,
}: {
  announcements: AnnouncementItem[];
  heroData?: { title: string; subtitle: string; image: string };
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const filtered = announcements.filter(a => (!category || a.category === category) &&
    [a.title, a.content, a.date].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="pb-24 relative min-h-screen bg-slate-50/50">
      {/* Hero Header */}
      <Hero
        title={heroData?.title || 'ANNOUNCEMENTS & NOTICES'}
        badge="HOME > ANNOUNCEMENTS"
        subtitle={heroData?.subtitle || ''}
        bgImage={heroData?.image || '/campus.jpg'}
      />

      {/* Main Container */}
      <section className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-16 py-10 sm:py-14">
        <div className="space-y-8">

          {announcements.length > 0 && <div className="filter-tools">
            <label className="filter-field"><Search size={18}/>
              <input type="search" aria-label="Search announcements" placeholder="Search announcements" value={query} onChange={e => setQuery(e.target.value)} />
            </label>
            <select className="filter-field" aria-label="Filter by category" value={category} onChange={e => setCategory(e.target.value)}>
              <option value="">All categories</option>
              {Array.from(new Set(announcements.map(a => a.category).filter(Boolean))).map(c => <option key={c}>{c}</option>)}
            </select>
            <span role="status">{filtered.length} of {announcements.length}</span>
          </div>}
          {announcements.length > 0 && filtered.length === 0 && <p>No matching announcements. Try another category or search.</p>}
          {announcements.length > 0 ? (
            <div className="space-y-4">
              {filtered.map((item, index) => {
                const isPdf = Boolean(item.pdfUrl || item.link?.toLowerCase().endsWith('.pdf'));
                const hasValidLink = (item.link && item.link !== '#' && item.link.trim() !== '') || Boolean(item.pdfUrl);
                const targetUrl = item.pdfUrl || item.link;
                const isExternal = isPdf || (hasValidLink && (targetUrl.startsWith('http://') || targetUrl.startsWith('https://')));

                return (
                  <div
                    key={item.id || index}
                    className="bg-white border border-slate-200/80 hover:border-oxford/40 rounded-2xl p-5 sm:p-6 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 group"
                  >
                    <div className="space-y-2 flex-1">
                      {/* Meta Tags (Category, PDF & Date) */}
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-800 uppercase tracking-wider text-[11px] font-bold">
                          <Tag className="w-3 h-3 text-oxford" />
                          <span>{item.category || 'General'}</span>
                        </span>

                        {isPdf && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-bold">
                            <FileText className="w-3 h-3 text-rose-600" />
                            <span>PDF Document</span>
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1.5 text-slate-500 font-mono text-[12px]">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.date}</span>
                        </span>
                      </div>

                      {/* Title */}
                      <h3 className="text-base sm:text-lg font-bold text-oxford group-hover:text-oxford/80 transition-colors leading-snug">
                        {item.title}
                      </h3>

                      {/* Content / Snippet if available */}
                      {item.content && (
                        <p className="text-sm text-slate-600 leading-relaxed max-w-3xl line-clamp-2">
                          {item.content}
                        </p>
                      )}
                    </div>

                    {/* Action Button */}
                    <div className="shrink-0 w-full sm:w-auto pt-2 sm:pt-0">
                      {hasValidLink ? (
                        isExternal ? (
                          <a
                            href={targetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 rounded-xl bg-oxford hover:bg-oxford/90 text-white text-xs font-bold transition-all duration-200 shadow-xs group-hover:shadow-md cursor-pointer"
                          >
                            {isPdf ? (
                              <>
                                <FileText className="w-3.5 h-3.5 text-rose-300" />
                                <span>View PDF Notice</span>
                              </>
                            ) : (
                              <>
                                <span>View Notice</span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </>
                            )}
                          </a>
                        ) : (
                          <Link
                            href={targetUrl}
                            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 rounded-xl bg-oxford hover:bg-oxford/90 text-white text-xs font-bold transition-all duration-200 shadow-xs group-hover:shadow-md cursor-pointer"
                          >
                            <span>View Notice</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        )
                      ) : (
                        <span className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 text-slate-500 text-xs font-semibold">
                          <span>Notice Published</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-4 shadow-xs">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Bell className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold text-slate-800">No announcements found</h3>
                <p className="text-sm text-slate-500 max-w-md mx-auto">
                  There are currently no active announcements in the department database.
                </p>
              </div>
            </div>
          )}

        </div>
      </section>
    </div>
  );
}
