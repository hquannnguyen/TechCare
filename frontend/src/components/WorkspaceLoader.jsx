import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { reducedMotion } from '../utils/motion';
import { useAuth } from '../context/AuthContext';

const STEPS = ['Xác thực tài khoản…', 'Tải phiếu sửa chữa…', 'Chuẩn bị không gian làm việc…'];
const MIN_VISIBLE = 1500;   // one full pass of the repair journey
const DONE_HOLD = 520;      // let the final check mark land
const EXIT = 320;

/** Four repair stages on a track; a ticket travels across while the device is diagnosed. */
function RepairScene() {
  return <svg className="wl-scene" viewBox="0 0 240 150" aria-hidden="true">
    <defs>
      <clipPath id="wl-screen"><rect x="72" y="12" width="96" height="62" rx="6" /></clipPath>
      <radialGradient id="wl-glow"><stop offset="0" stopColor="var(--wl-accent)" stopOpacity=".35" /><stop offset="1" stopColor="var(--wl-accent)" stopOpacity="0" /></radialGradient>
    </defs>
    {/* device */}
    <rect className="wl-device" x="68" y="8" width="104" height="70" rx="9" />
    <g clipPath="url(#wl-screen)">
      <rect className="wl-screen-fill" x="72" y="12" width="96" height="62" />
      <rect className="wl-scanline" x="72" y="12" width="96" height="10" />
      <g className="wl-gear"><circle cx="120" cy="43" r="13" className="wl-gear-teeth" /><circle cx="120" cy="43" r="7.5" className="wl-gear-hub" /><circle cx="120" cy="43" r="2.6" className="wl-gear-core" /></g>
    </g>
    <path className="wl-base" d="M56 82h128a4 4 0 0 1 -4 5H60a4 4 0 0 1 -4 -5z" />
    {/* track */}
    <line className="wl-track" x1="30" y1="122" x2="210" y2="122" />
    <line className="wl-progress" x1="30" y1="122" x2="210" y2="122" pathLength="1" />
    {[30, 90, 150, 210].map((x, i) => <g key={x} className={`wl-node wl-node-${i}`}>
      <circle cx={x} cy="122" r="9" />
      {i === 3 && <path className="wl-check" d="M205.5 122.3l3.2 3.2 6-6.4" pathLength="1" />}
    </g>)}
    <g className="wl-ticket"><circle cx="30" cy="122" r="16" fill="url(#wl-glow)" /><circle cx="30" cy="122" r="4.5" className="wl-ticket-dot" /></g>
  </svg>;
}

export function WorkspaceLoader({ phase = 'loading', exiting = false, message, deferred = false, boot = false }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (phase !== 'loading' || reducedMotion()) return;
    const id = setInterval(() => setStep(s => Math.min(s + 1, STEPS.length - 1)), 650);
    return () => clearInterval(id);
  }, [phase]);
  const text = message || (phase === 'done' ? 'Sẵn sàng. Đang mở không gian làm việc' : STEPS[step]);
  return <div className="workspace-loader" data-phase={phase} data-exiting={exiting || undefined} data-deferred={deferred || undefined} data-boot={boot || undefined} role="status" aria-live="polite" aria-busy={phase !== 'done'}>
    <span className="wl-blob wl-blob-a" aria-hidden="true" /><span className="wl-blob wl-blob-b" aria-hidden="true" />
    <div className="wl-stage">
      <RepairScene />
      <img className="wl-logo" src="/brand/logo-full.png" alt="TechCare" />
      <p className="wl-tagline">Bảo hành & sửa chữa thiết bị điện tử</p>
      <span className="wl-bar" aria-hidden="true"><span /></span>
      <p className="wl-status" key={text}>{text}</p>
    </div>
  </div>;
}

const Ctx = createContext(null);

/**
 * App-level scene so it can outlive the login page and fade out over the workspace.
 * show() → complete() (waits for one full pass, plays the finish) → hide().
 */
/** A page load (F5) with a saved session opens on the scene too, while /users/me is checked. */
function bootsWithSession() {
  try {
    return !!localStorage.getItem('techcare_token') && !['/login', '/register'].includes(window.location.pathname);
  } catch { return false; }
}

export function WorkspaceLoaderProvider({ children }) {
  const { loading: authLoading } = useAuth();
  const booting = useRef(bootsWithSession());
  const [state, setState] = useState(() => booting.current ? { phase: 'loading', exiting: false, boot: true } : null); // { phase, exiting, boot }
  const shownAt = useRef(Date.now());
  const timers = useRef([]);
  const wait = ms => new Promise(r => { timers.current.push(setTimeout(r, ms)); });
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const show = useCallback(() => { shownAt.current = Date.now(); setState({ phase: 'loading', exiting: false }); }, []);
  const complete = useCallback(async () => {
    if (reducedMotion()) return;
    const remaining = MIN_VISIBLE - (Date.now() - shownAt.current);
    if (remaining > 0) await wait(remaining);
    setState(s => s && { ...s, phase: 'done' });
    await wait(DONE_HOLD);
  }, []);
  const hide = useCallback(async () => {
    if (reducedMotion()) { setState(null); return; }
    setState(s => s && { ...s, exiting: true });
    await wait(EXIT);
    setState(null);
  }, []);
  useEffect(() => {
    if (!booting.current || authLoading) return;
    booting.current = false;
    (async () => { await complete(); await hide(); })();
  }, [authLoading, complete, hide]);
  const value = useMemo(() => ({ show, complete, hide }), [show, complete, hide]);
  return <Ctx.Provider value={value}>{children}
    {state && createPortal(<WorkspaceLoader phase={state.phase} exiting={state.exiting} boot={state.boot} />, document.body)}
  </Ctx.Provider>;
}
export const useWorkspaceLoader = () => useContext(Ctx);
