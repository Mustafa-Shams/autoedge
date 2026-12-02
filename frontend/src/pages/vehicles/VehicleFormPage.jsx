import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  Plus,
  Trash2,
  Image as ImageIcon,
  ChevronUp,
  ChevronDown,
  Star,
  Pencil,
  Check,
  X,
  AlertTriangle,
  Eye,
} from "lucide-react";
import { vehiclesApi } from "../../api/vehiclesApi";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import BackButton from "../../components/common/BackButton";
import PageHeader from "../../components/common/PageHeader";
import PhotoPreview from "../../components/vehicles/PhotoPreview";
import { UploadList, UploadPhotosButton, VehicleFormActions } from "../../components/vehicles/PhotoUploads";
import useLeaveWarning from "../../hooks/useLeaveWarning";
import { MAX_ADDITIONAL, NO_PLACE, freeSlots, placeUploaded, planUploads, progressText, runUploads, summaryMessage } from "../../utils/photoUploads";
import { newCarMileageCheck } from "../../utils/vehicleRules";
import { Alert, CarImage, VinInput } from "../../ui/kit";
import { VIN_MESSAGE, isValidVin } from "../../utils/vin";

const CONDITION_TYPES = ["New", "Used", "Certified"];
const FUEL_TYPES = ["Petrol", "Diesel", "Electric", "Hybrid"];
const TRANSMISSIONS = ["Automatic", "Manual"];
const BODY_TYPES = ["Sedan", "SUV", "Truck", "Hatchback", "Coupe", "Convertible", "Wagon", "Van"];
const DRIVETRAINS = ["FWD", "RWD", "AWD", "4WD"];

// Photo places, types and sizes: src/utils/photoUploads.js (the server re-checks everything, docs/IMAGE_PIPELINE.md).

function isValidUrl(str) {
  return /^https?:\/\/.+/i.test(str?.trim());
}

