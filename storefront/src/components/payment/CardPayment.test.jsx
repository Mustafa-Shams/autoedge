// @vitest-environment jsdom
/* Payment form states with the demo card: loading, could not load, ready (CVV field), declined, locked, frozen,
 * and the full purchase checkout (CVV required, declined, locked, success). The API is mocked (no network). */
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as storeApi from '../../api/storeApi';
import CardPayment from './CardPayment';
import PurchaseCheckout from '../../pages/account/PurchaseCheckout';
import { cardBlockedReason, cardPaymentError, isCvv } from '../../utils/cardPayment';

vi.mock('../../api/storeApi', () => ({
  getCard: vi.fn(), buyVehicle: vi.fn(), getBankSummary: vi.fn(), getPurchaseQuote: vi.fn(),
}));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const CARD = {
  card_id: 1, number: '9900011234567891', number_grouped: '9900 0112 3456 7891', last4: '7891', holder: 'ALI RAZA',
  expiry: '12/31', status: 'Active', expired: false, cvv: '407', cvv_available: true, locked_minutes_left: 0,
};
const refused = (status, detail) => Object.assign(new Error('refused'), { response: { status, data: { detail } } });

let container;
let root;

/** React Query hands results over on a timer: let a few ticks pass inside act. */
async function settle() {
  for (let i = 0; i < 4; i += 1) {
    await act(async () => { await new Promise((r) => setTimeout(r, 0)); });
  }
}

async function render(node, url = '/') {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await act(async () => {
    root.render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path="/account/purchases" element={<p>My purchases page</p>} />
            <Route path="*" element={node} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );
  });
  await settle();
}

const text = () => container.textContent.replace(/\s+/g, ' ');
const cvvInput = () => container.querySelector('input[inputmode="numeric"]');

function type(input, value) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

beforeEach(() => vi.clearAllMocks());
afterEach(() => {
  if (root) act(() => root.unmount());
  container?.remove();
  root = null;
  container = null;
});

describe('card payment helpers', () => {
  it('maps card refusals and leaves other errors to the form', () => {
    expect(cardPaymentError(refused(402, { code: 'declined', message: 'Card payment declined. Check your card details and try again.' })))
      .toEqual({ code: 'declined', field: true, message: 'Card payment declined. Check your card details and try again.' });
    expect(cardPaymentError(refused(423, { code: 'locked', minutes_left: 1, message: 'x' })))
      .toMatchObject({ code: 'locked', field: false, minutesLeft: 1, message: 'Too many attempts. Card payments are paused for 1 minute.' });
    expect(cardPaymentError(refused(409, { code: 'frozen', message: 'This card is frozen. Unfreeze it on your Bank page to pay.' })).field).toBe(false);
    expect(cardPaymentError(refused(402, 'Payment declined: insufficient funds'))).toBeNull();
    expect(cardPaymentError(refused(422, [{ msg: 'x' }]))).toBeNull();
    expect(cardBlockedReason({ ...CARD, locked_minutes_left: 12 })).toBe('Too many attempts. Card payments are paused for 12 minutes.');
    expect(cardBlockedReason({ ...CARD, cvv_available: false })).toMatch(/unavailable/);
    expect(cardBlockedReason(CARD)).toBe('');
    expect([isCvv('123'), isCvv('12'), isCvv('12a'), isCvv('1234')]).toEqual([true, false, false, false]);
  });
});

