export function Spinner({ className = "" }) {
  return (
    <span
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
      role="status"
      aria-label="Loading"
    />
  );
}

export function SkeletonCards({ count = 6 }) {
  return (
    <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card animate-pulse p-6">
          <div className="h-5 w-24 rounded-full bg-paper-2" />
          <div className="mt-5 h-6 w-3/4 rounded bg-paper-2" />
          <div className="mt-3 h-4 w-full rounded bg-paper-2" />
          <div className="mt-2 h-4 w-5/6 rounded bg-paper-2" />
          <div className="mt-8 h-8 w-full rounded bg-paper-2" />
        </div>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }) {
  return (
    <div className="card mx-auto max-w-lg p-10 text-center">
      {Icon && (
        <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-paper-2 text-xl text-ink">
          <Icon />
        </span>
      )}
      <h3 className="mt-5 text-xl font-semibold">{title}</h3>
      {children && <p className="mt-2 text-sm text-ink-soft">{children}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
