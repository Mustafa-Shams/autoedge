/**
 * NotificationsPage — full notification list, mark read/all-read.
 * Spec 10.3, 11.4 — clicking navigates to link_path and marks read.
 */
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNotifications, markRead, markAllRead } from '../../api/storeApi';
import { useNotifications } from '../../contexts/NotificationContext';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import EmptyState from '../../components/common/EmptyState';
import BackButton from '../../components/common/BackButton';
import { formatAccountDateTime, formatAccountRelative } from '../../utils/accountDates';
import NotificationIcon from '../../components/account/NotificationIcon';
import { Alert } from '../../ui/kit';


export default function NotificationsPage() {
  const navigate = useNavigate();
  const { refreshUnread } = useNotifications();
  const [notifications, setNotifications] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);

  const pageSize = 20;

  const [loadError, setLoadError] = useState('');
  const fetchNotifications = async (p = 1) => {
    try {
      setLoading(true);
      const res = await getNotifications({ page: p, page_size: pageSize });
      if (p === 1) {
        setNotifications(res.data.items);
      } else {
        setNotifications((prev) => [...prev, ...res.data.items]);
      }
      setTotal(res.data.total);
      setPage(p);
      setLoadError('');
    } catch {
      setLoadError('Your notifications could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchNotifications(1); }, []);

  const handleClick = async (notification) => {
    // Mark as read
    if (!notification.is_read) {
      try {
        await markRead(notification.notification_id);
        setNotifications((prev) =>
          prev.map((n) =>
            n.notification_id === notification.notification_id ? { ...n, is_read: true } : n
          )
        );
        refreshUnread();
      } catch {
        // silently fail
      }
    }
    // Navigate to link_path if present
    if (notification.link_path) {
      navigate(notification.link_path);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setMarkingAll(true);
      await markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      refreshUnread();
    } catch {
      // silently fail
    } finally {
      setMarkingAll(false);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const hasMore = notifications.length < total;

  if (loading && notifications.length === 0) {
    return <LoadingSpinner text="Loading notifications…" />;
  }

  return (
    <div>
      <BackButton fallback="/account" label="Back to Account" className="mb-4" />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="mb-1">Notifications</h1>
          <p className="text-text-secondary text-sm">
            {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up!'}
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            disabled={markingAll}
            className="inline-flex min-h-[44px] items-center text-sm text-accent-blue hover:text-accent-blue-hover transition-colors disabled:opacity-50"
          >
            {markingAll ? 'Marking…' : 'Mark all as read'}
          </button>
        )}
      </div>

      {loadError && notifications.length === 0 ? (
        <Alert tone="error" actions={<button type="button" className="ae-link font-semibold" onClick={() => fetchNotifications(1)}>Retry</button>}>{loadError}</Alert>
      ) : notifications.length === 0 ? (
        <EmptyState
          title="No notifications"
          description="You'll receive notifications about your reservations, test drives, and more."
          icon={
            <svg className="w-16 h-16 text-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
            </svg>
          }
        />
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <button
              key={n.notification_id}
              onClick={() => handleClick(n)}
              className={`w-full text-left rounded-ae border p-4 transition-colors hover:border-ink ${
                n.is_read ? 'border-line bg-paper' : 'border-accent/40 bg-accent/[0.03]'
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Icon */}
                <NotificationIcon type={n.type} />
                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <h3 className={`text-sm font-medium ${n.is_read ? 'text-text-secondary' : 'text-text-primary'}`}>
                      {n.title}
                    </h3>
                    {!n.is_read && (
                      <span className="ae-label inline-flex shrink-0 items-center gap-1 text-accent">
                        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-accent" />Unread
                      </span>
                    )}
                  </div>
                  <p className={`text-xs mt-0.5 line-clamp-2 ${n.is_read ? 'text-text-muted' : 'text-text-secondary'}`}>
                    {n.message}
                  </p>
                  <p className="text-[10px] text-text-muted mt-1">
                    <time dateTime={n.created_at}>{formatAccountDateTime(n.created_at)}</time> · {formatAccountRelative(n.created_at)}
                  </p>
                </div>
                {/* Arrow if has link */}
                {n.link_path && (
                  <svg className="w-4 h-4 text-text-muted flex-shrink-0 mt-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                  </svg>
                )}
              </div>
            </button>
          ))}

          {/* Load more */}
          {hasMore && (
            <button
              onClick={() => fetchNotifications(page + 1)}
              disabled={loading}
              className="w-full py-3 text-sm font-medium text-accent-blue hover:text-accent-blue-hover transition-colors disabled:opacity-50"
            >
              {loading ? 'Loading…' : 'Load more'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
