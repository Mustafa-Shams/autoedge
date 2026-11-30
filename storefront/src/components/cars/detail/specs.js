/** Car detail data helpers (Phase 5): stock status chip and spec lists. Values only, no JSX. */
import { formatDisplayPrice, formatNumber } from '../../../utils/formatters';

export function stockStatus(stock) {
  if (stock === 0) return { label: 'Out of stock', tone: 'dark' };
  if (stock <= 3) return { label: `Only ${stock} left`, tone: 'warning' };
  return { label: 'In stock', tone: 'success' };
}

/** Compact key-spec row: only the values that exist. */
export function keySpecs(v) {
  return [
    ['Year', v.year],
    ['Mileage', v.mileage_km != null ? `${formatNumber(v.mileage_km)} km` : null],
    ['Fuel', v.fuel_type],
    ['Transmission', v.transmission],
    ['Body', v.body_type],
    ['Colour', v.color],
  ].filter(([, value]) => value != null && value !== '');
}

/** Full specification list (same rows as the old SpecTable). */
export function fullSpecs(v) {
  return [
    ['Make', v.make], ['Model', v.model], ['Year', v.year], ['Colour', v.color], ['Body Type', v.body_type],
    ['Condition', v.condition_type], ['Fuel Type', v.fuel_type], ['Transmission', v.transmission], ['Engine', v.engine],
    ['Horsepower', v.horsepower ? `${v.horsepower} hp` : null], ['Drivetrain', v.drivetrain], ['Seats', v.seats],
    ['Mileage', v.mileage_km != null ? `${formatNumber(v.mileage_km)} km` : null], ['Price', formatDisplayPrice(v.price)],
  ].filter(([, value]) => value != null && value !== '');
}
