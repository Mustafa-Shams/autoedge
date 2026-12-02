import { Logo } from "../../ui/kit";
import { BLANK_PIXEL, PANEL_ART, PANEL_ART_MEDIA } from "../../config/panelArt";

const ART = PANEL_ART.portrait;

/*
 * AuthLayout (staff) — the storefront's split sign-in layout (sign in, change password). Form column on paper; from
 * 1024px a night panel on the right with the shield lockup, the tricolour edge and the brand portrait behind it
 * (staff-panel-art). Phones and tablets show the lockup above the form and never fetch the artwork.
 *
 * The artwork is decorative (alt="" and aria-hidden), absolutely positioned with its width and height set (no layout
 * shift), lazy, async decode, low fetch priority, and only requested at 1024px and up. Token-colour scrims sit over the
 * text side, the top and the bottom so the text keeps AA contrast while the shield stays visible on the right. If the
 * image fails, the night panel with its hatch texture still shows underneath.
 * The <picture> is absolutely positioned too, so it is not a flex item and the lockup stays at the top.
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
        <aside data-testid="auth-side-panel" aria-label="AutoEdge"
          className="relative hidden overflow-hidden bg-night text-white lg:flex lg:flex-col lg:justify-between lg:p-14">
          <span aria-hidden="true" className="ae-hatch absolute inset-0 opacity-60" />
          <picture aria-hidden="true" data-testid="panel-art" className="absolute inset-0">
            <source media={PANEL_ART_MEDIA} srcSet={ART.src} width={ART.width} height={ART.height} />
            <img src={BLANK_PIXEL} alt="" aria-hidden="true" width={ART.width} height={ART.height}
              loading="lazy" decoding="async" fetchPriority="low" draggable="false"
              style={{ objectPosition: ART.position }} className="absolute inset-0 h-full w-full object-cover" />
          </picture>
          <span aria-hidden="true" data-testid="panel-scrim" className="absolute inset-0">
            <span className="absolute inset-y-0 left-0 w-3/4 bg-gradient-to-r from-night/80 via-night/40 to-transparent" />
            <span className="absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-night/90 via-night/60 to-transparent" />
            <span className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-night via-night/90 to-transparent" />
          </span>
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
