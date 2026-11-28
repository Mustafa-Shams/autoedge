/**
 * Receipt — printable receipt with receipt number, transaction ref, amount, balance, hold-until,
 * print-to-PDF button (window.print, as before). Per spec 8.5-8.6.
 * Phase 8b: light kit card, details table, totals block; prints on white with the site chrome hidden
 * (see `.ae-print-*` rules in index.css). Same fields and conditions as before.
 */
import { formatPrice } from '../../utils/formatters';
import { formatAccountDate, formatAccountDateTime } from '../../utils/accountDates';
import { CarImage, Icons, LogoMark, SlantButton } from '../../ui/kit';

function Row({ label, children, strong = false }) {
  return (
    <tr className="border-b border-line last:border-0">
      <th scope="row" className="py-2.5 pr-4 text-left text-sm font-normal text-ink-muted">{label}</th>
      <td className={`ae-tabular py-2.5 text-right text-sm ${strong ? 'font-semibold' : ''}`}>{children}</td>
    </tr>
  );
}

export default function Receipt({
  type = 'reservation', // 'reservation' | 'service'
  receiptData,
  className = '',
}) {
  if (!receiptData) return null;

  const isReservation = type === 'reservation';

  // Build receipt number prefix
  const receiptNumber = isReservation
    ? `RSV-${String(receiptData.reservation_id || receiptData.id || 0).padStart(6, '0')}`
    : `SVC-${String(receiptData.booking_id || receiptData.id || 0).padStart(6, '0')}`;

  const handlePrint = () => {
    window.print();
  };

  const v = receiptData.vehicle;
  // The reservation receipt API sends vehicle_label / vehicle_price / reserved_at / balance_due_at_showroom;
  // the older names (vehicle object, created_at) are kept as fallbacks.
  const vehicleName = v ? `${v.year} ${v.make} ${v.model}` : receiptData.vehicle_label;
  const vehiclePrice = v?.price ?? receiptData.vehicle_price;
  const createdAt = receiptData.created_at ?? receiptData.reserved_at;
  const balanceDue = vehiclePrice && receiptData.deposit_amount
    ? parseFloat(vehiclePrice) - parseFloat(receiptData.deposit_amount)
    : receiptData.balance_due_at_showroom;
  const paid = receiptData.deposit_amount || receiptData.fee_amount || 0;
  const balanceAfter = receiptData.balance_after ?? receiptData.balance_after_charge;

  return (
    <article className={`ae-print-receipt overflow-hidden rounded-ae border border-line bg-paper text-ink ${className}`}>
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line p-6">
        <div>
          <p className="ae-label text-ink-muted">AutoEdge Demo Bank</p>
          <h2 className="ae-display mt-2 text-2xl uppercase">{isReservation ? 'Reservation Receipt' : 'Service Booking Receipt'}</h2>
          <p className="ae-tabular mt-1 text-sm text-ink-muted">{receiptNumber}</p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="ae-print-only hidden"><LogoMark height={36} /></span>
          <span className="inline-flex items-center gap-1.5 rounded-ae-sm border border-success/30 bg-success/10 px-2 py-1 text-xs font-semibold text-success">
            <Icons.Check className="h-4 w-4" />{receiptData.status}
          </span>
        </div>
      </header>

      <div className="space-y-6 p-6">
        <p className="flex items-center gap-2 text-xs text-ink-muted"><Icons.Info className="h-4 w-4 shrink-0" />Demo project — no real money was charged</p>

        {/* Vehicle / Service info */}
        {isReservation && (v || vehicleName) && (
          <div className="flex items-start gap-4">
            <CarImage src={v?.main_image_url} alt={vehicleName} width={240} sizes="96px" markHeight={28}
              className="aspect-[4/3] w-24 shrink-0 rounded-ae-sm" />
            <div>
              <h3 className="font-semibold">{vehicleName}</h3>
              {v && (
                <p className="mt-0.5 text-sm text-ink-muted">
                  {v.color && `${v.color} · `}{v.fuel_type && `${v.fuel_type} · `}{v.transmission}
                </p>
              )}
            </div>
          </div>
        )}
        {!isReservation && receiptData.service_type_name && (
          <div>
            <h3 className="font-semibold">{receiptData.service_type_name}</h3>
            {receiptData.vehicle_label && <p className="mt-0.5 text-sm text-ink-muted">Vehicle: {receiptData.vehicle_label}</p>}
          </div>
        )}

        {/* Details */}
        <table className="w-full">
          <caption className="ae-label pb-2 text-left text-ink-muted">Details</caption>
          <tbody>
            <Row label="Receipt Number">{receiptNumber}</Row>
            {receiptData.reference_code && <Row label="Transaction Reference">{receiptData.reference_code}</Row>}
            {isReservation && receiptData.hold_days && <Row label="Hold Period">{receiptData.hold_days} days</Row>}
            {isReservation && receiptData.expires_at && <Row label="Hold Until">{formatAccountDateTime(receiptData.expires_at)}</Row>}
            <Row label="Date">{isReservation ? formatAccountDateTime(createdAt) : `${formatAccountDate(receiptData.booking_date)} · ${receiptData.time_slot}`}</Row>
            <Row label="Status">{receiptData.status}</Row>
            {!isReservation && receiptData.technician_name && <Row label="Technician">{receiptData.technician_name}</Row>}
          </tbody>
        </table>

        {/* Service workshop lines */}
        {!isReservation && (receiptData.estimated_cost != null || receiptData.final_cost != null || receiptData.parts?.length > 0 || receiptData.status === 'Cancelled') && (
          <table className="w-full">
            <caption className="ae-label pb-2 text-left text-ink-muted">Workshop</caption>
            <tbody>
              {receiptData.estimated_cost != null && <Row label="Workshop estimate">{formatPrice(receiptData.estimated_cost)}</Row>}
              {receiptData.final_cost != null && <Row label="Final workshop cost">{formatPrice(receiptData.final_cost)}</Row>}
              {receiptData.parts?.map((p) => <Row key={p.part_id} label={`${p.quantity} × ${p.part_name}`}>{formatPrice(p.total_cost)}</Row>)}
              {receiptData.status === 'Cancelled' && <Row label={`Wallet refund ${receiptData.refund_reference || ''}`}>{formatPrice(receiptData.refund_amount || 0)}</Row>}
            </tbody>
          </table>
        )}

        {/* Totals */}
        <table className="w-full border-t-2 border-ink">
          <caption className="sr-only">Totals</caption>
          <tbody>
            {isReservation && vehiclePrice && <Row label="Vehicle Price">{formatPrice(vehiclePrice)}</Row>}
            <Row label="Amount Paid" strong>{formatPrice(paid)}</Row>
            {isReservation && balanceDue != null && <Row label="Balance Due at Showroom" strong>{formatPrice(balanceDue)}</Row>}
            {isReservation && receiptData.refund_amount != null && (
              <Row label={`Refund ${receiptData.refund_reference || ''}`}>{formatPrice(receiptData.refund_amount)}</Row>
            )}
            {balanceAfter != null && <Row label="Balance After">{formatPrice(balanceAfter)}</Row>}
          </tbody>
        </table>

        {/* Cancellation policy */}
        {isReservation && receiptData.status === 'Active' && (
          <p className="rounded-ae border border-line p-4 text-sm text-ink-muted">
            <span className="font-semibold text-ink">Cancellation Policy:</span>{' '}
            A 10% cancellation fee applies. You&apos;ll receive 90% of your deposit back to your
            AutoEdge Demo Bank account instantly.
          </p>
        )}
      </div>

      {/* Footer with print button */}
      <footer className="flex flex-wrap items-center justify-between gap-4 border-t border-line px-6 py-4">
        <p className="text-xs text-ink-muted">AutoEdge Demo Bank • This is a simulated transaction for a demo project</p>
        <div className="ae-print-hide"><SlantButton variant="outline" arrow={false} onClick={handlePrint}>Print Receipt</SlantButton></div>
      </footer>
    </article>
  );
}
