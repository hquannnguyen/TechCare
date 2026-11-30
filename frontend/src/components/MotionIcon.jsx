/** Keep both glyphs mounted so rapid toggles reverse smoothly without layout shifts. */
export default function MotionIcon({ active, first, second }) {
  return <span className="t-icon-swap" data-state={active ? 'b' : 'a'} aria-hidden="true">
    <span className="t-icon" data-icon="a">{first}</span>
    <span className="t-icon" data-icon="b">{second}</span>
  </span>;
}
