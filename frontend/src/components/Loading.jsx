export default function Loading({ label = 'Loading…' }) {
  return (
    <div className="loading-wrap">
      <div className="spinner" aria-hidden />
      <span>{label}</span>
    </div>
  )
}
