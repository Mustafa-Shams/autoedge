import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { UploadList, UploadPhotosButton, VehicleFormActions } from "./PhotoUploads";

const ref = { current: null };
const noop = () => {};

describe("Upload photos button (staff-multi-upload)", () => {
  it("lets staff pick several JPEG, PNG or WebP files", () => {
    const html = renderToStaticMarkup(<UploadPhotosButton inputRef={ref} onPick={noop} uploading={false} full={false} />);
    expect(html).toMatch(/<input[^>]*type="file"[^>]*accept="image\/jpeg,image\/png,image\/webp"[^>]*multiple=""/);
    expect(html).toContain("Upload photos");
    expect(html).toContain('aria-describedby="vehicle-photo-upload-status"');
    expect(html).not.toMatch(/disabled=""/);
    // Same look as before: accent button, 44px target.
    expect(html).toContain("min-h-[44px] items-center gap-2 rounded-ae-sm bg-accent px-4 text-sm font-semibold text-white");
  });

  it("is disabled while uploads run, and when every photo place is used", () => {
    const busy = renderToStaticMarkup(<UploadPhotosButton inputRef={ref} onPick={noop} uploading full={false} />);
    expect(busy.match(/disabled=""/g)).toHaveLength(2);       // the picker and the button
    expect(busy).toContain("Checking and uploading…");
    expect(busy).toContain('aria-busy="true"');
    const full = renderToStaticMarkup(<UploadPhotosButton inputRef={ref} onPick={noop} uploading={false} full />);
    expect(full.match(/disabled=""/g)).toHaveLength(2);
  });
});

describe("Per-file progress list", () => {
  const items = [
    { id: 1, name: "front.jpg", status: "done", reason: null, retryable: true },
    { id: 2, name: "side.jpg", status: "uploading", reason: null, retryable: true },
    { id: 3, name: "rear.jpg", status: "waiting", reason: null, retryable: true },
    { id: 4, name: "interior.jpg", status: "failed", reason: "This photo is 1024 pixels wide. Listing photos must be at least 1280 pixels wide.", retryable: true },
    { id: 5, name: "logo.gif", status: "failed", reason: "Only JPEG, PNG or WebP photos can be used. Choose a different file.", retryable: false },
  ];

  it("shows waiting, uploading, done and failed with the reason", () => {
    const html = renderToStaticMarkup(<UploadList items={items} onRetry={noop} retryDisabled={false} />);
    for (const label of ["Done", "Uploading…", "Waiting", "Failed"]) expect(html).toContain(label);
    expect(html).toContain("at least 1280 pixels wide");
    expect(html.indexOf("front.jpg")).toBeLessThan(html.indexOf("side.jpg"));  // order picked
    expect(html).toContain('aria-label="Photos being uploaded"');
  });

  it("offers Retry only for files that can succeed on a second try, and locks it during uploads", () => {
    const html = renderToStaticMarkup(<UploadList items={items} onRetry={noop} retryDisabled={false} />);
    expect(html).toContain('aria-label="Retry interior.jpg"');
    expect(html).not.toContain("Retry logo.gif");
    const busy = renderToStaticMarkup(<UploadList items={items} onRetry={noop} retryDisabled />);
    expect(busy).toMatch(/<button[^>]*disabled=""[^>]*aria-label="Retry interior.jpg"/);
  });

  it("renders nothing when no file was picked, and uses token classes only", () => {
    expect(renderToStaticMarkup(<UploadList items={[]} onRetry={noop} />)).toBe("");
    const html = renderToStaticMarkup(<UploadList items={items} onRetry={noop} />);
    expect(html).toMatch(/text-success/);
    expect(html).toMatch(/text-danger/);
    expect(html).not.toMatch(/rgba?\(|#[0-9a-f]{3,6}\b/i);
  });
});

describe("Form actions", () => {
  it("disables Update and Cancel while photos upload", () => {
    const html = renderToStaticMarkup(<VehicleFormActions isEdit saving={false} uploading onCancel={noop} />);
    expect(html).toContain("Update Vehicle");
    expect(html.match(/<button[^>]*disabled=""/g)).toHaveLength(2);
  });

  it("enables them again when uploads finish", () => {
    const html = renderToStaticMarkup(<VehicleFormActions isEdit={false} saving={false} uploading={false} onCancel={noop} />);
    expect(html).toContain("Add Vehicle");
    expect(html).not.toMatch(/disabled=""/);
  });
});

describe("Vehicle form wiring", () => {
  const page = readFileSync(resolve(process.cwd(), "src/pages/vehicles/VehicleFormPage.jsx"), "utf8");

  it("uses the multi-upload pieces, a polite live region and the leave warning", () => {
    expect(page).toContain("<UploadPhotosButton");
    expect(page).toContain('aria-live="polite"');
    expect(page).toContain("useLeaveWarning(uploading)");
    expect(page).toContain("uploading={uploading}");
    expect(page).toMatch(/if \(uploading\) return;/);            // no save while uploads run
  });

  it("brings the bottom save error into view when it appears", () => {
    expect(page).toContain("scrollIntoView");
    expect(page).toMatch(/<Alert tone="error" ref=\{saveErrorRef\}/);
  });
});
