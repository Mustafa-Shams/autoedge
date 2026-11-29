import { Star } from "lucide-react";
import { starRatingText } from "../../utils/listText";

/* StarRating (staff) — Phase 9c: five stars drawn for sighted users plus the words "4 out of 5 stars" for
 * everyone (screen readers read the text; `showText` also shows "4/5" next to the stars). */
export default function StarRating({ rating, size = "h-4 w-4", showText = false }) {
  const n = Number(rating) || 0;
  return (
    <span className="inline-flex items-center gap-1.5" title={starRatingText(rating)}>
      <span className="inline-flex items-center gap-0.5" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((s) => (
          <Star key={s} className={`${size} ${s <= n ? "fill-[#8A5A00] text-[#8A5A00]" : "text-ink/25"}`} />
        ))}
      </span>
      <span className="sr-only">{starRatingText(rating)}</span>
      {showText && <span aria-hidden="true" className="ae-tabular text-sm font-semibold text-ink">{n}/5</span>}
    </span>
  );
}
