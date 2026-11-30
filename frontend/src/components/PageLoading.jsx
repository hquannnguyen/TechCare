export default function PageLoading({ label = 'Đang tải nội dung…' }) {
  return <div className="page-loading" role="status" aria-live="polite">
    <p className="text-sm text-stone-600">{label}</p>
    <div className="loading-card-grid" aria-hidden="true">{[0, 1, 2].map(index =>
      <div key={index} className="card loading-card">
        <span className="loading-placeholder loading-placeholder-icon" />
        <span className="loading-placeholder w-2/3" />
        <span className="loading-placeholder w-full" />
        <span className="loading-placeholder w-1/2" />
      </div>
    )}</div>
  </div>;
}
