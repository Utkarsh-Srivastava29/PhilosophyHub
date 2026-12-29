export default function PageHeader({ eyebrow, title, children, actions }) {
  return (
    <header className="border-b border-line bg-gradient-to-b from-paper-2/70 to-paper">
      <div className="container-page flex flex-col gap-6 py-12 sm:py-16 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl animate-rise">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="page-title mt-3">{title}</h1>
          {children && <p className="lead mt-4">{children}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
    </header>
  );
}
