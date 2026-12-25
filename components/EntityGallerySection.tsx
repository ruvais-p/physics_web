/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Images,
  Trash2,
  RefreshCw,
  Eye,
  X,
  AlertCircle,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  FileImage,
  UploadCloud,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent } from '@/components/ui/dialog';

export type GalleryEntityKind = 'research' | 'facilities' | 'centres';

export interface EntityGalleryImage {
  id: number;
  imagePath: string;
  sortOrder: number;
  caption?: string | null;
}

export interface QueuedGalleryImage {
  file: File;
  caption: string;
}

export async function uploadQueuedGalleryImages(
  entityType: GalleryEntityKind,
  entityId: string,
  queuedFiles: QueuedGalleryImage[]
): Promise<string | null> {
  if (!queuedFiles.length) return null;

  const { collectionBase } = ENDPOINT_CONFIG[entityType];
  const galleryFormData = new FormData();
  queuedFiles.forEach((item) => {
    galleryFormData.append('images', item.file);
    galleryFormData.append('captions', item.caption || '');
  });

  try {
    const res = await fetch(`${collectionBase}/${entityId}/images`, {
      method: 'POST',
      body: galleryFormData,
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      return errData.error || 'Unknown upload error';
    }
    return null;
  } catch {
    return 'Network error while uploading gallery photos';
  }
}

interface EntityGallerySectionProps {
  entityId: string | null;
  entityType: GalleryEntityKind;
  title: string;
  createButtonLabel: string;
  updateButtonLabel: string;
  queuedFiles?: QueuedGalleryImage[];
  setQueuedFiles?: React.Dispatch<React.SetStateAction<QueuedGalleryImage[]>>;
}

const ENDPOINT_CONFIG: Record<
  GalleryEntityKind,
  { collectionBase: string; itemBase: string }
> = {
  research: {
    collectionBase: '/api/research',
    itemBase: '/api/research-images',
  },
  facilities: {
    collectionBase: '/api/facilities',
    itemBase: '/api/facility-images',
  },
  centres: {
    collectionBase: '/api/centres',
    itemBase: '/api/centre-images',
  },
};

const MAX_PHOTOS = 5;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

export default function EntityGallerySection({
  entityId,
  entityType,
  title,
  createButtonLabel,
  updateButtonLabel,
  queuedFiles,
  setQueuedFiles,
}: EntityGallerySectionProps) {
  const [images, setImages] = useState<EntityGalleryImage[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const [internalFiles, setInternalFiles] = useState<QueuedGalleryImage[]>([]);
  const activeFiles = queuedFiles ?? internalFiles;
  const updateFiles = setQueuedFiles ?? setInternalFiles;

  const [editingCaptions, setEditingCaptions] = useState<Record<number, string>>({});
  const [savingCaptionId, setSavingCaptionId] = useState<number | null>(null);

  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const endpoints = ENDPOINT_CONFIG[entityType];

  const fetchGalleryImages = useCallback(async () => {
    if (!entityId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${endpoints.collectionBase}/${entityId}/images`);
      if (res.ok) {
        const data = await res.json();
        setImages(data);
      } else {
        const err = await res.json().catch(() => ({}));
        setError(err.error || 'Failed to load gallery images');
      }
    } catch (err: unknown) {
      console.error('Error loading gallery images:', err);
      setError('Failed to fetch gallery images');
    } finally {
      setLoading(false);
    }
  }, [entityId, endpoints.collectionBase]);

  useEffect(() => {
    if (!entityId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${endpoints.collectionBase}/${entityId}/images`);
        if (cancelled) return;
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setImages(data);
        } else {
          const err = await res.json().catch(() => ({}));
          if (!cancelled) setError(err.error || 'Failed to load gallery images');
        }
      } catch (err: unknown) {
        console.error('Error loading gallery images:', err);
        if (!cancelled) setError('Failed to fetch gallery images');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [entityId, endpoints.collectionBase]);

  const displayedImages = useMemo(() => (entityId ? images : []), [entityId, images]);

  const filePreviews = useMemo(() => {
    return activeFiles.map((item) => URL.createObjectURL(item.file));
  }, [activeFiles]);

  useEffect(() => {
    return () => {
      filePreviews.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [filePreviews]);

  const addFilesToQueue = (newFiles: File[]) => {
    setError(null);
    setSuccess(null);
    if (newFiles.length === 0) return;

    const validNewFiles: File[] = [];
    for (const f of newFiles) {
      const isFormatValid =
        ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'].includes(f.type) ||
        /\.(jpg|jpeg|png|webp)$/i.test(f.name);

      if (!isFormatValid) {
        setError(`File "${f.name}" is not a supported format. Please upload JPG, PNG, or WebP images.`);
        return;
      }

      if (f.size > MAX_FILE_BYTES) {
        setError(`File "${f.name}" exceeds maximum 10MB size limit.`);
        return;
      }

      validNewFiles.push(f);
    }

    const currentTotalCount = displayedImages.length + activeFiles.length;
    if (currentTotalCount + validNewFiles.length > MAX_PHOTOS) {
      setError(
        `Cannot add ${validNewFiles.length} photo(s). Maximum limit of ${MAX_PHOTOS} photos reached (currently ${displayedImages.length} uploaded + ${activeFiles.length} queued).`
      );
      return;
    }

    updateFiles((prev) => [
      ...prev,
      ...validNewFiles.map((file) => ({ file, caption: '' })),
    ]);
  };

  const handleQueuedCaptionChange = (index: number, caption: string) => {
    updateFiles((prev) => {
      const next = [...prev];
      if (next[index]) {
        next[index] = { ...next[index], caption };
      }
      return next;
    });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    addFilesToQueue(files);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const files = Array.from(e.dataTransfer.files || []);
    addFilesToQueue(files);
  };

  const removeSelectedFile = (index: number) => {
    updateFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleDelete = async (imageId: number) => {
    if (!confirm('Are you sure you want to delete this gallery image? This action cannot be undone.')) return;

    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`${endpoints.itemBase}/${imageId}`, {
        method: 'DELETE',
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete image');
      }

      setSuccess('Gallery image deleted.');
      setImages((prev) => prev.filter((img) => img.id !== imageId));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to delete image';
      setError(msg);
    }
  };

  const handleSaveExistingCaption = async (imageId: number) => {
    const newCaption = editingCaptions[imageId] ?? '';
    setSavingCaptionId(imageId);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch(`${endpoints.itemBase}/${imageId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caption: newCaption.trim() || null }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to update caption');
      }

      const updated = await res.json();
      setImages((prev) =>
        prev.map((img) => (img.id === imageId ? { ...img, caption: updated.caption ?? null } : img))
      );
      setSuccess('Photo caption updated.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update caption';
      setError(msg);
    } finally {
      setSavingCaptionId(null);
    }
  };

  const totalPhotosCount = displayedImages.length + activeFiles.length;

  return (
    <div className="space-y-4 pt-4 border-t border-slate-200">
      <input
        type="file"
        ref={fileInputRef}
        multiple
        onChange={handleFileSelect}
        accept="image/jpeg,image/jpg,image/png,image/webp"
        className="hidden"
      />

      {/* Header & Counter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <Images className="w-4 h-4 text-oxford" />
            <h3 className="font-serif font-bold text-sm sm:text-base text-slate-900">{title}</h3>
          </div>
          <p className="text-xs text-slate-600 font-sans">
            Add photos and optional captions (up to {MAX_PHOTOS} max). Queued photos are uploaded automatically when saving.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant="outline"
            className={`font-mono text-xs px-3 py-1 font-bold ${
              totalPhotosCount >= MAX_PHOTOS
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
            }`}
          >
            {entityId
              ? activeFiles.length > 0
                ? `${totalPhotosCount}/${MAX_PHOTOS} (${displayedImages.length} saved, ${activeFiles.length} queued)`
                : `${displayedImages.length}/${MAX_PHOTOS} Photos`
              : `${activeFiles.length}/${MAX_PHOTOS} Queued`}
          </Badge>
          {entityId && (
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={fetchGalleryImages}
              className="h-8 w-8 text-slate-600"
              title="Refresh Gallery"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {totalPhotosCount < MAX_PHOTOS && (
        <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-4 space-y-3 font-sans">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <UploadCloud className="w-4 h-4 text-oxford" />
              <span>Queue Photos for Gallery</span>
            </label>
            <span className="text-[11px] text-slate-500 font-mono">
              Available slots: {MAX_PHOTOS - totalPhotosCount}
            </span>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOver(true);
            }}
            onDragLeave={() => setIsDraggingOver(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
              isDraggingOver
                ? 'border-oxford bg-oxford/5 shadow-inner'
                : 'border-slate-300 hover:border-oxford hover:bg-slate-100/60'
            }`}
          >
            <div className="space-y-1.5">
              <div className="w-10 h-10 rounded-xl bg-oxford/10 text-oxford mx-auto flex items-center justify-center border border-oxford/20">
                <FileImage className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-slate-900">
                Drag &amp; Drop multiple images here, or <span className="text-indigo-600 underline">browse files</span>
              </p>
              <p className="text-[11px] text-slate-500">
                Supports JPG, PNG, WebP up to 10MB each (auto-optimized to WebP)
              </p>
            </div>
          </div>

          {activeFiles.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">
                  Queued Photos ({activeFiles.length})
                </span>
                <button
                  type="button"
                  onClick={() => updateFiles([])}
                  className="text-[11px] font-semibold text-rose-600 hover:underline cursor-pointer"
                >
                  Clear Queue
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-64 overflow-y-auto p-1 pr-2">
                {activeFiles.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col sm:flex-row sm:items-center gap-3 p-2.5 bg-white rounded-xl border border-slate-200/90 shadow-2xs"
                  >
                    <div className="relative w-14 h-14 rounded-lg overflow-hidden border border-slate-200 bg-slate-900 shrink-0">
                      {filePreviews[idx] && (
                        <img
                          src={filePreviews[idx]}
                          alt={item.file.name}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800 truncate" title={item.file.name}>
                          {item.file.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeSelectedFile(idx)}
                          className="text-slate-400 hover:text-rose-600 transition-colors p-1 cursor-pointer"
                          title="Remove from queue"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <input
                        type="text"
                        value={item.caption}
                        onChange={(e) => handleQueuedCaptionChange(idx, e.target.value)}
                        placeholder="Add caption (optional)..."
                        className="w-full text-xs px-2.5 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-oxford rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-oxford transition-all placeholder:text-slate-400"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeFiles.length > 0 && (
            <div className="flex items-center gap-2.5 p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-900 font-medium">
              <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                <strong>Ready to upload:</strong> {activeFiles.length} photo(s) will be uploaded automatically when you click{' '}
                <span className="font-semibold underline">
                  &quot;{entityId ? updateButtonLabel : createButtonLabel}&quot;
                </span>{' '}
                below.
              </span>
            </div>
          )}
        </div>
      )}

      {entityId && (
        <div className="space-y-3 font-sans">
          <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
            <span>Uploaded Gallery Images ({displayedImages.length})</span>
          </div>

          {displayedImages.length === 0 ? (
            <div className="p-6 text-center bg-slate-50/50 rounded-2xl border border-dashed border-slate-200 space-y-1">
              <Images className="w-6 h-6 mx-auto text-slate-400" />
              <p className="text-xs font-semibold text-slate-700">No gallery images uploaded yet</p>
              <p className="text-[11px] text-slate-400">
                Queue photos above and click &quot;{updateButtonLabel}&quot; to display them on the public page.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {displayedImages.map((img, idx) => {
                const currentCaptionVal =
                  editingCaptions[img.id] !== undefined ? editingCaptions[img.id] : img.caption || '';
                const isCaptionChanged =
                  editingCaptions[img.id] !== undefined && editingCaptions[img.id] !== (img.caption || '');

                return (
                  <div
                    key={img.id}
                    className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col justify-between group hover:border-slate-300 transition-all"
                  >
                    <div className="aspect-[4/3] w-full relative bg-slate-900 cursor-pointer overflow-hidden group/img">
                      <img
                        src={img.imagePath}
                        alt={img.caption || `Gallery ${idx + 1}`}
                        onClick={() => setLightboxIndex(idx)}
                        className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                      />
                      <div
                        onClick={() => setLightboxIndex(idx)}
                        className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white"
                      >
                        <Eye className="w-6 h-6" />
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(img.id);
                        }}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white shadow-md transition-all cursor-pointer z-10"
                        title="Delete Image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="p-2.5 bg-white border-t border-slate-100 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-slate-500">Caption</span>
                        {isCaptionChanged && (
                          <span className="text-[10px] text-amber-600 font-medium">Unsaved</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={currentCaptionVal}
                          onChange={(e) => setEditingCaptions((prev) => ({ ...prev, [img.id]: e.target.value }))}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSaveExistingCaption(img.id);
                            }
                          }}
                          placeholder="Add caption..."
                          className="flex-1 min-w-0 text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-oxford focus:bg-white transition-all"
                        />
                        {isCaptionChanged && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={savingCaptionId === img.id}
                            onClick={() => handleSaveExistingCaption(img.id)}
                            className="h-7 text-xs px-2.5 bg-oxford hover:bg-oxford/90 text-white font-medium shrink-0 cursor-pointer"
                          >
                            {savingCaptionId === img.id ? 'Saving...' : 'Save'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {lightboxIndex !== null && displayedImages[lightboxIndex] && (
        <Dialog open={lightboxIndex !== null} onOpenChange={() => setLightboxIndex(null)}>
          <DialogContent className="max-w-4xl bg-black/95 border-none text-white p-4 shadow-2xl rounded-3xl">
            <div className="relative space-y-4 flex flex-col items-center">
              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                className="absolute -top-2 right-0 p-2 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>

              <div className="w-full aspect-[16/10] max-h-[70vh] relative overflow-hidden rounded-2xl bg-slate-950 flex flex-col items-center justify-center">
                <img
                  src={displayedImages[lightboxIndex].imagePath}
                  alt={displayedImages[lightboxIndex].caption || `Preview ${lightboxIndex + 1}`}
                  className="max-h-[60vh] max-w-full object-contain"
                />
                {displayedImages[lightboxIndex].caption && (
                  <div className="mt-2 px-4 py-1.5 rounded-lg bg-black/60 text-center max-w-xl">
                    <p className="text-xs sm:text-sm text-slate-200 font-sans">
                      {displayedImages[lightboxIndex].caption}
                    </p>
                  </div>
                )}
              </div>

              <div className="w-full flex items-center justify-between px-4 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={lightboxIndex === 0}
                  onClick={() => setLightboxIndex(lightboxIndex - 1)}
                  className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                >
                  <ArrowLeft className="w-4 h-4 mr-1" />
                  <span>Previous</span>
                </Button>

                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono text-slate-300">
                    {lightboxIndex + 1} of {displayedImages.length}
                  </span>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      const curId = displayedImages[lightboxIndex].id;
                      setLightboxIndex(null);
                      handleDelete(curId);
                    }}
                    className="bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs px-3 py-1 flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete Photo</span>
                  </Button>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={lightboxIndex === displayedImages.length - 1}
                  onClick={() => setLightboxIndex(lightboxIndex + 1)}
                  className="bg-white/10 text-white border-white/20 hover:bg-white/20"
                >
                  <span>Next</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
