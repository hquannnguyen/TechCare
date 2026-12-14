/** Shape-matched placeholders: the layout stays still while data arrives. */
export function Bone({ className = '', style }) {
  return <span className={`skeleton-bone ${className}`} style={style} aria-hidden="true" />;
}

function Status({ label, children, className = '' }) {
  return <div className={`skeleton-scene ${className}`} role="status" aria-live="polite" aria-busy="true">
    <span className="sr-only">{label}</span>{children}
  </div>;
}

export function TableSkeleton({ rows = 4, columns = 5, label = 'Đang tải danh sách…' }) {
  return <Status label={label} className="skeleton-table">
    {Array.from({ length: rows }, (_, row) => <div key={row} className="skeleton-row" style={{ '--i': row, '--cols': columns - 1 }}>
      <div className="skeleton-cell-lead"><Bone className="w-24" /><Bone className="w-16 h-2.5" /></div>
      {Array.from({ length: columns - 1 }, (_, col) => <div key={col} className="skeleton-cell">
        <Bone style={{ width: `${55 + ((row + col) % 3) * 15}%` }} />
        {col === 0 && <Bone className="w-1/3 h-2.5" />}
      </div>)}
    </div>)}
  </Status>;
}

export function ListSkeleton({ rows = 3, label = 'Đang tải danh mục…' }) {
  return <Status label={label} className="card skeleton-list">
    {Array.from({ length: rows }, (_, row) => <div key={row} className="skeleton-list-row" style={{ '--i': row }}>
      <Bone className="skeleton-square" />
      <div className="flex-1 space-y-3"><Bone className="w-48 max-w-full" /><Bone className="w-full max-w-md h-2.5" /><Bone className="w-1/3 h-2.5" /></div>
      <Bone className="w-20 h-6 hidden sm:block" />
    </div>)}
  </Status>;
}

export function MetricSkeleton() {
  return <Status label="Đang tải chỉ số…" className="metric-strip">
    {[0, 1, 2, 3].map(i => <div key={i} className="metric-item" style={{ '--i': i }}>
      <Bone className="w-24 h-2.5" /><Bone className="skeleton-metric" /><Bone className="w-32 max-w-full h-2.5" />
    </div>)}
  </Status>;
}

export function DetailSkeleton({ label = 'Đang tải chi tiết phiếu sửa chữa…' }) {
  return <Status label={label}>
    <div className="detail-heading"><div className="space-y-3"><Bone className="w-28 h-2.5" /><Bone className="w-56 h-6" /></div><Bone className="w-32 h-9" /></div>
    <div className="detail-grid">
      <div className="space-y-6">
        <div className="card p-7 space-y-5"><Bone className="w-40" /><div className="grid gap-6 sm:grid-cols-2">{[0, 1].map(i => <div key={i} className="space-y-3"><Bone className="w-2/3" /><Bone className="w-1/2 h-2.5" /><Bone className="w-3/4 h-2.5" /></div>)}</div><Bone className="w-full h-16" /></div>
        <div className="card p-7 space-y-4"><Bone className="w-48" /><Bone className="w-full h-24" /><Bone className="w-36 h-10" /></div>
      </div>
      <div className="card p-7 space-y-6">{[0, 1, 2].map(i => <div key={i} className="flex gap-4" style={{ '--i': i }}><Bone className="skeleton-dot" /><div className="flex-1 space-y-2.5"><Bone className="w-1/2" /><Bone className="w-1/3 h-2.5" /></div></div>)}</div>
    </div>
  </Status>;
}
