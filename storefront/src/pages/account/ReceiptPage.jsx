/**
 * ReceiptPage — reads type from URL (/account/receipts/reservation/:id or /account/receipts/service/:id),
 * fetches the receipt data, and shows the full Receipt component with print button.
 * Per spec 8.5-8.6.
 */
import { useState, useEffect } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import * as storeApi from '../../api/storeApi';
import Receipt from '../../components/payment/Receipt';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import BackButton from '../../components/common/BackButton';

export default function ReceiptPage() {
  const { id } = useParams();
  const location = useLocation();

  // Determine type from URL path
  const isService = location.pathname.includes('/receipts/service/');
  const type = isService ? 'service' : 'reservation';

  const [receiptData, setReceiptData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchReceipt = async () => {
      try {
        setLoading(true);
        setError('');

        let res;
        if (isService) {
          res = await storeApi.getServiceBookingReceipt(id);
        } else {
          res = await storeApi.getReservationReceipt(id);
        }
        setReceiptData(res.data);
      } catch (err) {
        if (err.response?.status === 404) {
          setError('Receipt not found.');
        } else {
          setError('Failed to load receipt.');
        }
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchReceipt();
  }, [id, isService]);

  if (loading) return <LoadingSpinner fullPage text="Loading receipt…" />;

  if (error || !receiptData) {
    return (
      <div>
        <h1 className="mb-6">Receipt</h1>
        <EmptyState
          title="Receipt Not Found"
          description={error || 'This receipt could not be found.'}
        />
      </div>
    );
  }

  const listPath = isService ? '/account/service-bookings' : '/account/reservations';
  const listLabel = isService ? 'Service Bookings' : 'Reservations';
  return (
    <div className="max-w-2xl space-y-6">
      <div className="print:hidden">
        <BackButton fallback={listPath} label={`Back to ${listLabel}`} />
        <p className="ae-label mt-2 text-ink-muted">{listLabel}</p>
        <h1 className="mt-2">Receipt</h1>
      </div>

      {/* Print-optimized receipt */}
      <Receipt type={type} receiptData={receiptData} />
    </div>
  );
}
