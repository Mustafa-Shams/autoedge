import { describe, expect, it } from "vitest";
import {
  MAX_ADDITIONAL, NO_PLACE, NOT_CONFIGURED, PHOTO_ACCEPT, TOO_LARGE, UPLOAD_CONCURRENCY, WRONG_TYPE,
  checkPhotoFile, freeSlots, placeUploaded, planUploads, progressText, runUploads, summaryMessage, uploadErrorText,
} from "./photoUploads";

const MB = 1024 * 1024;
const file = (name, type = "image/jpeg", size = 2 * MB) => ({ name, type, size });
const url = (n) => `https://res.cloudinary.com/demo/image/upload/v1/autoedge/vehicles/${n}.jpg`;
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("multi-select and per-file checks", () => {
  it("accepts JPEG, PNG and WebP, each checked on its own", () => {
    expect(PHOTO_ACCEPT).toBe("image/jpeg,image/png,image/webp");
    expect(checkPhotoFile(file("a.jpg"))).toBeNull();
    expect(checkPhotoFile(file("b.png", "image/png"))).toBeNull();
    expect(checkPhotoFile(file("c.webp", "image/webp"))).toBeNull();
    expect(checkPhotoFile(file("d.gif", "image/gif"))).toBe(WRONG_TYPE);
    expect(checkPhotoFile(file("e.heic", "image/heic"))).toBe(WRONG_TYPE);
    expect(checkPhotoFile(file("f.jpg", "", 1 * MB))).toBeNull();           // no type from the OS: go by the name
    expect(checkPhotoFile(file("g.svg", "", 1 * MB))).toBe(WRONG_TYPE);
  });

  it("refuses a file over 10 MB with the same words as the server, and allows exactly 10 MB", () => {
    expect(checkPhotoFile(file("big.jpg", "image/jpeg", 10 * MB + 1))).toBe(TOO_LARGE);
    expect(checkPhotoFile(file("ok.jpg", "image/jpeg", 10 * MB))).toBeNull();
  });

  it("keeps the order picked; a bad file is failed (no Retry) and does not stop or use a place", () => {
    const picked = [file("1.jpg"), file("2.gif", "image/gif"), file("3.png", "image/png"), file("4.jpg", "image/jpeg", 11 * MB)];
    const { items, skipped } = planUploads(picked, 9);
    expect(items.map((i) => [i.name, i.status, i.retryable])).toEqual([
      ["1.jpg", "waiting", true], ["2.gif", "failed", false], ["3.png", "waiting", true], ["4.jpg", "failed", false],
    ]);
    expect(items[1].reason).toBe(WRONG_TYPE);
    expect(items[3].reason).toBe(TOO_LARGE);
    expect(skipped).toBe(0);
  });
});

describe("limit: 1 main + 8 more photos", () => {
  it("counts the free places", () => {
    expect(MAX_ADDITIONAL).toBe(8);
    expect(freeSlots({ mainUrl: "", additionalCount: 0 })).toBe(9);
    expect(freeSlots({ mainUrl: url(0), additionalCount: 0 })).toBe(8);
    expect(freeSlots({ mainUrl: url(0), additionalCount: 6 })).toBe(2);
    expect(freeSlots({ mainUrl: "   ", additionalCount: 8 })).toBe(1);     // main is still empty
    expect(freeSlots({ mainUrl: url(0), additionalCount: 8 })).toBe(0);
  });

  it("uploads only the first files that fit and counts the rest as skipped", () => {
    const picked = Array.from({ length: 12 }, (_, i) => file(`${i + 1}.jpg`));
    const { items, skipped } = planUploads(picked, 9);
    expect(items.map((i) => i.name)).toEqual(["1.jpg", "2.jpg", "3.jpg", "4.jpg", "5.jpg", "6.jpg", "7.jpg", "8.jpg", "9.jpg"]);
    expect(skipped).toBe(3);
    const two = planUploads(picked.slice(0, 5), 2);
    expect(two.items.map((i) => i.name)).toEqual(["1.jpg", "2.jpg"]);
    expect(two.skipped).toBe(3);
  });

  it("never places more than 8 additional photos", () => {
    const images = Array.from({ length: 7 }, (_, i) => ({ image_url: url(i + 1), sort_order: i + 1 }));
    const placed = placeUploaded({ mainUrl: url(0), images }, [url(20), url(21)]);
    expect(placed.images).toHaveLength(8);
    expect(placed.images.at(-1).image_url).toBe(url(20));
  });

  it("says how many were skipped and why", () => {
    const msg = summaryMessage({ added: 9, failed: 0, skipped: 3 });
    expect(msg.tone).toBe("warning");
    expect(msg.text).toContain("9 photos uploaded.");
    expect(msg.text).toContain("3 photos skipped: a listing holds 9 photos (1 main and 8 more)");
  });
});

