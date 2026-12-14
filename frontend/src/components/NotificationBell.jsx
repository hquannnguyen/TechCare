import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, RefreshCw, ClipboardList, FileCheck2, CheckCircle2, XCircle, PackageCheck, Wrench } from 'lucide-react';
import { notificationApi } from '../api/endpoints';
import { extractErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDateTime } from '../utils/format';

const POLL_INTERVAL_MS = 30000;

function typeIcon(type) {
  switch (type) {
    case 'NEW_REQUEST': return ClipboardList;
    case 'QUOTE_SENT': return FileCheck2;
    case 'QUOTE_ACCEPTED': return CheckCircle2;
    case 'QUOTE_REJECTED': return XCircle;
    case 'REPAIR_COMPLETED': return Wrench;
    case 'DEVICE_DELIVERED': return PackageCheck;
    default: return Bell;
  }
}

export default function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [open, setOpen] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [markingAll, setMarkingAll] = useState(false);

  const wrapRef = useRef(null);
  const triggerRef = useRef(null);
  const fetchTicket = useRef(0);

  const refreshCount = useCallback(async () => {
    if (!user) return;
    try {
      const { data } = await notificationApi.getUnreadCount();
      setUnreadCount(Number(data?.unreadCount || 0));
    } catch {
      // Silent background poll; explicit feed open surfaces errors cleanly.
    }
  }, [user]);

  const loadFeed = useCallback(async (onlyUnread = unreadOnly) => {
    if (!user) return;
    const ticket = ++fetchTicket.current;
    setLoading(true);
    setError('');
    try {
      const { data } = await notificationApi.getFeed({ limit: 20, unreadOnly: onlyUnread });
      if (ticket !== fetchTicket.current) return;
      setItems(data?.items || []);
      setUnreadCount(Number(data?.unreadCount || 0));
    } catch (err) {
      if (ticket === fetchTicket.current) setError(extractErrorMessage(err));
    } finally {
      if (ticket === fetchTicket.current) setLoading(false);
    }
  }, [user, unreadOnly]);

  // Initial fetch, route change refresh, focus refresh, and 30s polling
  useEffect(() => {
    if (!user) return undefined;
    refreshCount();
    const id = setInterval(refreshCount, POLL_INTERVAL_MS);
    const onFocus = () => refreshCount();
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onFocus);
    };
  }, [user, location.pathname, refreshCount]);

  // Load feed whenever opened or filter switched
  useEffect(() => {
    if (open) loadFeed(unreadOnly);
  }, [open, unreadOnly, loadFeed]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleOpenItem = async (item) => {
    if (!item.read) {
      setItems(prev => unreadOnly ? prev.filter(n => n.id !== item.id) : prev.map(n => n.id === item.id ? { ...n, read: true } : n));
      setUnreadCount(c => Math.max(0, c - 1));
      try {
        await notificationApi.markAsRead(item.id);
      } catch {
        refreshCount();
      }
    }
    setOpen(false);
    if (item.requestId) {
      const prefix = user?.role === 'TECHNICIAN' ? '/tech/requests/' : '/customer/requests/';
      navigate(`${prefix}${item.requestId}`);
    }
  };

  const handleMarkAll = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await notificationApi.markAllAsRead();
      setUnreadCount(0);
      setItems(prev => unreadOnly ? [] : prev.map(n => ({ ...n, read: true })));
      toast.info('Đã đánh dấu tất cả thông báo là đã đọc.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setMarkingAll(false);
    }
  };

  const badgeText = unreadCount > 99 ? '99+' : String(unreadCount);

  return (
    <div ref={wrapRef} className="notif-wrap">
      <button
        ref={triggerRef}
        type="button"
        className="icon-button notif-trigger"
        aria-label={unreadCount > 0 ? `Thông báo (${unreadCount} chưa đọc)` : 'Thông báo'}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen(v => !v)}
      >
        <Bell size={19} strokeWidth={1.8} aria-hidden="true" />
        {unreadCount > 0 && <span className="notif-badge" aria-hidden="true">{badgeText}</span>}
      </button>

      {open && (
        <section className="card notif-panel" role="dialog" aria-label="Danh sách thông báo">
          <header className="notif-header">
            <div className="notif-title-row">
              <h2>Thông báo</h2>
              {unreadCount > 0 && <span className="count-label">{unreadCount} mới</span>}
            </div>
            <button
              type="button"
              className="notif-mark-all"
              disabled={markingAll || unreadCount === 0}
              onClick={handleMarkAll}
            >
              <CheckCheck size={14} aria-hidden="true" />
              Đọc tất cả
            </button>
          </header>

          <div className="notif-tabs" role="tablist" aria-label="Lọc thông báo">
            <button
              type="button"
              role="tab"
              aria-selected={!unreadOnly}
              className={`notif-tab ${!unreadOnly ? 'is-selected' : ''}`}
              onClick={() => setUnreadOnly(false)}
            >
              Tất cả
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={unreadOnly}
              className={`notif-tab ${unreadOnly ? 'is-selected' : ''}`}
              onClick={() => setUnreadOnly(true)}
            >
              Chưa đọc
            </button>
          </div>

          <div className="notif-body">
            {error ? (
              <div className="notif-empty" role="alert">
                <p>{error}</p>
                <button type="button" className="btn-secondary mt-3" onClick={() => loadFeed(unreadOnly)}>
                  <RefreshCw size={14} aria-hidden="true" />Thử lại
                </button>
              </div>
            ) : loading ? (
              <div className="notif-loading" role="status">
                <span className="sr-only">Đang tải thông báo…</span>
                {[0, 1, 2].map(i => (
                  <div key={i} className="notif-skeleton">
                    <div className="bone h-8 w-8 rounded-full shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="bone h-3 w-3/4" />
                      <div className="bone h-2.5 w-full" />
                    </div>
                  </div>
                ))}
              </div>
            ) : items.length === 0 ? (
              <div className="notif-empty">
                <Bell size={24} strokeWidth={1.4} className="mx-auto text-stone-400" aria-hidden="true" />
                <p className="mt-2">{unreadOnly ? 'Không có thông báo chưa đọc.' : 'Chưa có thông báo nào.'}</p>
              </div>
            ) : (
              <ul className="notif-list">
                {items.map((item) => {
                  const Icon = typeIcon(item.type);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        className={`notif-item ${!item.read ? 'is-unread' : ''}`}
                        onClick={() => handleOpenItem(item)}
                      >
                        <span className="notif-icon" aria-hidden="true">
                          <Icon size={16} strokeWidth={1.8} />
                        </span>
                        <span className="notif-copy">
                          <span className="notif-item-title">{item.title}</span>
                          <span className="notif-item-msg">{item.message}</span>
                          <span className="notif-item-time">{formatDateTime(item.createdAt)}</span>
                        </span>
                        {!item.read && <span className="notif-dot" aria-label="Chưa đọc" />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
