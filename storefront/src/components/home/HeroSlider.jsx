import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CarImage, Icons, LogoMark, SlantButton, usePrefersReducedMotion } from '../../ui/kit';

/**
 * Home hero: full-height slider of the newest in-stock cars that have a photo (max 5).
 * Cross-fade (900ms) + slow zoom on the active photo (CSS). Autoplay every 7s, paused while the tab is hidden, while the
 * pointer or keyboard focus is inside, after the user presses Pause, and always with prefers-reduced-motion
 * (static first slide, no zoom/fade). Dots, desktop arrows, swipe and Left/Right keys. Pause is first in tab order and
 * sits in the bottom control row with the dots (never under the sticky header).
 * No usable slides: a night hatch with the shield watermark and a static headline, so the page never looks empty.
 */
const INTERVAL = 7000;

function Ctas({ href }) {
  return (
    <div className="ae-rise ae-rise-3 mt-8 flex flex-wrap items-center gap-4">
      {href && <SlantButton as={Link} to={href}>View car</SlantButton>}
      <SlantButton as={Link} to="/cars" variant="onDark" arrow={!href}>Browse cars</SlantButton>
      <Link to="/emi-calculator" className="ae-label inline-flex min-h-[44px] items-center text-white/90 underline-offset-4 hover:text-white hover:underline">
        EMI calculator
      </Link>
    </div>
  );
}

function Fallback() {
  return (
    <div className="ae-hatch absolute inset-0 flex items-center">
      <div aria-hidden="true" className="pointer-events-none absolute right-[-4rem] top-1/2 -translate-y-1/2 opacity-[0.07] sm:right-[6%]">
        <LogoMark height={520} />
      </div>
      <div className="ae-container relative">
        <p className="ae-label mb-4 text-accent-on-dark">AutoEdge Car Showroom</p>
        <h2 className="ae-display ae-hero-title max-w-3xl text-white">Find your next car</h2>
        <p className="mt-5 max-w-xl text-base text-night-muted sm:text-lg">
          Browse the showroom, compare models, estimate monthly payments and reserve online.
        </p>
        <div className="mt-8 flex flex-wrap gap-4">
          <SlantButton as={Link} to="/cars">Browse cars</SlantButton>
          <SlantButton as={Link} to="/emi-calculator" variant="onDark" arrow={false}>EMI calculator</SlantButton>
        </div>
      </div>
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <section aria-busy="true" aria-label="Loading newest cars" className="ae-hero-h relative overflow-hidden bg-night">
      <div className="ae-container flex h-full flex-col justify-center gap-5">
        <div className="h-3 w-40 animate-pulse rounded-ae-sm bg-white/10" />
        <div className="h-14 w-3/4 max-w-2xl animate-pulse rounded-ae-sm bg-white/10" />
        <div className="h-4 w-1/2 max-w-md animate-pulse rounded-ae-sm bg-white/10" />
        <div className="mt-4 flex gap-4"><div className="h-11 w-36 animate-pulse bg-white/10" /><div className="h-11 w-36 animate-pulse bg-white/10" /></div>
      </div>
    </section>
  );
}

export default function HeroSlider({ slides }) {
  const reduced = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  const [hidden, setHidden] = useState(() => typeof document !== 'undefined' && document.visibilityState === 'hidden');
  const touch = useRef(null);
  const count = slides.length;
  const playing = count > 1 && !reduced && !paused && !interacting && !hidden;

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === 'hidden');
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (!playing) return undefined;
    const timer = setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL);
    return () => clearTimeout(timer);
  }, [playing, index, count]);

  const go = (delta) => setIndex((i) => (i + delta + count) % count);

  if (!count) {
    return (
      <section aria-label="AutoEdge showroom" className="ae-hero-h relative overflow-hidden bg-night">
        <Fallback />
      </section>
    );
  }

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Newest cars"
      className="ae-hero-h relative overflow-hidden bg-night text-white"
      onMouseEnter={() => setInteracting(true)}
      onMouseLeave={() => setInteracting(false)}
      onFocus={() => setInteracting(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setInteracting(false); }}
      onKeyDown={(e) => {
        if (count < 2) return;
        if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
        if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touch.current === null || count < 2) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        touch.current = null;
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
      }}
    >
      {/* Controls (WCAG 2.2.2): one row at the bottom of the hero, so the sticky header can never cover them. The Pause
          button comes first in the page and in tab order. Rendered before the slides for that reason. */}
      {count > 1 && (
        <div className="ae-hero-controls absolute bottom-6 left-0 right-0 z-20">
          <div className="ae-container flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <SlantButton variant="onDark" icon={paused || reduced ? <Icons.Play className="h-4 w-4" /> : <Icons.Pause className="h-4 w-4" />}
                label={paused || reduced ? 'Play slideshow' : 'Pause slideshow'} disabled={reduced}
                onClick={() => setPaused((p) => !p)} />
              <div className="flex items-center gap-1" role="group" aria-label="Choose slide">
                {slides.map((slide, i) => (
                  <button key={slide.id} type="button" onClick={() => setIndex(i)} aria-label={`Slide ${i + 1}: ${slide.make} ${slide.model}`}
                    aria-current={i === index ? 'true' : undefined}
                    className="group inline-flex h-11 w-9 items-center justify-center sm:w-11">
                    <span className={`block h-1 skew-x-[-12deg] transition-all duration-300 ${i === index ? 'w-7 bg-white sm:w-8' : 'w-3.5 bg-white/45 group-hover:bg-white/80 sm:w-4'}`} />
                  </button>
                ))}
              </div>
            </div>
            <div className="hidden gap-3 lg:flex">
              <SlantButton variant="onDark" icon={<Icons.ChevronLeft className="h-5 w-5" />} label="Previous slide" onClick={() => go(-1)} />
              <SlantButton variant="onDark" icon={<Icons.ChevronRight className="h-5 w-5" />} label="Next slide" onClick={() => go(1)} />
            </div>
          </div>
        </div>
      )}

      {slides.map((slide, i) => {
        const active = i === index;
        return (
          <div key={slide.id} className={`ae-hero-slide ${active ? 'is-active' : ''} ${active && playing ? 'is-playing' : ''}`}
            role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${count}`} aria-hidden={!active} inert={!active}>
            <CarImage src={slide.imageUrl} alt={slide.alt} preset="hero" mobilePreset="heroMobile"
              priority={i === 0} markHeight={320} fill />
            <div className="ae-hero-scrim" aria-hidden="true" />
            <div className="absolute inset-0 flex items-end pb-28 sm:items-center sm:pb-0">
              <div className="ae-container">
                <p className="ae-rise ae-label mb-4 text-accent-on-dark">Newest arrival</p>
                <h2 className="ae-rise ae-rise-2 ae-display ae-hero-title max-w-4xl text-white">
                  {slide.make} <span className="block">{slide.model}</span>
                </h2>
                <p className="ae-rise ae-rise-2 ae-tabular mt-5 text-base text-white/90 sm:text-lg">{slide.strap}</p>
                <Ctas href={slide.href} />
              </div>
            </div>
          </div>
        );
      })}

    </section>
  );
}
