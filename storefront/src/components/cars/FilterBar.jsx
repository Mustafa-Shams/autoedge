import { useState } from 'react';
import { Button, Checkbox, Drawer, Icons, Input, Select, SlantButton } from '../../ui/kit';
import { CHIPS, EMPTY_FILTERS, activeFilterKeys } from './filters';

/**
 * FilterBar — catalog filters (Phase 4 restyle; same filters, parameter names and behaviour as before).
 * Spec 10.1: q, make, body_type, fuel_type, condition_type, year_min, year_max, price_min, price_max, in_stock_only, sort.
 *
 * Desktop (lg+): sticky bar under the header with search, make, body type, fuel and sort, plus "More filters"
 * (condition, year and price ranges, in stock only). Changes apply at once, as before.
 * Below lg: a "Filters" button opens a full-height drawer with every control; changes are a draft until "Apply"
 * (Esc or Close discards them). Focus is trapped in the drawer and returns to the button (kit Dialog).
 * Active filters show as removable chips with "Clear filters" on all widths.
 */
const SORTS = [
  ['newest', 'Newest first'],
  ['price_asc', 'Price: low to high'],
  ['price_desc', 'Price: high to low'],
  ['rating', 'Top rated'],
];

const MORE_KEYS = ['condition_type', 'year_min', 'year_max', 'price_min', 'price_max', 'in_stock_only'];

function Options({ all, values }) {
  return (
    <>
      <option value="">{all}</option>
      {values?.map((v) => <option key={v} value={v}>{v}</option>)}
    </>
  );
}

/* Field groups shared by the desktop bar and the drawer. `idp` keeps ids unique between them. */
function MainFields({ value, set, options, idp, withSearch = true, withSort = true }) {
  return (
    <>
      {withSearch && (
        <Input id={`${idp}-q`} type="search" label="Search" placeholder="Make, model or keyword" value={value.q || ''}
          onChange={(e) => set('q', e.target.value)} />
      )}
      <Select id={`${idp}-make`} label="Make" value={value.make || ''} onChange={(e) => set('make', e.target.value)}>
        <Options all="All makes" values={options?.makes} />
      </Select>
      <Select id={`${idp}-body_type`} label="Body type" value={value.body_type || ''} onChange={(e) => set('body_type', e.target.value)}>
        <Options all="All types" values={options?.body_types} />
      </Select>
      <Select id={`${idp}-fuel_type`} label="Fuel" value={value.fuel_type || ''} onChange={(e) => set('fuel_type', e.target.value)}>
        <Options all="All fuels" values={options?.fuel_types} />
      </Select>
      {withSort && (
        <Select id={`${idp}-sort`} label="Sort by" value={value.sort || 'newest'} onChange={(e) => set('sort', e.target.value)}>
          {SORTS.map(([v, label]) => <option key={v} value={v}>{label}</option>)}
        </Select>
      )}
    </>
  );
}

function MoreFields({ value, set, options, idp }) {
  return (
    <>
      <Select id={`${idp}-condition_type`} label="Condition" value={value.condition_type || ''} onChange={(e) => set('condition_type', e.target.value)}>
        <Options all="All conditions" values={options?.condition_types} />
      </Select>
      <Input id={`${idp}-year_min`} type="number" inputMode="numeric" label="Year from" placeholder={String(options?.year_min || 'Any')}
        value={value.year_min || ''} onChange={(e) => set('year_min', e.target.value)} />
      <Input id={`${idp}-year_max`} type="number" inputMode="numeric" label="Year to" placeholder={String(options?.year_max || 'Any')}
        value={value.year_max || ''} onChange={(e) => set('year_max', e.target.value)} />
      <Input id={`${idp}-price_min`} type="number" inputMode="numeric" label="Price from ($)" placeholder="0"
        value={value.price_min || ''} onChange={(e) => set('price_min', e.target.value)} />
      <Input id={`${idp}-price_max`} type="number" inputMode="numeric" label="Price to ($)" placeholder="No max"
        value={value.price_max || ''} onChange={(e) => set('price_max', e.target.value)} />
      <Checkbox id={`${idp}-in_stock_only`} label="In stock only" checked={value.in_stock_only || false}
        onChange={(e) => set('in_stock_only', e.target.checked)} className="self-end" />
    </>
  );
}

