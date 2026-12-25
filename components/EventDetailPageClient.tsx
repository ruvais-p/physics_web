'use client';

import Link from 'next/link';
import Hero from '@/components/Hero';
import PhotoGallerySection from '@/components/PhotoGallerySection';
import { sanitizeWebUrl } from '@/lib/url-security';
import { renderMarkdownText } from '@/lib/markdown';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  User, 
  ArrowLeft, 
  CheckCircle2, 
  ExternalLink,
  ArrowUpRight,
  FileText
} from 'lucide-react';

export interface EventDetailItem {
  id: string;
  title: string;
  date: string;
  time: string;
  venue: string;
  image: string;
  speaker?: string;
  speakerTitle?: string;
  desc: string;
  fullDetails?: string;
  agenda?: string[];
  applyLink?: string;
  brochure?: string;
  isFeatured?: boolean;
  galleryImages?: { id: number; imagePath: string; sortOrder: number; caption?: string | null }[];
}

function renderMarkdown(md: string) {
  return renderMarkdownText(md, null);
}


export default function EventDetailPageClient({ liveEvent }: { liveEvent: EventDetailItem | null }) {
  if (!liveEvent) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-3xl font-bold text-oxford">Event Not Found</h1>
        <p className="text-slate-500">The requested event is not available.</p>
        <Link href="/events" className="text-cyan-dark font-semibold hover:underline">
          Back to Events
        </Link>
      </div>
    );
  }

  const event = liveEvent;

  return (
    <div className="min-h-screen bg-slate-50 font-sans pb-20">

      {/* Hero Header matching main About page design with center-aligned text */}
      <Hero
        title={event.title}
        badge="HOME > EVENTS"
        subtitle=""
        bgImage={event.image}
        align="center"
      />

      {/* Main Content Area */}
      <section className="max-w-7xl mx-auto px-6 sm:px-12 lg:px-16 mt-10 sm:mt-12 space-y-10">
        
        {/* 1. Date, Time, Place (Displayed Under the Hero Image) */}
        <div className="flex flex-wrap items-center justify-start gap-y-4 gap-x-8 sm:gap-x-12 pb-8 border-b border-slate-200 text-slate-700 font-sans">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-oxford/10 text-oxford flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5 text-oxford" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Date</span>
              <span className="text-base sm:text-lg font-bold text-oxford">{event.date}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-cyan-accent/10 text-cyan-accent flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5 text-cyan-accent" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Time</span>
              <span className="text-base sm:text-lg font-bold text-oxford">{event.time}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-oxford/10 text-oxford flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5 text-oxford" />
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">Venue / Place</span>
              <span className="text-base sm:text-lg font-bold text-oxford">{event.venue}</span>
            </div>
          </div>
        </div>

        {/* 2. Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 sm:gap-16">
          
          {/* Left Column (2/3): Description, Gallery & Agenda */}
          <div className="lg:col-span-2 space-y-12">
            
            {/* Description of the Event (Structured Markdown Content) */}
            <div className="space-y-6 pb-12 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-oxford" />
                <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
                  About the Event
                </h2>
              </div>

              <div className="text-slate-700 leading-relaxed font-sans">
                {renderMarkdown(event.fullDetails || event.desc || '')}
              </div>
            </div>


            {/* Event Photo Gallery Section */}
            <PhotoGallerySection
              title="Event Photo Gallery"
              itemTitle={event.title}
              images={event.galleryImages}
              className="pb-12 border-b border-slate-200"
            />

            {/* Program Schedule & Agenda */}
            {event.agenda && event.agenda.length > 0 && (
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <Clock className="w-6 h-6 text-oxford" />
                  <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
                    Program Schedule &amp; Agenda
                  </h2>
                </div>

                <div className="space-y-4 font-sans">
                  {event.agenda.map((item, index) => (
                    <div 
                      key={index}
                      className="flex items-start gap-4 py-3.5 border-b border-slate-100 last:border-0"
                    >
                      <CheckCircle2 className="w-5 h-5 text-cyan-dark shrink-0 mt-0.5" />
                      <span className="text-base font-medium text-slate-800">{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>

          {/* Right Column (1/3 Sidebar): Speaker Info & Department Contact */}
          <div className="space-y-10 lg:pl-4">

            {/* Event Participation / Registration & Brochure */}
            {(event.applyLink || event.brochure) && (
              <div className="space-y-2.5 pb-8 border-b border-slate-200 font-sans">
                {event.applyLink && (
                  <a
                    href={sanitizeWebUrl(event.applyLink, true) || event.applyLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-oxford hover:bg-cyan-900 text-white font-bold text-sm sm:text-base shadow-md hover:shadow-lg transition-all duration-300 group cursor-pointer"
                  >
                    <span>Register for the Event</span>
                    <ExternalLink className="w-4 h-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </a>
                )}
                {event.brochure && (
                  <a
                    href={sanitizeWebUrl(event.brochure, true) || event.brochure}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-2xl bg-white hover:bg-cyan-50 border border-slate-300 hover:border-cyan-accent text-oxford font-bold text-sm sm:text-base shadow-xs hover:shadow-md transition-all duration-300 group cursor-pointer"
                  >
                    <FileText className="w-4 h-4 text-cyan-accent" />
                    <span>Brochure</span>
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </a>
                )}
              </div>
            )}

            {/* Resource Person / Speaker */}
            {event.speaker && (
              <div className="space-y-4 pb-8 border-b border-slate-200">
                <div className="text-xs font-bold text-slate-400 uppercase tracking-widest font-sans">
                  Resource Person / Keynote Speaker
                </div>

                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-oxford text-white flex items-center justify-center shrink-0 shadow-sm">
                    <User className="w-6 h-6" />
                  </div>
                  <div className="space-y-1 font-sans">
                    <h4 className="font-bold text-oxford text-lg sm:text-xl">
                      {event.speaker}
                    </h4>
                    {event.speakerTitle && (
                      <p className="text-sm text-slate-600 leading-relaxed">
                        {event.speakerTitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="pt-2 font-sans">
              <Link
                href="/events"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-oxford hover:text-cyan-dark transition-colors"
              >
                <span>Explore more department events</span>
                <ArrowLeft className="w-4 h-4 rotate-180" />
              </Link>
            </div>

          </div>

        </div>
      </section>
    </div>
  );
}
