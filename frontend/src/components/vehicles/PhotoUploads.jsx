import { AlertTriangle, Check, Clock, RotateCcw, Upload } from "lucide-react";
import { SlantButton, Spinner } from "../../ui/kit";
import { PHOTO_ACCEPT } from "../../utils/photoUploads";

/*
 * Staff vehicle form, several photos at once (staff-multi-upload). Presentational pieces only; the page owns the
 * state and src/utils/photoUploads.js holds the rules. Tokens only (accent, ink, line, success, danger).
 */

/** The file picker (several files) and its visible button. Disabled while uploads run or when every place is used. */
export function UploadPhotosButton({ inputRef, onPick, uploading, full }) {
  const disabled = uploading || full;
  return (
    <>
      <input ref={inputRef} id="vehicle-photo-upload" type="file" accept={PHOTO_ACCEPT} multiple className="sr-only"
        tabIndex={-1} aria-hidden="true" onChange={onPick} disabled={disabled} />
      <button type="button" onClick={() => inputRef.current?.click()} disabled={disabled} aria-busy={uploading || undefined}
        aria-describedby="vehicle-photo-upload-status"
        className="inline-flex min-h-[44px] items-center gap-2 rounded-ae-sm bg-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-45">
        {uploading ? <Spinner /> : <Upload aria-hidden="true" className="h-4 w-4" />}
        {uploading ? "Checking and uploading…" : "Upload photos"}
      </button>
    </>
  );
}

const STATUS = {
  waiting: { label: "Waiting", tone: "text-ink-muted", Icon: Clock },
  uploading: { label: "Uploading…", tone: "text-ink", Icon: null },
  done: { label: "Done", tone: "text-success", Icon: Check },
  failed: { label: "Failed", tone: "text-danger", Icon: AlertTriangle },
};

/** One row per picked file: name, status, the reason if it failed, and Retry where trying again can help. */
export function UploadList({ items, onRetry, retryDisabled }) {
  if (!items.length) return null;
  return (
    <ul aria-label="Photos being uploaded" data-testid="upload-list"
      className="mb-4 divide-y divide-line rounded-ae-sm border border-line bg-surface">
      {items.map((item) => {
        const s = STATUS[item.status] || STATUS.waiting;
        return (
          <li key={item.id} data-status={item.status} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-sm">
            <span className="min-w-0 flex-1 basis-40 truncate text-ink" title={item.name}>{item.name}</span>
            <span className={`inline-flex items-center gap-1.5 font-semibold ${s.tone}`}>
              {item.status === "uploading" ? <Spinner /> : <s.Icon aria-hidden="true" className="h-4 w-4 shrink-0" />}
              {s.label}
            </span>
            {item.status === "failed" && item.retryable && (
              <button type="button" onClick={() => onRetry(item.id)} disabled={retryDisabled}
                aria-label={`Retry ${item.name}`}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-ae-sm border border-ink px-3 font-semibold text-ink transition-colors hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:opacity-40">
                <RotateCcw aria-hidden="true" className="h-4 w-4" /> Retry
              </button>
            )}
            {item.reason && <p className="w-full text-ink-muted">{item.reason}</p>}
            {item.status === "done" && item.warning && <p className="w-full text-ink-muted">{item.warning}</p>}
          </li>
        );
      })}
    </ul>
  );
}

/** Cancel and Update/Add. Both wait while photos upload, so nothing is saved without them. */
export function VehicleFormActions({ isEdit, saving, uploading, onCancel }) {
  return (
    <div className="flex flex-col-reverse gap-4 border-t border-line pt-6 sm:flex-row sm:justify-end">
      <SlantButton variant="outline" arrow={false} onClick={onCancel} disabled={uploading} className="justify-center">Cancel</SlantButton>
      <SlantButton type="submit" loading={saving} loadingLabel="Saving..." disabled={uploading} className="justify-center">
        {isEdit ? "Update Vehicle" : "Add Vehicle"}
      </SlantButton>
    </div>
  );
}
