import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/** Native dialog supplies focus trapping, Escape and an inert background. */
export default function Modal({ children, onClose, label = 'Biểu mẫu', busy = false, className = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    const dialog = ref.current;
    dialog.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog.close(); document.body.style.overflow = overflow; previous?.focus();
    };
  }, []);
  return createPortal(<dialog ref={ref} className={`app-dialog ${className}`} aria-label={label}
    onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}
    onClick={e => { if (e.target === e.currentTarget && !busy) onClose(); }}>
    {children}
  </dialog>, document.body);
}
