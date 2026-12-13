import { Bone } from './Skeleton';

/** Route-level placeholder: heading + card grid, announced only to assistive tech. */
export default function PageLoading({ label = 'Đang tải nội dung…', heading = true }) {
  return <div className="skeleton-scene page-loading" role="status" aria-live="polite" aria-busy="true">
    <span className="sr-only">{label}</span>
    {heading && <div className="page-heading" aria-hidden="true"><div className="space-y-4 min-w-0"><Bone className="skeleton-title" /><Bone className="w-80 max-w-full h-3" /></div></div>}
    <div className="loading-card-grid" aria-hidden="true">{[0, 1, 2].map(index =>
      <div key={index} className="card loading-card" style={{ '--i': index }}>
        <Bone className="skeleton-square" />
        <Bone className="w-2/3" />
        <Bone className="w-full h-2.5" />
        <Bone className="w-1/2 h-2.5" />
      </div>
    )}</div>
  </div>;
}
