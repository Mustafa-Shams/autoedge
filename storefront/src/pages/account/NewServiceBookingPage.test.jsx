// @vitest-environment jsdom
/*
 * Full page tests for "Book a Service" opened from a service card (?service=<id>): the page loads the garage and the
 * services, then shows the empty garage, one car or several cars state. The API modules are mocked (no network).
 */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as storeApi from '../../api/storeApi';
import * as publicApi from '../../api/publicApi';
import NewServiceBookingPage from './NewServiceBookingPage';

vi.mock('../../api/storeApi', () => ({ getGarage: vi.fn(), getBankSummary: vi.fn(), createServiceBooking: vi.fn(), getCard: vi.fn() }));
vi.mock('../../api/publicApi', () => ({
  getServiceTypes: vi.fn(), getTechnicians: vi.fn(), getTechnicianAvailability: vi.fn(),
}));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const OIL = { service_type_id: 3, name: 'Oil change', base_price: '50.00', booking_fee: '10.00', duration_minutes: 60, required_specialty: 'General' };
const BRAKES = { service_type_id: 4, name: 'Brake check', base_price: '80.00', booking_fee: '15.00', duration_minutes: 60, required_specialty: 'Brakes' };
const car = (cv_id, model, extra = {}) => ({ cv_id, make: 'Toyota', model, year: 2023, color: 'White', plate_number: `ABC-${cv_id}`, ...extra });

let container;
let root;

async function renderPage(garage, url = '/account/service-bookings/new?service=3') {
  storeApi.getGarage.mockResolvedValue({ data: garage });
  publicApi.getServiceTypes.mockResolvedValue({ data: [OIL, BRAKES] });
  publicApi.getTechnicians.mockResolvedValue({ data: [] });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path="/account/service-bookings/new" element={<NewServiceBookingPage />} />
            <Route path="*" element={<p>Other page</p>} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
  });
  await act(async () => {}); // let the loads settle
  return container;
}

const text = () => container.textContent.replace(/\s+/g, ' ');
const carButtons = () => [...container.querySelectorAll('button[aria-pressed]')];

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('Book a Service page (from "Book this service")', () => {
  it('empty garage: explains it and offers "Add a car" that comes back to this booking', async () => {
    await renderPage([car(1, 'Corolla', { traded_in: true })]); // a traded-in car cannot be serviced
    expect(text()).toContain("You don't have a car in your garage yet that can be serviced for this service.");
    const add = [...container.querySelectorAll('a')].find((a) => a.textContent.includes('Add a car'));
    expect(add).toBeTruthy();
    expect(add.getAttribute('href')).toBe(`/account/garage?add=1&return=${encodeURIComponent('/account/service-bookings/new?service=3')}`);
    expect(container.querySelector('nav[aria-label="Booking steps"]')).toBeNull();
    expect(storeApi.getGarage).toHaveBeenCalledTimes(1);
  });

  it('one car: the service is already chosen and the car is the only choice', async () => {
    await renderPage([car(7, 'Yaris'), car(8, 'Vitz', { traded_in: true })]);
    expect(text()).toContain('Step 1 of 5');
    expect(text()).toContain('1. Choose the car to service');
    expect(text()).toContain('Service: Oil change');
    expect(text()).toContain('Choose another service');
    expect(carButtons().map((b) => b.textContent)).toEqual([expect.stringContaining('2023 Toyota Yaris')]);
    expect(text()).not.toContain('Vitz');
    // Choosing the car skips the service step (the service came from the link) and goes to the technician step.
    await act(async () => carButtons()[0].click());
    expect(text()).toContain('Step 3 of 5');
    expect(publicApi.getTechnicians).toHaveBeenCalledWith('General');
  });

  it('several cars: every serviceable car is listed, none preselected, and the chosen one moves on', async () => {
    await renderPage([car(1, 'Corolla'), car(2, 'Civic', { make: 'Honda' }), car(3, 'Camry')]);
    expect(text()).toContain('Service: Oil change');
    const buttons = carButtons();
    expect(buttons.map((b) => b.querySelector('.font-semibold').textContent)).toEqual(['2023 Toyota Corolla', '2023 Honda Civic', '2023 Toyota Camry']);
    expect(buttons.every((b) => b.getAttribute('aria-pressed') === 'false')).toBe(true);
    expect(text()).toContain('White · ABC-2');
    await act(async () => buttons[1].click());
    expect(text()).toContain('Step 3 of 5');
  });

  it('several cars, service changed: "Choose another service" goes through the service step instead', async () => {
    await renderPage([car(1, 'Corolla'), car(2, 'Camry')]);
    const change = [...container.querySelectorAll('button')].find((b) => b.textContent === 'Choose another service');
    await act(async () => change.click());
    expect(text()).not.toContain('Service: Oil change');
    await act(async () => carButtons()[0].click());
    expect(text()).toContain('Step 2 of 5');
    expect(text()).toContain('2. Select service type');
  });

  it('a car named in the link (back from "Add a car") is selected and the page goes straight on', async () => {
    await renderPage([car(1, 'Corolla'), car(9, 'Fortuner')], '/account/service-bookings/new?service=3&car=9');
    expect(text()).toContain('Step 3 of 5');
    expect(text()).not.toContain('Other page');
  });

  it('shows an error with Retry when the garage cannot load', async () => {
    storeApi.getGarage.mockRejectedValueOnce(new Error('offline'));
    publicApi.getServiceTypes.mockResolvedValue({ data: [OIL] });
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => {
      root.render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={['/account/service-bookings/new?service=3']}><NewServiceBookingPage /></MemoryRouter></QueryClientProvider>);
    });
    await act(async () => {});
    expect(text()).toContain('Failed to load data. Please try again.');
    expect(text()).toContain('Retry');
  });
});