describe('CardPayment', () => {
  it('shows a loading state, then the card and a hidden, numeric, never-autofilled CVV field with a Show toggle', async () => {
    let resolve;
    storeApi.getCard.mockReturnValue(new Promise((r) => { resolve = r; }));
    await render(<CardPayment cvv="" onCvvChange={() => {}} />);
    expect(container.querySelector('[role="status"][aria-label="Loading your card"]')).toBeTruthy();
    await act(async () => resolve({ data: CARD }));
    await settle();
    expect(text()).toContain('9900 0112 3456 7891');
    const input = cvvInput();
    expect(input.type).toBe('password');
    expect(input.getAttribute('autocomplete')).toBe('off');
    expect(input.getAttribute('maxlength')).toBe('3');
    expect(input.getAttribute('pattern')).toBe('[0-9]{3}');
    const toggle = container.querySelector('button[aria-label="Show CVV"]');
    act(() => toggle.click());
    expect(cvvInput().type).toBe('text');
    expect(text()).toContain('Tap the card to see the CVV on its back.');
  });

  it('keeps only digits as the customer types', async () => {
    storeApi.getCard.mockResolvedValue({ data: CARD });
    const onCvvChange = vi.fn();
    await render(<CardPayment cvv="" onCvvChange={onCvvChange} />);
    type(cvvInput(), '4a07x9');
    expect(onCvvChange).toHaveBeenLastCalledWith('407');
  });

  it('offers Retry when the card cannot load', async () => {
    storeApi.getCard.mockRejectedValueOnce(new Error('offline'));
    await render(<CardPayment cvv="" onCvvChange={() => {}} />);
    expect(text()).toContain('We could not load your card.');
    storeApi.getCard.mockResolvedValue({ data: CARD });
    await act(async () => [...container.querySelectorAll('button')].find((b) => b.textContent === 'Retry').click());
    await settle();
    expect(text()).toContain('9900 0112 3456 7891');
  });

  it('shows a declined CVV on the field, and a locked or frozen card above it (CVV disabled)', async () => {
    storeApi.getCard.mockResolvedValue({ data: CARD });
    await render(<CardPayment cvv="" onCvvChange={() => {}}
      error={{ code: 'declined', field: true, message: 'Card payment declined. Check your card details and try again.' }} />);
    expect(cvvInput().getAttribute('aria-invalid')).toBe('true');
    expect(text()).toContain('Card payment declined. Check your card details and try again.');
    act(() => root.unmount());
    container.remove();

    storeApi.getCard.mockResolvedValue({ data: { ...CARD, locked_minutes_left: 9 } });
    await render(<CardPayment cvv="" onCvvChange={() => {}} />);
    expect(text()).toContain('Too many attempts. Card payments are paused for 9 minutes.');
    expect(cvvInput().disabled).toBe(true);
    act(() => root.unmount());
    container.remove();

    storeApi.getCard.mockResolvedValue({ data: { ...CARD, status: 'Frozen', cvv: null } });
    await render(<CardPayment cvv="" onCvvChange={() => {}} />);
    expect(text()).toContain('Card frozen');
    expect(text()).toContain('This card is frozen. Unfreeze it on your Bank page to pay.');
    expect([...container.querySelectorAll('a')].some((a) => a.textContent === 'Go to your Bank page')).toBe(true);
    expect(cvvInput().disabled).toBe(true);
  });
});

describe('Purchase checkout with the card', () => {
  const QUOTE = { vehicle: '2023 Toyota Camry', price: '12000.00', deposit: '0.00', trade_in_credit: '0.00', charge: '12000.00',
    reservation_id: null, trade_in_id: null, excess_at_pickup: '0.00', trade_ins: [], pending_trades: [] };

  async function openCheckout() {
    storeApi.getCard.mockResolvedValue({ data: CARD });
    storeApi.getPurchaseQuote.mockResolvedValue({ data: QUOTE });
    storeApi.getBankSummary.mockResolvedValue({ data: { balance: '50000.00' } });
    await render(<PurchaseCheckout />, '/account/purchase/12');
    await settle();
  }
  const submit = async () => {
    await act(async () => container.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
    await settle();
  };

  it('asks for the CVV before paying and never sends a password', async () => {
    await openCheckout();
    await submit();
    expect(text()).toContain('Enter the 3-digit CVV from the back of your card.');
    expect(storeApi.buyVehicle).not.toHaveBeenCalled();
    type(cvvInput(), '407');
    storeApi.buyVehicle.mockResolvedValue({ data: { sale_id: 5 } });
    await submit();
    const body = storeApi.buyVehicle.mock.calls[0][0];
    expect(body.cvv).toBe('407');
    expect(body).not.toHaveProperty('password');
    expect(text()).toContain('My purchases page');                    // success: the receipt page
  });

  it('shows a declined CVV on the field (cleared) and a lock with the minutes left', async () => {
    await openCheckout();
    type(cvvInput(), '111');
    storeApi.buyVehicle.mockRejectedValueOnce(refused(402, { code: 'declined', message: 'Card payment declined. Check your card details and try again.' }));
    await submit();
    expect(text()).toContain('Card payment declined. Check your card details and try again.');
    expect(cvvInput().value).toBe('');
    type(cvvInput(), '222');
    storeApi.buyVehicle.mockRejectedValueOnce(refused(423, { code: 'locked', minutes_left: 15, message: 'x' }));
    storeApi.getCard.mockResolvedValue({ data: { ...CARD, locked_minutes_left: 15 } });
    await submit();
    expect(text()).toContain('Too many attempts. Card payments are paused for 15 minutes.');
  });
});
