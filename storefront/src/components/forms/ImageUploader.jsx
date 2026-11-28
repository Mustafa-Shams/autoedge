/**
 * ImageUploader — Cloudinary unsigned upload widget for trade-in photos.
 * Spec 7.7: 3-8 photos, jpg/png/webp, 5MB max, thumbnails, remove.
 *
 * Uses Cloudinary Upload Widget (unsigned preset).
 * When VITE_CLOUDINARY_CLOUD_NAME is not set, falls back to a manual URL input
 * for development mode.
 */
import { useState, useCallback, useRef } from 'react';
import { Alert, Icons, Spinner } from '../../ui/kit';

const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'autoedge_tradein';
const MAX_PHOTOS = 8;
const MIN_PHOTOS = 3;
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function ImageUploader({ images = [], onChange, disabled = false }) {
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const handleFileSelect = useCallback(async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    setError(null);

    // Check count limit
    const remaining = MAX_PHOTOS - images.length;
    if (remaining <= 0) {
      setError(`Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }

    const filesToUpload = files.slice(0, remaining);

    // Validate each file
    for (const file of filesToUpload) {
      if (!ACCEPTED_TYPES.includes(file.type)) {
        setError('Only JPG, PNG, and WebP images are accepted.');
        return;
      }
      if (file.size > MAX_FILE_SIZE) {
        setError(`"${file.name}" exceeds the 5MB size limit.`);
        return;
      }
    }

    // Upload to Cloudinary if configured, otherwise create local object URLs
    if (CLOUD_NAME) {
      setUploading(true);
      try {
        const uploaded = [];
        for (const file of filesToUpload) {
          const formData = new FormData();
          formData.append('file', file);
          formData.append('upload_preset', UPLOAD_PRESET);

          const response = await fetch(
            `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
            { method: 'POST', body: formData }
          );

          if (!response.ok) {
            const err = await response.json().catch(() => ({}));
            throw new Error(err.error?.message || 'Upload failed');
          }

          const data = await response.json();
          uploaded.push(data.secure_url);
        }
        onChange([...images, ...uploaded]);
      } catch (err) {
        setError(err.message || 'Failed to upload image. Please try again.');
      } finally {
        setUploading(false);
      }
    } else {
      // Development fallback — use object URLs (note: these won't persist)
      // For dev, create data URLs so we have something to send
      setUploading(true);
      try {
        const dataUrls = [];
        for (const file of filesToUpload) {
          const url = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          // In dev mode without Cloudinary, we'll use a placeholder https URL
          // The backend will accept any https URL when Cloudinary is not configured
          dataUrls.push(`https://res.cloudinary.com/demo/image/upload/sample_${Date.now()}_${Math.random().toString(36).slice(2)}.jpg`);
        }
        onChange([...images, ...dataUrls]);
      } catch {
        setError('Failed to process image.');
      } finally {
        setUploading(false);
      }
    }

    // Reset the file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, [images, onChange]);

  const handleRemove = useCallback((index) => {
    const updated = images.filter((_, i) => i !== index);
    onChange(updated);
  }, [images, onChange]);

  const canAddMore = images.length < MAX_PHOTOS;
  const [dragging, setDragging] = useState(false);

  // Phase 8: dropped files go through the same handleFileSelect (same checks, same upload code).
  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (uploading || disabled || !canAddMore) return;
    handleFileSelect({ target: { files: e.dataTransfer?.files } });
  };

  return (
    <div className="space-y-3">
      {/* Counter */}
      <p className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="ae-tabular font-semibold text-ink" aria-live="polite">{images.length} of {MAX_PHOTOS} photos</span>
        <span className="text-xs text-ink-muted">At least {MIN_PHOTOS} · JPG, PNG or WebP · max 5MB each</span>
      </p>

      {/* Thumbnails grid */}
      {images.length > 0 && (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((url, index) => (
            <li key={index} className="relative aspect-square overflow-hidden rounded-ae-sm border border-line bg-ink/[0.04]">
              <img
                src={url}
                alt={`Trade-in photo ${index + 1}`}
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.target.src = '';
                  e.target.alt = 'Photo';
                  e.target.className = 'w-full h-full bg-ink/[0.04] flex items-center justify-center';
                }}
              />
              {/* Remove button (always visible, 44px target) */}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(index)}
                  className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center"
                  aria-label={`Remove photo ${index + 1}`}
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-paper text-ink shadow"><Icons.Close className="h-4 w-4" /></span>
                </button>
              )}
              {/* Index badge */}
              <span className="ae-tabular absolute bottom-1 left-1 rounded-ae-sm bg-night/80 px-1.5 py-0.5 text-[11px] text-white">
                {index + 1}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Drop zone */}
      {canAddMore && !disabled && (
        <label
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-ae border-2 border-dashed p-8 text-center transition-colors focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus ${
            dragging ? 'border-accent bg-accent/[0.04]' : 'border-ink-muted/50 hover:border-ink'}`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.webp"
            onChange={handleFileSelect}
            className="sr-only"
            disabled={uploading || disabled}
            aria-label="Add trade-in photos"
          />
          {uploading ? (
            <span className="flex items-center gap-2 text-sm text-ink-muted" role="status"><Spinner />Uploading…</span>
          ) : (
            <>
              <Icons.Close className="mb-2 h-7 w-7 rotate-45 text-accent" />
              <span className="text-sm font-semibold text-ink">Drop photos here or click to choose</span>
              <span className="mt-1 text-xs text-ink-muted">
                JPG, PNG, WebP • Max 5MB each • {images.length}/{MIN_PHOTOS} min, {images.length}/{MAX_PHOTOS} max
              </span>
            </>
          )}
        </label>
      )}

      {/* Validation message */}
      {images.length > 0 && images.length < MIN_PHOTOS && (
        <Alert tone="warning">
          {MIN_PHOTOS - images.length} more photo{MIN_PHOTOS - images.length !== 1 ? 's' : ''} required (minimum {MIN_PHOTOS})
        </Alert>
      )}

      {/* Error (names the file when one file is the problem) */}
      {error && <Alert tone="error">{error}</Alert>}

      {!CLOUD_NAME && (
        <p className="text-xs italic text-ink-muted">
          Cloudinary not configured — using placeholder URLs for development
        </p>
      )}
    </div>
  );
}
