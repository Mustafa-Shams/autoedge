import { Logo } from "../../ui/kit";

/*
 * AuthLayout (staff) — Phase 9a: the storefront's split login layout. Form column on paper; from 1024px a night
 * panel on the right with the shield lockup and the tricolour edge. Phones and tablets show the lockup above the form.
 */
export default function AuthLayout({ eyebrow, title, intro, children, footer }) {
  return (
    <div className="min-h-dvh bg-paper text-ink">
      <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <main className="flex items-start justify-center px-4 py-10 sm:px-8 lg:items-center lg:py-16">
          <div className="w-full max-w-md">
            <div className="mb-10 lg:hidden"><Logo variant="lockup" size="md" /></div>
            <p className="ae-label text-ink-muted">{eyebrow}</p>
            <h1 className="ae-display ae-page-title mt-2 text-ink">{title}</h1>
            {intro && <p className="mt-3 text-ink-muted">{intro}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-sm text-ink-muted">{footer}</div>}
          </div>
        </main>
        <aside className="relative hidden overflow-hidden bg-night text-white lg:flex lg:flex-col lg:justify-between lg:p-14" aria-label="AutoEdge">
          <span aria-hidden="true" className="ae-hatch absolute inset-0 opacity-60" />
          <span aria-hidden="true" className="absolute inset-y-0 left-0 flex w-2">
            <span className="w-1 bg-stripe" /><span className="w-0.5 bg-white" /><span className="w-0.5 bg-accent" />
          </span>
          <div className="relative"><Logo variant="lockup" size="lg" tone="dark" decorative /></div>
          <div className="relative max-w-sm">
            <p className="ae-label text-accent-on-dark">Staff portal</p>
            <p className="ae-display mt-3 text-3xl uppercase leading-tight">Car showroom management system.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
