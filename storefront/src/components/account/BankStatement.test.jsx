import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import BankStatement from './BankStatement';

const html = (props) => renderToStaticMarkup(
  <MemoryRouter>
    <BankStatement transactions={[]} loading={false} error={false} onRetry={() => {}} filter="" onFilter={() => {}}
      page={1} pages={1} total={0} onPage={() => {}} {...props} />
  </MemoryRouter>,
);
const TXNS = [
  { txn_id: 2, direction: 'Debit', amount: '1450.00', balance_after: '48240.00', reference_code: 'TXN-2', txn_type: 'Reservation Deposit',
    description: 'Reservation deposit for 2022 Suzuki Swift (7-day hold)', reservation_id: 9, deal_id: 4, created_at: '2026-12-02T10:00:00Z' },
  { txn_id: 1, direction: 'Credit', amount: '50000.00', balance_after: '50000.00', reference_code: 'TXN-1', txn_type: 'Opening Balance',
    description: 'Welcome to AutoEdge!', created_at: '2026-11-20T10:00:00Z' },
];

describe('BankStatement', () => {
  it('shows a table (1280px and wider) and cards (below) with signed, labelled amounts and links', () => {
    const markup = html({ transactions: TXNS, total: 2 });
    expect(markup).toMatch(/<div class="hidden xl:block"><table/);
    expect(markup).toMatch(/<ul class="divide-y divide-line xl:hidden"/);
    for (const head of ['Date · Reference', 'Description', 'Money out', 'Money in', 'Balance']) expect(markup).toContain(head);
    expect(markup).toContain('Money out </span><span aria-hidden="true">-</span>$1,450.00');   // never colour alone
    expect(markup).toContain('Money in </span><span aria-hidden="true">+</span>$50,000.00');
    expect(markup).toContain('href="/account/receipts/reservation/9"');
    expect(markup).toContain('href="/account/deals/4"');
    expect(markup).toContain('Balance $48,240.00');
    expect(markup).toContain('2 transactions');
    expect(markup).not.toContain('aria-label="Pagination"');                                     // one page only
  });

  it('pages with the kit Pagination when there is more than one page', () => {
    const markup = html({ transactions: TXNS, total: 40, page: 2, pages: 3 });
    expect(markup).toContain('aria-label="Pagination"');
    expect(markup).toContain('Page 2 of 3 · 40 transactions');
    expect(markup).toMatch(/aria-current="page"[^>]*aria-label="Page 2"/);
  });

  it('has loading, error (Retry), empty and filtered-empty states', () => {
    expect(html({ loading: true })).toContain('aria-label="Loading transactions"');
    const failed = html({ error: true });
    expect(failed).toContain('We could not load your statement.');
    expect(failed).toContain('>Retry</button>');
    expect(html()).toContain('No transactions yet');
    expect(html({ filter: 'Debit' })).toContain('Nothing matches this filter');
  });

  it('filters with the kit Select (all, debits, credits)', () => {
    const markup = html({ filter: 'Credit' });
    expect(markup).toContain('for="statement-filter"');
    expect(markup).toContain('Money out (debits)');
    expect(markup).toMatch(/<option value="Credit" selected="">Money in \(credits\)<\/option>/);
  });

  it('uses the new UI tokens only (no old class names) in the statement and the Bank page', () => {
    const OLD = /\b(?:bg-bg-\w+|text-text-\w+|border-bg-\w+|divide-bg-\w+|text-status-\w+|accent-blue|ae-select)\b/;
    for (const file of ['./BankStatement.jsx', '../../pages/account/BankPage.jsx']) {
      expect(readFileSync(new URL(file, import.meta.url), 'utf-8')).not.toMatch(OLD);
    }
    expect(html({ transactions: TXNS, total: 2 })).not.toMatch(OLD);
  });
});
