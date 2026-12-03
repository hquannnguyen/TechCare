export function formatVND(amount) {
  if (amount === null || amount === undefined) return '—';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Asia/Ho_Chi_Minh',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const STATUS_META = {
  PENDING: {
    label: 'Chờ tiếp nhận',
    dot: 'bg-stone-500',
    badge: 'bg-parchment text-stone-700',
  },
  QUOTED: {
    label: 'Chờ duyệt báo giá',
    dot: 'bg-stone-500',
    badge: 'bg-parchment text-stone-700',
  },
  IN_PROGRESS: {
    label: 'Đang sửa chữa',
    dot: 'bg-stone-500',
    badge: 'bg-parchment text-stone-700',
  },
  COMPLETED: {
    label: 'Đã sửa xong',
    dot: 'bg-stone-500',
    badge: 'bg-parchment text-stone-700',
  },
  DELIVERED: {
    label: 'Đã bàn giao',
    dot: 'bg-stone-500',
    badge: 'bg-parchment text-stone-700',
  },
  CANCELLED: {
    label: 'Đã từ chối sửa chữa',
    dot: 'bg-stone-500',
    badge: 'bg-parchment text-stone-700',
  },
};

export const SEVERITY_META = {
  LOW: { label: 'Nhẹ', badge: 'bg-parchment text-stone-700' },
  MEDIUM: { label: 'Trung bình', badge: 'bg-parchment text-stone-700' },
  HIGH: { label: 'Nặng', badge: 'bg-parchment text-stone-700' },
  CRITICAL: { label: 'Nghiêm trọng', badge: 'bg-parchment text-stone-700' },
};

export const QUOTE_STATUS_META = {
  NOT_QUOTED: { label: 'Chưa báo giá', color: 'text-stone-600' },
  PENDING_APPROVAL: { label: 'Chờ khách duyệt', color: 'text-stone-600' },
  ACCEPTED: { label: 'Khách đã đồng ý', color: 'text-stone-600' },
  REJECTED: { label: 'Khách đã từ chối', color: 'text-stone-600' },
};

export const WARRANTY_META = {
  IN_WARRANTY: { label: 'Trong bảo hành', badge: 'bg-parchment text-stone-700' },
  OUT_OF_WARRANTY: { label: 'Không thuộc bảo hành', badge: 'bg-parchment text-stone-700' },
};
