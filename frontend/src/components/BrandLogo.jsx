import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

// Shared across mounted logos: switching forms or opening the drawer must not replay the intro.
let introStartedAt = null;
const INTRO_MS = 1400;

export default function BrandLogo({ className = '', to = '/' }) {
  const ref = useRef(null);
  const [loaded, setLoaded] = useState({ compact: false, full: false });
  const [phase, setPhase] = useState('loading');
  const [delay, setDelay] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!loaded.compact || !loaded.full || failed) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reduced.matches || !ref.current?.getClientRects().length) {
      if (reduced.matches && introStartedAt === null) introStartedAt = performance.now() - INTRO_MS;
      setPhase('complete');
      return;
    }
    if (introStartedAt === null) introStartedAt = performance.now();
    const elapsed = performance.now() - introStartedAt;
    if (elapsed >= INTRO_MS) { setPhase('complete'); return; }
    setDelay(-elapsed);
    setPhase('playing');
    const timer = setTimeout(() => setPhase('complete'), INTRO_MS - elapsed);
    const stop = () => { if (reduced.matches) setPhase('complete'); };
    reduced.addEventListener('change', stop);
    return () => { clearTimeout(timer); reduced.removeEventListener('change', stop); };
  }, [loaded.compact, loaded.full, failed]);

  const ready = key => setLoaded(previous => ({ ...previous, [key]: true }));
  const onError = () => { setFailed(true); setPhase('complete'); };
  return <Link to={to} className={`brand-logo ${className}`} aria-label="TechCare — Trang chủ">
    <span ref={ref} className="brand-logo-frame" data-phase={phase} style={{ '--brand-duration': `${INTRO_MS}ms`, '--brand-delay': `${delay}ms` }} aria-hidden="true">
      {failed ? <span className="brand-logo-fallback">TechCare</span> : <>
        <img className="brand-compact" src="/brand/logo-compact.png" alt="" width="395" height="395" decoding="async" onLoad={() => ready('compact')} onError={onError} />
        <img className="brand-full-mark" src="/brand/logo-full.png" alt="" width="1138" height="317" decoding="async" onLoad={() => ready('full')} onError={onError} />
        <img className="brand-wordmark" src="/brand/logo-full.png" alt="" width="1138" height="317" decoding="async" />
      </>}
    </span>
  </Link>;
}