export default function VehicleFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Image state — {image_url, sort_order, credit?, source_url?}
  const [imageUrls, setImageUrls] = useState([]);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [urlError, setUrlError] = useState("");
  const [editingIndex, setEditingIndex] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [imageSaveError, setImageSaveError] = useState("");
  const [saving, setSaving] = useState(false);
  const [vinError, setVinError] = useState("");  // a duplicate (409) or old invalid VIN (422) from the server
  const newUrlRef = useRef(null);
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [uploadItems, setUploadItems] = useState([]);       // one row per picked file (staff-multi-upload)
  const [uploadMessage, setUploadMessage] = useState(null); // { tone, text }
  const uploadSeq = useRef(0);
  const imagesRef = useRef([]);   // latest additional photos, read after an await
  const saveErrorRef = useRef(null);
  const [previewIndex, setPreviewIndex] = useState(0); // 0 = main photo, then the additional photos in order

  const { data: existing, isLoading } = useQuery({
    queryKey: ["vehicle", id],
    queryFn: () => vehiclesApi.get(id),
    enabled: isEdit,
  });

  const { register, handleSubmit, reset, getValues, setValue, control, formState: { errors } } = useForm();

  // Photos in storefront order (main first) for the live preview and the automatic alt text.
  const [watchedMain, watchedYear, watchedMake, watchedModel] = useWatch({ control, name: ["main_image_url", "year", "make", "model"] });
  const mainUrl = (watchedMain || "").trim();
  const photoList = [mainUrl, ...imageUrls.map((img) => img.image_url)].filter(Boolean);
  const shownIndex = Math.min(previewIndex, Math.max(photoList.length - 1, 0));
  const vehicleName = [watchedYear, watchedMake, watchedModel].filter((part) => part && !Number.isNaN(part)).join(" ") || "This car";
  const photosFull = Boolean(mainUrl) && imageUrls.length >= MAX_ADDITIONAL;
  useEffect(() => { imagesRef.current = imageUrls; }, [imageUrls]);
  const confirmLeave = useLeaveWarning(uploading);

  // Populate form + images when existing data loads
  useEffect(() => {
    if (existing) {
      reset(existing);
      // Load existing images from the backend (Decision #23 — VehicleResponse now includes images[])
      if (existing.images && existing.images.length > 0) {
        setImageUrls(
          existing.images
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((img) => ({
              image_url: img.image_url,
              sort_order: img.sort_order,
              credit: img.credit || null,
              source_url: img.source_url || null,
            }))
        );
      }
    }
  }, [existing, reset]);

  // Vehicle create/update mutation — NO onSuccess navigate (we handle it after images)
  const mutation = useMutation({
    mutationFn: (data) =>
      isEdit ? vehiclesApi.update(id, data) : vehiclesApi.create(data),
  });

  const saveErrorShown = Boolean((mutation.isError && !vinError) || imageSaveError);

  // The save error sits at the bottom of a long form: bring it into view (and focus) when it appears.
  useEffect(() => {
    if (!saveErrorShown || !saveErrorRef.current) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    saveErrorRef.current.scrollIntoView?.({ behavior: reduce ? "auto" : "smooth", block: "center" });
    saveErrorRef.current.focus?.({ preventScroll: true });
  }, [saveErrorShown, imageSaveError, mutation.error]);

  // ── Image helpers ──────────────────────────────────────────────────

  function addImageUrl() {
    const url = newImageUrl.trim();
    setUrlError("");
    if (!url) return;
    if (!isValidUrl(url)) {
      setUrlError("URL must start with http:// or https://");
      return;
    }
    // Check for duplicates — also check against main_image_url
    const mainUrl = getValues("main_image_url")?.trim();
    const allUrls = imageUrls.map((img) => img.image_url);
    if (mainUrl && url === mainUrl) {
      setUrlError("This URL is already set as the main image");
      return;
    }
    if (allUrls.includes(url)) {
      setUrlError("Duplicate URL — this image is already added");
      return;
    }
    if (imageUrls.length >= MAX_ADDITIONAL) {
      setUrlError(`Maximum ${MAX_ADDITIONAL} additional images allowed`);
      return;
    }
    setImageUrls([...imageUrls, { image_url: url, sort_order: imageUrls.length + 1 }]);
    setNewImageUrl("");
  }

  // Upload several photos (staff-multi-upload): the server checks each one, removes location data and stores it.
  // They join the list here, after the existing photos and in the order picked, and are published only when the
  // vehicle is saved. Two are sent at a time; one failure does not stop the others.
  function patchUpload(id, patch) {
    setUploadItems((list) => list.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  }

  async function sendUploads(queue, { skipped = 0, failedBefore = 0 } = {}) {
    setUploading(true);
    const results = new Map();
    let failed = failedBefore;
    try {
      await runUploads(queue, (item) => vehiclesApi.uploadPhoto(item.file), (itemId, patch) => {
        if (patch.status === "done") results.set(itemId, patch);
        if (patch.status === "failed") failed += 1;
        patchUpload(itemId, patch);
      });
      // Place them in the order picked, not the order they finished.
      const done = queue.filter((item) => results.has(item.id));
      const before = { mainUrl: getValues("main_image_url")?.trim() || "", images: imagesRef.current };
      const placed = placeUploaded(before, done.map((item) => results.get(item.id).url));
      const added = (placed.mainUrl !== before.mainUrl ? 1 : 0) + placed.images.length - before.images.length;
      // Places can fill up while uploads run (a URL typed in by hand): those photos are not added.
      done.slice(added).forEach((item) => { patchUpload(item.id, { status: "failed", reason: NO_PLACE }); failed += 1; });
      if (placed.mainUrl !== before.mainUrl) setValue("main_image_url", placed.mainUrl, { shouldDirty: true });
      if (placed.images.length !== before.images.length) setImageUrls(placed.images);
      if (added) setPreviewIndex(before.mainUrl ? before.images.length + 1 : 0);
      const warnings = done.slice(0, added).map((item) => results.get(item.id).warning).filter(Boolean);
      setUploadMessage(summaryMessage({ added, failed, skipped, warnings }));
    } finally {
      setUploading(false);
    }
  }

  function pickPhotos(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length || uploading) return;
    setUploadMessage(null);
    const slots = freeSlots({ mainUrl: getValues("main_image_url"), additionalCount: imagesRef.current.length });
    const { items, skipped } = planUploads(files, slots, () => (uploadSeq.current += 1));
    setUploadItems(items);
    const queue = items.filter((item) => item.status === "waiting");
    const failedBefore = items.length - queue.length;
    if (!queue.length) {
      setUploadMessage(summaryMessage({ added: 0, failed: failedBefore, skipped }));
      return;
    }
    sendUploads(queue, { skipped, failedBefore });
  }

  function retryUpload(itemId) {
    const item = uploadItems.find((entry) => entry.id === itemId);
    if (!item || uploading) return;
    if (freeSlots({ mainUrl: getValues("main_image_url"), additionalCount: imagesRef.current.length }) < 1) {
      patchUpload(itemId, { reason: NO_PLACE });
      return;
    }
    setUploadMessage(null);
    patchUpload(itemId, { status: "waiting", reason: null });
    sendUploads([item]);
  }

  function removeImageUrl(index) {
    setImageUrls(imageUrls.filter((_, i) => i !== index));
    setDeleteConfirm(null);
  }

  function moveImage(index, direction) {
    const newList = [...imageUrls];
    const target = index + direction;
    if (target < 0 || target >= newList.length) return;
    [newList[index], newList[target]] = [newList[target], newList[index]];
    setImageUrls(newList);
  }

  function makeMain(index) {
    // Swap: selected additional becomes main, old main becomes first additional
    const currentMain = getValues("main_image_url")?.trim() || "";
    const selectedImg = imageUrls[index];
    // Set the new main via react-hook-form
    // We'll need to use setValue which we get from useForm
    // Actually, we can just manipulate the DOM input directly or use reset
    // Better: modify the form data in onSubmit. For now, update the displayed state:
    const newList = [...imageUrls];
    newList.splice(index, 1);
    // If old main exists, insert it at the beginning of additional images
    if (currentMain) {
      newList.unshift({ image_url: currentMain, sort_order: 0 });
    }
    setImageUrls(newList);
    // Update the main_image_url input
    const mainInput = document.querySelector('input[name="main_image_url"]');
    if (mainInput) {
      // React-hook-form synthetic event
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype, "value"
      ).set;
      nativeInputValueSetter.call(mainInput, selectedImg.image_url);
      mainInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  function startEdit(index) {
    setEditingIndex(index);
    setEditValue(imageUrls[index].image_url);
  }

  function confirmEdit(index) {
    const url = editValue.trim();
    if (!isValidUrl(url)) return;
    // Check duplicates
    const others = imageUrls.filter((_, i) => i !== index).map((img) => img.image_url);
    const mainUrl = getValues("main_image_url")?.trim();
    if (others.includes(url) || (mainUrl && url === mainUrl)) return;
    const newList = [...imageUrls];
    newList[index] = { ...newList[index], image_url: url };
    setImageUrls(newList);
    setEditingIndex(null);
    setEditValue("");
  }

  function cancelEdit() {
    setEditingIndex(null);
    setEditValue("");
  }

  // ── Submit ─────────────────────────────────────────────────────────

  async function onSubmit(data) {
    if (uploading) return; // the buttons are disabled too: nothing is saved while photos are still uploading
    setSaving(true);
    setImageSaveError("");
    setVinError("");

    // Auto-add pending URL if the user typed one but didn't click Add
    let finalImages = [...imageUrls];
    const pendingUrl = newImageUrl.trim();
    if (pendingUrl) {
      if (!isValidUrl(pendingUrl)) {
        setUrlError("URL must start with http:// or https://");
        setSaving(false);
        return;
      }
      const allUrls = finalImages.map((img) => img.image_url);
      const mainUrl = data.main_image_url?.trim();
      if (!allUrls.includes(pendingUrl) && pendingUrl !== mainUrl && finalImages.length < MAX_ADDITIONAL) {
        finalImages.push({ image_url: pendingUrl, sort_order: finalImages.length + 1 });
        setNewImageUrl("");
      }
    }

    // Parse numeric fields
    const payload = {
      ...data,
      price: parseFloat(data.price),
      mileage_km: parseInt(data.mileage_km) || 0,
      stock_quantity: Number.isInteger(data.stock_quantity) ? data.stock_quantity : 1,
      horsepower: data.horsepower ? parseInt(data.horsepower) : null,
      seats: data.seats ? parseInt(data.seats) : null,
      year: parseInt(data.year),
      is_published: data.is_published === true || data.is_published === "true",
    };

    // Clean up empty strings → null for optional fields
    for (const key of ["description", "main_image_url", "engine", "drivetrain", "vin_number", "notes", "color"]) {
      if (payload[key] === "") payload[key] = null;
    }

    // Don't send main_image_url in the vehicle payload — it will be set via bulk images
    // Actually, keep it so the vehicle row is correct even without the bulk call
    // But we'll also set it in the bulk call.

    try {
      const result = await mutation.mutateAsync(payload);
      const vehicleId = result.vehicle_id;

      // Atomic image save via bulk endpoint (Decision #23)
      await vehiclesApi.replaceImages(vehicleId, {
        main_image_url: payload.main_image_url || null,
        images: finalImages.map((img, i) => ({
          image_url: img.image_url,
          sort_order: i + 1,
          credit: img.credit || null,
          source_url: img.source_url || null,
        })),
      });

      // Invalidate queries and navigate
      queryClient.invalidateQueries(["vehicles"]);
      queryClient.invalidateQueries(["vehicle", String(vehicleId)]);
      navigate(`/vehicles/${vehicleId}`);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      if (detail) {
        // Show specific validation errors from the bulk endpoint
        if (Array.isArray(detail)) {
          setImageSaveError(detail.map((d) => d.msg || d.message || JSON.stringify(d)).join("; "));
        } else if (typeof detail === "string" && /\bVIN\b/.test(detail)) {
          setVinError(detail);  // shown at the VIN field
        } else if (typeof detail === "string") {
          setImageSaveError(detail);
        } else {
          setImageSaveError(JSON.stringify(detail));
        }
      } else {
        setImageSaveError(err.message || "An error occurred while saving.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (isEdit && isLoading) return <LoadingSpinner />;

  return (

      <div className="max-w-4xl">
        <PageHeader back={<BackButton fallback={isEdit ? `/vehicles/${id}` : "/vehicles"} label="Back" className="mb-2"
          onClick={uploading ? () => { if (confirmLeave()) navigate(-1); } : undefined} />}
          eyebrow="Inventory" title={isEdit ? "Edit Vehicle" : "Add New Vehicle"} />

        {/* Form */}
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-8 rounded-ae border border-line bg-surface p-5 sm:p-8"
        >
          {/* Basic Info */}
          <div>
            <h2 className="ae-display mb-4 text-xl uppercase text-ink">Basic Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Field label="Make" error={errors.make?.message}>
                <input {...register("make", { required: "Make is required" })} placeholder="e.g. Toyota" className="input" />
              </Field>
              <Field label="Model" error={errors.model?.message}>
                <input {...register("model", { required: "Model is required" })} placeholder="e.g. Camry" className="input" />
              </Field>
              <Field label="Year" error={errors.year ? (errors.year.message || "Enter a year between 1900 and 2100.") : undefined}>
                <input type="number" {...register("year", { required: true, min: 1900, max: 2100, valueAsNumber: true })} placeholder="e.g. 2023" className="input" />
              </Field>
              <Field label="Colour">
                <input {...register("color")} placeholder="e.g. Silver" className="input" />
              </Field>
              <Field label="Fuel Type">
                <select {...register("fuel_type")} className="input">
                  <option value="">Select...</option>
                  {FUEL_TYPES.map((f) => <option key={f} value={f}>{f}</option>)}
                </select>
              </Field>
              <Field label="Transmission">
                <select {...register("transmission")} className="input">
                  <option value="">Select...</option>
                  {TRANSMISSIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </Field>
              <Field label="Body Type">
                <select {...register("body_type")} className="input">
                  <option value="">Select...</option>
                  {BODY_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
                </select>
              </Field>
              <Field label="Condition">
                <select {...register("condition_type", { deps: ["mileage_km"] })} className="input">
                  {CONDITION_TYPES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </Field>
              <Field label="Mileage (km)" error={errors.mileage_km?.message}>
                <input type="number" {...register("mileage_km", {
                  valueAsNumber: true,
                  validate: (km) => newCarMileageCheck(getValues("condition_type"), km),
                })} placeholder="e.g. 12000" className="input" aria-invalid={Boolean(errors.mileage_km)} />
              </Field>
              <Controller name="vin_number" control={control} defaultValue=""
                rules={{ validate: (v) => !v || isValidVin(v) || VIN_MESSAGE }}
                render={({ field }) => (
                  <VinInput variant="boxed" optional label="VIN" value={field.value ?? ""} name={field.name}
                    onValueChange={(next) => { setVinError(""); field.onChange(next); }} onBlur={field.onBlur}
                    error={vinError || errors.vin_number?.message} hint="17 characters, from the chassis plate or registration book." />
                )} />
              <Field label="Price (USD)" error={errors.price?.message}>
                <input type="number" step="0.01" {...register("price", { required: "Price is required", valueAsNumber: true })} placeholder="e.g. 28500.00" className="input" />
              </Field>
              {isEdit && (
                <Field label="Status">
                  <input readOnly value={existing?.status ?? ""} className="input" />
                </Field>
              )}
            </div>
          </div>

          {/* Storefront Fields (P46) */}
          <div>
            <h2 className="ae-display mb-4 text-xl uppercase text-ink">Storefront Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <Field label="Stock Quantity">
                <input
                  type="number"
                  {...register("stock_quantity", { valueAsNumber: true, min: 0 })}
                  placeholder="1"
                  className="input"
                />
              </Field>
              <Field label="Engine">
                <input {...register("engine")} placeholder="e.g. 2.5L 4-cylinder" className="input" />
              </Field>
              <Field label="Horsepower">
                <input type="number" {...register("horsepower", { valueAsNumber: true })} placeholder="e.g. 203" className="input" />
              </Field>
              <Field label="Seats">
                <input type="number" {...register("seats", { valueAsNumber: true })} placeholder="e.g. 5" className="input" />
              </Field>
              <Field label="Drivetrain">
                <select {...register("drivetrain")} className="input">
                  <option value="">Select...</option>
                  {DRIVETRAINS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </Field>
              <Field label="Published on Storefront">
                <select {...register("is_published")} className="input">
                  <option value={true}>Yes — Visible</option>
                  <option value={false}>No — Hidden</option>
                </select>
              </Field>
            </div>
          </div>

          {/* Description */}
          <div>
            <Field label="Description">
              <textarea
                {...register("description")}
                rows={3}
                placeholder="e.g. One owner, full service history, new tyres…"
                className="input resize-none"
              />
            </Field>
          </div>

          {/* ── Images Section (Decision #23) ────────────────────────── */}
          <div>
            <h2 className="ae-display mb-2 text-xl uppercase text-ink">Images</h2>
            <p className="mb-4 text-sm text-ink-muted">
              Upload landscape JPEG, PNG or WebP photos (4:3 to 2:1; the site shows them 16:9), at least 1280 pixels wide (1600 or more looks
              sharper), up to 10 MB each. You can pick several at once; they are added in the order you pick them, and the first
              photo is the main photo. Location data is removed automatically.
            </p>

            <div className="mb-4 flex flex-wrap items-center gap-3">
              <UploadPhotosButton inputRef={fileRef} onPick={pickPhotos} uploading={uploading} full={photosFull} />
              <p className="min-w-0 flex-1 basis-60 text-sm text-ink-muted">
                Best: 16:9 landscape, car centred and filling about 65 to 70 percent of the width with empty space around it.
              </p>
              {photosFull && <span className="text-sm text-ink-muted">All {MAX_ADDITIONAL + 1} photo places are used.</span>}
            </div>
            {/* Progress for screen readers; the list below shows the same per file. */}
            <p id="vehicle-photo-upload-status" aria-live="polite" className="sr-only">{uploading ? progressText(uploadItems) : ""}</p>
            <UploadList items={uploadItems} onRetry={retryUpload} retryDisabled={uploading} />
            {uploadMessage && (
              <Alert tone={uploadMessage.tone} className="mb-4" role={uploadMessage.tone === "error" ? "alert" : "status"}>
                {uploadMessage.text}
              </Alert>
            )}

            <PhotoPreview url={photoList[shownIndex]} vehicleName={vehicleName} index={shownIndex} count={photoList.length} />

            {/* Main image URL */}
            <div className="mt-5">
              <Field label="Main Image URL (cover photo)">
                <input {...register("main_image_url")} placeholder="Filled in when you upload a photo" className="input" />
              </Field>
              {mainUrl && shownIndex !== 0 && (
                <button type="button" onClick={() => setPreviewIndex(0)} className="ae-link mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm">
                  <Eye aria-hidden="true" className="h-4 w-4" /> Preview the main photo
                </button>
              )}
            </div>

            {/* Additional images */}
            <div className="mt-5">
              <p className="ae-label mb-2 text-ink-muted">
                Additional image URLs <span className="ae-tabular">({imageUrls.length} of {MAX_ADDITIONAL})</span>
              </p>

              {/* Image list */}
              <div className="space-y-2">
                {imageUrls.map((img, i) => (
                  <div
                    key={`img-${i}`}
                    className="flex items-center gap-2 group"
                  >
                    {/* Thumbnail (kit thumb preset, new-UI placeholder if the link fails) */}
                    <CarImage src={img.image_url} preset="thumb" sizes="48px" markHeight={14}
                      alt={photoList.length ? `Photo ${i + (mainUrl ? 2 : 1)}` : ""} className="aspect-video w-16 shrink-0 rounded-ae-sm border border-line" />

                    {/* URL display / edit */}
                    <div className="flex-1 min-w-0">
                      {editingIndex === i ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="flex-1 input text-xs py-1"
                            autoFocus
                            aria-label={`Image ${i + 1} URL`}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") { e.preventDefault(); confirmEdit(i); }
                              if (e.key === "Escape") cancelEdit();
                            }}
                          />
                          <button type="button" onClick={() => confirmEdit(i)} aria-label={`Save image ${i + 1} URL`} className="inline-flex h-9 w-9 items-center justify-center text-status-available hover:text-status-available/80">
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={cancelEdit} aria-label="Cancel editing" className="inline-flex h-9 w-9 items-center justify-center text-ink-muted hover:text-ink">
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 bg-ink/[0.04] border border-line rounded-ae px-3 py-1.5">
                          <ImageIcon className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" />
                          <span className="text-xs text-ink-muted truncate">{img.image_url}</span>
                        </div>
                      )}
                    </div>

                    {/* Actions */}
                    {editingIndex !== i && (
                      <div className="flex items-center gap-0.5">
                        {/* Preview */}
                        <button
                          type="button"
                          onClick={() => setPreviewIndex(i + (mainUrl ? 1 : 0))}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-ae-sm text-ink-muted hover:text-ink transition-colors"
                          title="Preview this photo" aria-label={`Preview, image ${i + 1}`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {/* Make main */}
                        <button
                          type="button"
                          onClick={() => makeMain(i)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-ae-sm text-ink-muted hover:text-warning transition-colors"
                          title="Make this the main image" aria-label={`Make this the main image, image ${i + 1}`}
                        >
                          <Star className="w-3.5 h-3.5" />
                        </button>
                        {/* Edit */}
                        <button
                          type="button"
                          onClick={() => startEdit(i)}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-ae-sm text-ink-muted hover:text-accent transition-colors"
                          title="Edit URL" aria-label={`Edit URL, image ${i + 1}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {/* Move up */}
                        <button
                          type="button"
                          onClick={() => moveImage(i, -1)}
                          disabled={i === 0}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-ae-sm text-ink-muted hover:text-ink disabled:opacity-30 transition-colors"
                          title="Move up" aria-label={`Move up, image ${i + 1}`}
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        {/* Move down */}
                        <button
                          type="button"
                          onClick={() => moveImage(i, 1)}
                          disabled={i === imageUrls.length - 1}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-ae-sm text-ink-muted hover:text-ink disabled:opacity-30 transition-colors"
                          title="Move down" aria-label={`Move down, image ${i + 1}`}
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        {/* Delete */}
                        {deleteConfirm === i ? (
                          <div className="flex items-center gap-1 ml-1">
                            <span className="text-xs font-semibold text-status-cancelled">Delete?</span>
                            <button type="button" onClick={() => removeImageUrl(i)} aria-label={`Confirm delete image ${i + 1}`} className="inline-flex h-9 w-9 items-center justify-center text-status-cancelled hover:text-status-cancelled/80">
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" onClick={() => setDeleteConfirm(null)} aria-label="Keep image" className="inline-flex h-9 w-9 items-center justify-center text-ink-muted hover:text-ink">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirm(i)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-ae-sm text-ink-muted hover:text-status-cancelled transition-colors"
                            title="Delete" aria-label={`Delete, image ${i + 1}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}

                {/* Add new URL */}
                {imageUrls.length < MAX_ADDITIONAL && (
                  <div className="flex gap-2 mt-2">
                    <input
                      ref={newUrlRef}
                      type="text"
                      value={newImageUrl}
                      onChange={(e) => { setNewImageUrl(e.target.value); setUrlError(""); }}
                      placeholder="e.g. https://…"
                      aria-label="New image URL"
                      className="flex-1 input"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          addImageUrl();
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={addImageUrl}
                      disabled={!newImageUrl.trim()}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-ae-sm border border-ink px-4 text-sm font-semibold text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-40"
                    >
                      <Plus className="w-4 h-4" /> Add
                    </button>
                  </div>
                )}
              </div>

              {/* URL validation error */}
              {urlError && (
                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-danger" role="alert"><AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />{urlError}</p>
              )}

              {/* Pending URL warning */}
              {newImageUrl.trim() && !urlError && (
                <div className="mt-1.5 flex items-center gap-1.5 text-sm text-warning">
                  <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />
                  <span>This URL will be auto-added when you save.</span>
                </div>
              )}
            </div>
          </div>

          {/* Notes */}
          <Field label="Notes (staff only)">
            <textarea {...register("notes")} rows={2} placeholder="e.g. Awaiting second key" className="input resize-none" />
          </Field>

          {/* Error messages */}
          {saveErrorShown && (
            <Alert tone="error" ref={saveErrorRef} tabIndex={-1} data-testid="save-error">
              {imageSaveError || (typeof mutation.error?.response?.data?.detail === "string" ? mutation.error.response.data.detail : "") || "An error occurred."}
            </Alert>
          )}

          <VehicleFormActions isEdit={isEdit} saving={saving || mutation.isPending} uploading={uploading}
            onCancel={() => navigate(isEdit ? `/vehicles/${id}` : "/vehicles")} />
        </form>
      </div>

  );
}

// ── Field component ──────────────────────────────────────────────────

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block">
        <span className="ae-label mb-1.5 block text-ink-muted">{label}</span>
        {children}
      </label>
      {error && (
        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-danger" role="alert">
          <AlertTriangle aria-hidden="true" className="h-4 w-4 shrink-0" />{error}
        </p>
      )}
    </div>
  );
}
