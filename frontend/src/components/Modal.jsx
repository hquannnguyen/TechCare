import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motionDuration } from '../utils/motion';

/** Native dialog supplies focus trapping, Escape and an inert background.
    Escape and backdrop clicks play a short exit before the parent unmounts it. */
export default function Modal({ children, onClose, label = 'Biểu mẫu', busy = false, className = '' }) {
  const ref = useRef(null);
  const [closing, setClosing] = useState(false);
  const timer = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      clearTimeout(timer.current);
      dialog.close(); document.body.style.overflow = overflow; previous?.focus();
    };
  }, []);
  const requestClose = useCallback(() => {
    if (busy || closing) return;
    const duration = motionDuration('--motion-exit', 160);
    if (!duration) { onClose(); return; }
    setClosing(true);
    timer.current = setTimeout(onClose, duration);
  }, [busy, closing, onClose]);
  return createPortal(<dialog ref={ref} className={`app-dialog ${className}`} aria-label={label} data-closing={closing || undefined}
    onCancel={e => { e.preventDefault(); requestClose(); }}
    onClick={e => { if (e.target === e.currentTarget) requestClose(); }}>
    {children}
  </dialog>, document.body);
}
