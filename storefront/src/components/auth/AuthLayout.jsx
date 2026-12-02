import { useNavigate } from 'react-router-dom';
import { Icons } from '../../ui/kit';
import { PANEL_ART } from '../../config/panelArt';
import AuthSidePanel from './AuthSidePanel';

/**
 * AuthLayout — split layout for sign in, sign up, forgot and reset password. Desktop (lg+): the form on the left and
 * the shared AuthSidePanel on the right (`aside` = its page line, `image` = background art, the brand portrait by default). Phones and
 * tablets: a single full-width form column (the header already shows the logo). The Back control works like the old BackButton (history, else the fallback).
 */
export default function AuthLayout({ eyebrow, title, intro, children, aside, image = PANEL_ART.portrait }) {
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
        <AuthSidePanel line={aside} image={image} />
      </div>
    </div>
  );
}