describe("upload queue", () => {
  it(`sends at most ${UPLOAD_CONCURRENCY} at a time and finishes every file`, async () => {
    const items = planUploads(Array.from({ length: 5 }, (_, i) => file(`${i}.jpg`)), 9).items;
    let running = 0;
    let peak = 0;
    const statuses = {};
    await runUploads(items, async (item) => {
      running += 1; peak = Math.max(peak, running);
      await tick(); await tick();
      running -= 1;
      return { url: url(item.id), warning: null };
    }, (id, patch) => { (statuses[id] ||= []).push(patch.status); });
    expect(UPLOAD_CONCURRENCY).toBeGreaterThanOrEqual(2);
    expect(UPLOAD_CONCURRENCY).toBeLessThanOrEqual(3);
    expect(peak).toBe(UPLOAD_CONCURRENCY);
    expect(Object.values(statuses)).toEqual(Array(5).fill(["uploading", "done"]));
  });

  it("one file fails while the others succeed, with the server's reason on that file", async () => {
    const items = planUploads([file("a.jpg"), file("b.jpg"), file("c.jpg")], 9).items;
    const last = {};
    await runUploads(items, async (item) => {
      if (item.name === "b.jpg") {
        throw { response: { status: 422, data: { detail: "This photo is 1024 pixels wide. Listing photos must be at least 1280 pixels wide." } } };
      }
      return { url: url(item.name), warning: null };
    }, (id, patch) => { last[id] = { ...last[id], ...patch }; });
    expect(last[0].status).toBe("done");
    expect(last[1]).toMatchObject({ status: "failed", reason: expect.stringContaining("at least 1280 pixels wide") });
    expect(last[2].status).toBe("done");
  });

  it("turns errors into plain reasons", () => {
    expect(uploadErrorText({ response: { status: 503, data: { detail: "x" } } })).toBe(NOT_CONFIGURED);
    expect(uploadErrorText({ response: { status: 429, data: { detail: "Too many photos uploaded in a short time." } } }))
      .toBe("Too many photos uploaded in a short time.");
    expect(uploadErrorText(new Error("Network Error"))).toBe("The photo could not be uploaded. Please try again.");
  });

  it("retry: a failed file can be sent again on its own and then succeeds", async () => {
    const items = planUploads([file("a.jpg"), file("b.jpg")], 9).items;
    let attempts = 0;
    const worker = async (item) => {
      if (item.name === "b.jpg" && attempts++ === 0) throw { response: { status: 502, data: { detail: "The image service did not accept the photo. Please try again." } } };
      return { url: url(item.name), warning: null };
    };
    const state = {};
    const onChange = (id, patch) => { state[id] = { ...state[id], ...patch }; };
    await runUploads(items, worker, onChange);
    expect(state[1].status).toBe("failed");
    await runUploads([items[1]], worker, onChange);
    expect(state[1]).toMatchObject({ status: "done", url: url("b.jpg"), reason: null });
  });

  it("reports progress for the live region", () => {
    expect(progressText([{ status: "done" }, { status: "uploading" }, { status: "failed" }, { status: "waiting" }]))
      .toBe("Uploading photos: 1 of 4 done, 1 failed.");
    expect(progressText([{ status: "uploading" }])).toBe("Uploading photos: 0 of 1 done.");
  });
});

describe("order and main photo", () => {
  it("with no main photo, the first one picked becomes main and the rest follow in the order picked", () => {
    const placed = placeUploaded({ mainUrl: "", images: [] }, [url(1), url(2), url(3)]);
    expect(placed.mainUrl).toBe(url(1));
    expect(placed.images.map((i) => i.image_url)).toEqual([url(2), url(3)]);
    expect(placed.images.map((i) => i.sort_order)).toEqual([1, 2]);
  });

  it("with a main photo, new photos go after the existing ones and main stays", () => {
    const placed = placeUploaded({ mainUrl: url(0), images: [{ image_url: url(9), sort_order: 1 }] }, [url(1), url(2)]);
    expect(placed.mainUrl).toBe(url(0));
    expect(placed.images.map((i) => i.image_url)).toEqual([url(9), url(1), url(2)]);
  });

  it("No place left has its own message", () => {
    expect(NO_PLACE).toMatch(/No free photo place/);
  });
});

describe("count-aware messages", () => {
  it("keeps the single-photo wording and counts several", () => {
    expect(summaryMessage({ added: 1, failed: 0, skipped: 0 })).toEqual({
      tone: "success", text: "Photo uploaded. Check the preview, then save the vehicle to publish it.",
    });
    expect(summaryMessage({ added: 4, failed: 0, skipped: 0 })).toEqual({
      tone: "success", text: "4 photos uploaded. Check the preview, then save the vehicle to publish them.",
    });
  });

  it("mixes success and failure as a warning; only failures is an error", () => {
    const mixed = summaryMessage({ added: 2, failed: 1, skipped: 0 });
    expect(mixed.tone).toBe("warning");
    expect(mixed.text).toContain("1 photo could not be uploaded");
    expect(summaryMessage({ added: 0, failed: 2, skipped: 0 }).tone).toBe("error");
    expect(summaryMessage({ added: 0, failed: 0, skipped: 0 })).toBeNull();
  });

  it("passes on the server's sharpness warning once", () => {
    const w = "This photo is 1400 pixels wide. 1600 or more looks sharper on large screens.";
    const msg = summaryMessage({ added: 2, failed: 0, skipped: 0, warnings: [w, w] });
    expect(msg.tone).toBe("warning");
    expect(msg.text.split(w)).toHaveLength(2);
  });
});
