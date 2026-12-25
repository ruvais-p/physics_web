/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useEffect } from 'react';
import { Images, Eye, X, ChevronLeft, ChevronRight } from 'lucide-react';

export interface PublicGalleryImage {
  id: number;
  imagePath: string;
  sortOrder: number;
  caption?: string | null;
}

interface PhotoGallerySectionProps {
  title?: string;
  itemTitle: string;
  images?: PublicGalleryImage[];
  className?: string;
}

export default function PhotoGallerySection({
  title = 'Photo Gallery',
  itemTitle,
  images = [],
  className = 'pb-2',
}: PhotoGallerySectionProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (lightboxIndex === null || images.length === 0) return;
      if (e.key === 'ArrowLeft' && lightboxIndex > 0) {
        setLightboxIndex(lightboxIndex - 1);
      } else if (e.key === 'ArrowRight' && lightboxIndex < images.length - 1) {
        setLightboxIndex(lightboxIndex + 1);
      } else if (e.key === 'Escape') {
        setLightboxIndex(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, images.length]);

  if (!images || images.length === 0) {
    return null;
  }

  return (
    <>
      <div className={`space-y-6 ${className}`}>
        <div className="flex items-center gap-3">
          <Images className="w-6 h-6 text-oxford" />
          <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-oxford">
            {title}
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-5">
          {images.map((img, idx) => (
            <div
              key={img.id}
              onClick={() => setLightboxIndex(idx)}
              className="flex flex-col bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition-all cursor-pointer group"
            >
              <div className="aspect-[4/3] w-full bg-slate-900 relative overflow-hidden">
                <img
                  src={img.imagePath}
                  alt={img.caption || `${itemTitle} photo ${idx + 1}`}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-sans text-xs font-bold gap-1.5">
                  <Eye className="w-5 h-5" />
                  <span>View Photo</span>
                </div>
              </div>
              {img.caption && (
                <div className="p-3 bg-white border-t border-slate-100 flex-1 flex items-center">
                  <p className="text-xs sm:text-sm text-slate-700 font-sans font-medium line-clamp-2 leading-snug">
                    {img.caption}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {lightboxIndex !== null && images[lightboxIndex] && (
        <div className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 animate-fadeIn font-sans">
          <div className="flex items-center justify-between text-white max-w-7xl w-full mx-auto">
            <div className="flex items-center gap-2">
              <Images className="w-5 h-5 text-cyan-accent" />
              <span className="text-sm font-bold truncate max-w-xs sm:max-w-md">{itemTitle}</span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-xs font-mono text-slate-400">
                {lightboxIndex + 1} / {images.length}
              </span>
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="p-2 text-slate-400 hover:text-white rounded-full bg-white/10 hover:bg-white/20 transition-all cursor-pointer"
                title="Close Lightbox (Esc)"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4 max-w-7xl w-full mx-auto">
            {lightboxIndex > 0 && (
              <button
                type="button"
                onClick={() => setLightboxIndex(lightboxIndex - 1)}
                className="absolute left-2 sm:left-4 z-10 p-3 rounded-full bg-white/10 hover:bg-white/30 text-white backdrop-blur-md transition-all cursor-pointer"
                title="Previous Image (Left Arrow)"
              >
                <ChevronLeft className="w-6 h-6 sm:w-8 sm:h-8" />
              </button>
            )}

            <div className="max-w-full max-h-[75vh] flex flex-col items-center justify-center overflow-hidden">
              <div className="max-w-full max-h-[66vh] flex items-center justify-center overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
                <img
                  src={images[lightboxIndex].imagePath}
                  alt={images[lightboxIndex].caption || `Photo ${lightboxIndex + 1}`}
                  className="max-w-full max-h-[66vh] object-contain rounded-2xl"
                />
              </div>
              {images[lightboxIndex].caption && (
                <div className="mt-3 px-5 py-2 rounded-xl bg-black/75 backdrop-blur-md border border-white/15 max-w-2xl text-center shadow-lg">
                  <p className="text-sm sm:text-base text-slate-100 font-sans font-medium leading-relaxed">
                    {images[lightboxIndex].caption}
                  </p>
                </div>
              )}
            </div>

            {lightboxIndex < images.length - 1 && (
              <button
                type="button"
                onClick={() => setLightboxIndex(lightboxIndex + 1)}
                className="absolute right-2 sm:right-4 z-10 p-3 rounded-full bg-white/10 hover:bg-white/30 text-white backdrop-blur-md transition-all cursor-pointer"
                title="Next Image (Right Arrow)"
              >
                <ChevronRight className="w-6 h-6 sm:w-8 sm:h-8" />
              </button>
            )}
          </div>

          <div className="max-w-4xl w-full mx-auto overflow-x-auto py-2">
            <div className="flex justify-center gap-2 shrink-0">
              {images.map((img, i) => (
                <button
                  type="button"
                  key={img.id}
                  onClick={() => setLightboxIndex(i)}
                  className={`w-14 h-14 rounded-xl overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                    i === lightboxIndex ? 'border-cyan-accent scale-105 shadow-lg' : 'border-white/20 opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img.imagePath} alt={`Thumb ${i + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
