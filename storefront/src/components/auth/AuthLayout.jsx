import { useNavigate } from 'react-router-dom';
import { Icons, Logo } from '../../ui/kit';

/**
 * AuthLayout — Phase 6 split layout for login and sign up. Desktop (lg+): the form on the left, a night panel on the
 * right with the logo lockup, a short line and the tricolour edge. Phones and tablets: a single form column (the
 * header already shows the logo). The Back control works like the old BackButton (history, else the fallback).
 */
export default function AuthLayout({ eyebrow, title, intro, children, aside }) {
  const navigate = useNavigate();
  const back = () => (window.history.length > 2 ? navigate(-1) : navigate('/'));
  return (
    <div className="bg-paper text-ink">
      <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
        <div className="flex items-start justify-center px-4 py-10 sm:px-8 lg:items-center lg:py-16">
          <div className="w-full max-w-md">
            <button type="button" onClick={back}
              className="ae-label -ml-1 inline-flex min-h-[44px] items-center gap-2 px-1 text-ink-muted hover:text-accent">
              <Icons.ChevronLeft className="h-4 w-4" />Back
            </button>
            <p className="ae-label mt-6 text-ink-muted">{eyebrow}</p>
            <h1 className="ae-display ae-page-title mt-2 text-ink">{title}</h1>
            {intro && <p className="mt-3 text-ink-muted">{intro}</p>}
            <div className="mt-8">{children}</div>
          </div>
        </div>
        <aside className="relative hidden overflow-hidden bg-night text-white lg:flex lg:flex-col lg:justify-between lg:p-14" aria-label="AutoEdge">
          <span aria-hidden="true" className="ae-hatch absolute inset-0 opacity-60" />
          <span aria-hidden="true" className="absolute inset-y-0 left-0 flex w-2">
            <span className="w-1 bg-stripe" /><span className="w-0.5 bg-white" /><span className="w-0.5 bg-accent" />
          </span>
          <div className="relative"><Logo variant="lockup" size="lg" tone="dark" decorative /></div>
          <div className="relative max-w-sm">
            <p className="ae-display text-3xl uppercase leading-tight">Your next car is waiting in the showroom.</p>
            {aside && <div className="mt-6 text-sm text-night-muted">{aside}</div>}
          </div>
        </aside>
      </div>
    </div>
  );
}
