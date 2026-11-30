# How the UI is organised

AutoEdge has two React apps that share one design system:

| Folder | What it is |
|---|---|
| `frontend/` | Staff portal (Vite + React, port 5173) |
| `storefront/` | Customer storefront (Vite + React, port 5174) |
| `packages/ui-tokens/` | Design tokens and base CSS (`base.css`: colours, type, focus ring, buttons, dialogs, the DataTable table/cards rule) |
| `packages/ui-kit/src/` | The UI kit: Button, SlantButton, Field inputs, Modal/Dialog/Drawer, Alert, Toast, Badge, DataTable, Pagination, StatCard, EmptyState, Lightbox, CarCard, Logo… |
| `packages/ui-kit/utils/` | Shared helpers: `apiDate.js` (API times are UTC), `displayDates.js` (one date format), `loginReturn.js` (expired-session return) |
| `packages/ui-kit/dev/UiGallery.jsx` | The `/__ui` component gallery |

## The sync script

Neither app imports from outside its own folder (Vercel builds each app on its own). The shared files are **copied** into each app:

```bash
node packages/sync.mjs          # copy packages/ → frontend/src/{ui/kit,utils,styles,dev} and storefront/src/…
node packages/sync.mjs --check  # fail if any copy differs from packages/ (run before every commit)
```

Always edit the file under `packages/`, never the copy (copies start with a "GENERATED … do not edit" line), then run the sync.

## The `/__ui` gallery is dev-only

`/__ui` is registered only when `import.meta.env.DEV` is true, so production builds contain no gallery code. Check with `grep -l UiGallery frontend/dist/assets/*.js storefront/dist/assets/*.js` after a build (it must print nothing).

## Staff portal building blocks (`frontend/src/components/common/`)

- `PageHeader` (the page's only h1 + section label + description + actions), `FilterBar` / `SearchField` / `FilterSelect`
- kit `DataTable` + `ListFooter` ("Showing 11–20 of 25" + page buttons); 10 rows per page everywhere
- `FormField` (label, required mark, hint, error with icon), `Panel`, `Disclosure`, `DetailList` ("—" for empty), `TotalsList`
- `StatusBadge` (icon + text + colour), `StarRating`, `EmptyState`, `ErrorState`, `LoadingSpinner`, `ConfirmDialog`
- Text helpers in `utils/listText.js` (empty / filter-empty / error wording, bare dates in backend text, money input, star text)

## How to add a staff page

1. Create `frontend/src/pages/<area>/<Name>Page.jsx`. Start with `<PageHeader eyebrow="…" title="…" description="…" actions={…} />`.
2. Load data with React Query (or the page's existing API helper). Show `LoadingSpinner` while loading, `ErrorState message={loadErrorText("things")} onRetry={refetch}` on failure (and nothing else), `EmptyState {...emptyText("things", { search, filter, firstTime })}` when empty.
3. Lists: kit `DataTable` with a `primary` column, `hideNarrow` on secondary columns, `onRowClick` + `rowLabel` when rows open something (adds "View ›"), `footer={<ListFooter … />}`. Use `pageSlice` when the endpoint returns all rows.
4. Forms: `FormField` around each control, "e.g." placeholders, inline errors (no browser bubbles), `.ae-modal-footer` for Cancel + primary.
5. Dates through `utils/formatters` (built on `apiDate.js`), money through `formatCurrency` (two decimals; `formatCurrencyWhole` only on big stat cards).
6. Add the route in `router/AppRouter.jsx` (role list + module) and, if it is a menu item, in `components/layout/navigation.js`.

## How to add a storefront page

Pages live in `storefront/src/pages/`; public pages use the site layout (header, footer) and `PageHeader` from `components/common`; account pages sit under `/account` and use the account layout. Use the kit components and `formatDisplayPrice` / `displayDates` for money and dates.

## Checks

See `docs/HANDOFF.md` → "How to run all checks".