function Chips({ filters, onRemove, onClear }) {
  const keys = activeFilterKeys(filters);
  if (!keys.length) return null;
  return (
    <div className="ae-container flex flex-wrap items-center gap-x-2 py-3" aria-label="Active filters" role="group">
      {keys.map((key) => {
        const label = CHIPS.find(([k]) => k === key)[1](filters[key]);
        return (
          <button key={key} type="button" onClick={() => onRemove(key)} aria-label={`Remove filter ${label}`}
            className="group inline-flex min-h-[44px] items-center">
            <span className="inline-flex items-center gap-1.5 rounded-ae-sm border border-line bg-surface py-1 pl-3 pr-2 text-sm text-ink transition-colors group-hover:border-ink">
              {label}<Icons.Close className="h-4 w-4 text-ink-muted group-hover:text-accent" />
            </span>
          </button>
        );
      })}
      <button type="button" onClick={onClear} className="ae-link ml-2 inline-flex min-h-[44px] items-center text-sm font-semibold">
        Clear filters
      </button>
    </div>
  );
}

export default function FilterBar({ filters, filterOptions, onFiltersChange }) {
  const [moreOpen, setMoreOpen] = useState(() => MORE_KEYS.some((k) => filters[k]));
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draft, setDraft] = useState(filters);

  const set = (key, value) => onFiltersChange({ ...filters, [key]: value, page: 1 });
  const setDraftKey = (key, value) => setDraft((d) => ({ ...d, [key]: value }));
  const clear = () => onFiltersChange({ ...EMPTY_FILTERS });
  const remove = (key) => set(key, EMPTY_FILTERS[key]);
  const activeCount = activeFilterKeys(filters).length;
  const moreCount = MORE_KEYS.filter((k) => filters[k]).length;

  const openDrawer = () => { setDraft(filters); setDrawerOpen(true); };
  const apply = () => { onFiltersChange({ ...draft, page: 1 }); setDrawerOpen(false); };

  return (
    <>
      <div id="catalog-filters" className="z-30 border-b border-line bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/85 lg:sticky lg:top-16">
        {/* Desktop */}
        <div className="ae-container hidden py-4 lg:block">
          <div className="grid grid-cols-[minmax(0,1.5fr)_repeat(4,minmax(0,1fr))_auto] items-end gap-6">
            <MainFields value={filters} set={set} options={filterOptions} idp="catalog" />
            <button type="button" aria-expanded={moreOpen} aria-controls="catalog-more" onClick={() => setMoreOpen((o) => !o)}
              className="ae-label inline-flex min-h-[44px] items-center gap-2 text-ink hover:text-accent">
              <Icons.Sliders className="h-5 w-5" />More filters
              {moreCount > 0 && <span className="ae-tabular rounded-ae-sm bg-accent px-1.5 text-[11px] text-white">{moreCount}</span>}
              <Icons.ChevronDown className={`h-4 w-4 transition-transform ${moreOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
          {moreOpen && (
            <div id="catalog-more" className="mt-4 grid grid-cols-6 items-end gap-6 border-t border-line pt-4">
              <MoreFields value={filters} set={set} options={filterOptions} idp="catalog" />
            </div>
          )}
        </div>

        {/* Mobile and tablet */}
        <div className="ae-container flex items-center justify-between gap-4 py-2 lg:hidden">
          <Button variant="outline" onClick={openDrawer} aria-haspopup="dialog" icon={<Icons.Sliders className="h-5 w-5" />}
            iconRight={activeCount > 0 ? <span className="ae-tabular rounded-ae-sm bg-accent px-1.5 text-[11px] text-white">{activeCount}</span> : null}>
            Filters
          </Button>
          <p className="text-sm text-ink-muted">Sort: {SORTS.find(([v]) => v === (filters.sort || 'newest'))?.[1]}</p>
        </div>
      </div>

      <Chips filters={filters} onRemove={remove} onClear={clear} />

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title="Filters" side="right"
        footer={(
          <div className="flex w-full items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => setDraft({ ...EMPTY_FILTERS })}>Clear all</Button>
            <SlantButton onClick={apply} style={{ marginBottom: 0 }}>Apply</SlantButton>
          </div>
        )}>
        <div className="grid gap-5 pb-2">
          <MainFields value={draft} set={setDraftKey} options={filterOptions} idp="drawer" />
          <MoreFields value={draft} set={setDraftKey} options={filterOptions} idp="drawer" />
        </div>
      </Drawer>
    </>
  );
}
