'use client';

import * as React from 'react';
import { ImagePlus, X } from 'lucide-react';
import { ProviderLogoCropDialog } from '@/components/services/ProviderLogoCropDialog';
import { SQUARE_IMAGE_SIZE } from '@/lib/images/cropImageToSquareWebp';
import { MAX_POST_PHOTOS } from '@/lib/data/photo-limits';


type Props = {
  placeholder?: string;
  onSubmit: (content: string, images: string[]) => Promise<void> | void;
  disabled?: boolean;
  className?: string;
};

export default function CommentComposer({ placeholder = 'Write a comment…', onSubmit, disabled, className = '' }: Props) {
  const [value, setValue] = React.useState('');
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [photos, setPhotos] = React.useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = React.useState<string[]>([]);
  const [imageToCrop, setImageToCrop] = React.useState<string | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    const urls = photos.map((file) => URL.createObjectURL(file));
    setPhotoPreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [photos]);

  function revokeCropUrl() {
    if (imageToCrop) {
      URL.revokeObjectURL(imageToCrop);
      setImageToCrop(null);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  function handleCropComplete(file: File) {
    revokeCropUrl();
    setPhotos((prev) => (prev.length >= MAX_POST_PHOTOS ? prev : [...prev, file]));
  }

  function removePhoto(index: number) {
    setPhotos((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!value.trim()) return;
    try {
      setSubmitting(true);
      setError(null);
      const images: string[] = [];
      if (photos.length > 0) {
        setUploading(true);
        try {
          for (const file of photos.slice(0, MAX_POST_PHOTOS)) {
            const fd = new FormData();
            fd.append('file', file);
            const up = await fetch('/api/uploads/comment-image', { method: 'POST', body: fd });
            if (!up.ok) {
              const msg = await up.text();
              throw new Error(msg || 'Failed to upload image');
            }
            const uploaded = await up.json();
            if (uploaded?.url) images.push(uploaded.url);
          }
        } finally {
          setUploading(false);
        }
      }
      await onSubmit(value.trim(), images);
      setValue('');
      setPhotos([]);
      revokeCropUrl();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to post comment';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className={className}>
        <textarea
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={placeholder}
          rows={3}
          aria-label={placeholder.replace('…', '')}
          className="w-full rounded-xl border border-slate-300 bg-surface px-4 py-3 text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400"
          disabled={disabled || submitting}
        />
        {error ? <p className="mt-2 text-sm text-red-700 dark:text-red-300">{error}</p> : null}
        <div className="mt-2">
          {photoPreviews.length > 0 ? (
            <div className="mb-2 flex flex-wrap gap-2">
              {photoPreviews.map((src, i) => (
                <div key={src} className="relative">
                  <img
                    src={src}
                    alt={`Photo ${i + 1}`}
                    className="h-20 w-20 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                    width={80}
                    height={80}
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-slate-900/80 p-0.5 text-white hover:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    aria-label={`Remove photo ${i + 1}`}
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <label
            className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-within:ring-2 focus-within:ring-brand-500 dark:text-slate-200 dark:hover:bg-slate-800 ${
              disabled || submitting || photos.length >= MAX_POST_PHOTOS ? 'pointer-events-none opacity-50' : ''
            }`}
          >
            <ImagePlus className="h-4 w-4" aria-hidden />
            Add photo
            {photos.length ? ` (${photos.length} of ${MAX_POST_PHOTOS})` : ''}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              disabled={disabled || submitting || photos.length >= MAX_POST_PHOTOS || !!imageToCrop}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (photos.length >= MAX_POST_PHOTOS) {
                  setError(`You can add up to ${MAX_POST_PHOTOS} photos.`);
                  e.target.value = '';
                  return;
                }
                if (!file.type.startsWith('image/')) {
                  setError('Choose a JPEG, PNG or WebP image.');
                  e.target.value = '';
                  return;
                }
                setError(null);
                setImageToCrop(URL.createObjectURL(file));
              }}
            />
          </label>
          <button
            type="submit"
            className="ml-auto inline-flex min-h-11 items-center rounded-full bg-brand-600 px-5 font-semibold text-white hover:bg-brand-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 disabled:opacity-60 dark:bg-brand-200 dark:text-slate-900 dark:hover:bg-brand-100"
            disabled={disabled || submitting || uploading || !value.trim()}
          >
            {submitting || uploading ? 'Posting…' : 'Post'}
          </button>
        </div>
      </form>

      {imageToCrop ? (
        <ProviderLogoCropDialog
          imageSrc={imageToCrop}
          title="Crop photo"
          outputSize={SQUARE_IMAGE_SIZE}
          fileBaseName="comment-photo"
          onCancel={revokeCropUrl}
          onComplete={handleCropComplete}
        />
      ) : null}
    </>
  );
}
