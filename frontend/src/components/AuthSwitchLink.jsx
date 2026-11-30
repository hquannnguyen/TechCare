import { useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motionDuration, reducedMotion } from '../utils/motion';

/** Animate only the form being replaced; preserve normal link and keyboard behavior. */
export default function AuthSwitchLink({ to, children, disabled = false }) {
  const navigate = useNavigate();
  const transition = useRef(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; transition.current?.cancel(); };
  }, []);

  async function switchForm(event) {
    if (disabled) { event.preventDefault(); return; }
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (transition.current) return;
    const panel = event.currentTarget.closest('.auth-form-content');
    if (!reducedMotion() && panel?.animate) {
      const direction = to === '/register' ? -1 : 1;
      const animation = panel.animate([
        { opacity: 1, transform: 'translateX(0)' },
        { opacity: 0, transform: `translateX(${direction * 18}px)` },
      ], { duration: motionDuration('--auth-exit-duration', 160), easing: getComputedStyle(panel).getPropertyValue('--ease-out').trim(), fill: 'forwards' });
      transition.current = animation;
      try { await animation.finished; } catch { return; }
    }
    if (mounted.current) navigate(to, { state: { authFormTransition: true } });
  }

  return <Link to={to} className="text-link auth-switch-link" aria-disabled={disabled || undefined} onClick={switchForm}>{children}</Link>;
}
