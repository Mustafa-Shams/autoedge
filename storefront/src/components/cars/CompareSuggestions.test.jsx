import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SuggestionList } from './CompareSuggestions';
import CompareBar from './CompareBar';

const html = (node) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const car = (id, reasons = ['Same body type', 'Similar price']) => ({
  vehicle_id: id, make: 'Toyota', model: `Model ${id}`, year: 2022, price: '30000.00', body_type: 'Sedan',
  main_image_url: null, reasons,
});

afterEach(() => vi.unstubAllGlobals());

describe('compare suggestions list', () => {
  it('shows cards with reason chips and a one-tap Add button each (nothing added by itself)', () => {
    const markup = html(<SuggestionList status="ready" items={[car(1), car(2, ['Same brand'])]} selectedIds={[9]} onAdd={() => {}} />);
    expect(markup.match(/>Add to compare</g)).toHaveLength(2);
    expect(markup).toContain('aria-label="Add 2022 Toyota Model 1 to compare"');
    expect(markup).toContain('>Same body type<');
    expect(markup).toContain('>Similar price<');
    expect(markup).toContain('>Same brand<');
    expect(markup).toContain('href="/cars/1"');
  });

  it('says when fewer than four similar cars are in stock', () => {
    expect(html(<SuggestionList status="ready" items={[car(1)]} onAdd={() => {}} />)).toContain('Only 1 similar car is in stock right now.');
    const four = [1, 2, 3, 4].map((id) => car(id));
    expect(html(<SuggestionList status="ready" items={four} onAdd={() => {}} />)).not.toContain('Only ');
  });

  it('disables Add when the comparison is full', () => {
    const markup = html(<SuggestionList status="ready" items={[car(1)]} selectedIds={[7, 8, 9]} onAdd={() => {}} />);
    expect(markup).toContain('Compare is full');
    const button = markup.match(/<button[^>]*aria-label="Compare is full: remove a car to add 2022 Toyota Model 1"[^>]*>/)[0];
    expect(button).toMatch(/\sdisabled=""/);
  });

  it('has loading, error and empty states', () => {
    expect(html(<SuggestionList status="loading" />)).toContain('aria-busy="true"');
    const error = html(<SuggestionList status="error" onRetry={() => {}} />);
    expect(error).toContain('Suggestions could not load. Please try again.');
    expect(error).toContain('>Retry<');
    expect(html(<SuggestionList status="ready" items={[]} />)).toContain('No similar cars to suggest right now.');
  });
});

describe('compare bar suggestions toggle', () => {
  it('offers an expandable, keyboard-reachable "Show similar cars" button', () => {
    vi.stubGlobal('localStorage', { getItem: () => '[4]', setItem: () => {} });
    expect(renderToStaticMarkup(<MemoryRouter initialEntries={['/cars']}><CompareBar /></MemoryRouter>))
      .toMatch(/<button type="button" aria-expanded="false" aria-controls="[^"]+"[^>]*>Show similar cars/);
  });
});
