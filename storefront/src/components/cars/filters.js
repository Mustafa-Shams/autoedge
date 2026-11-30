/** Catalog filter defaults and chip labels (spec 10.1). Shared by FilterBar and InventoryPage. */
import { formatDisplayPrice } from '../../utils/formatters';

export const EMPTY_FILTERS = {
  q: '', make: '', body_type: '', fuel_type: '', condition_type: '', year_min: '', year_max: '',
  price_min: '', price_max: '', in_stock_only: false, sort: 'newest', page: 1,
};

const money = (v) => formatDisplayPrice(Number(v));

/** [key, label(value)] for every filter that shows as a removable chip, in display order. */
export const CHIPS = [
  ['q', (v) => `Search: “${v}”`],
  ['make', (v) => `Make: ${v}`],
  ['body_type', (v) => `Body: ${v}`],
  ['fuel_type', (v) => `Fuel: ${v}`],
  ['condition_type', (v) => `Condition: ${v}`],
  ['year_min', (v) => `Year from ${v}`],
  ['year_max', (v) => `Year to ${v}`],
  ['price_min', (v) => `From ${money(v)}`],
  ['price_max', (v) => `Up to ${money(v)}`],
  ['in_stock_only', () => 'In stock only'],
];

export const activeFilterKeys = (filters) => CHIPS.map(([key]) => key).filter((key) => filters[key]);
