import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import AuthSidePanel from './AuthSidePanel';
import AuthLayout from './AuthLayout';
import { PANEL_ART } from '../../config/panelArt';

const html = (node) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

describe('AuthSidePanel', () => {
  it('has real content: shield and AUTOEDGE lockup, tricolour rule, tagline and the page line', () => {
    const markup = html(<AuthSidePanel line="Your demo wallet is created with your account." />);
    expect(markup).toContain('<svg');
    expect(markup).toContain('AutoEdge');
    expect(markup).toMatch(/data-testid="tricolour-rule"[^>]*><span class="flex-1 bg-stripe"><\/span><span class="flex-1 bg-white"><\/span><span class="flex-1 bg-accent">/);
    expect(markup).toContain('Drive your legacy');
    expect(markup).toContain('Your demo wallet is created with your account.');
    expect(markup).toContain('Demo showroom · no real money is involved');
  });

  it('is hidden below 1024px and uses token colours, never a plain black block', () => {
    const markup = html(<AuthSidePanel line="x" />);
    expect(markup).toMatch(/class="relative hidden [^"]*lg:flex/);
    expect(markup).toContain('from-night-2 to-night');
    expect(markup).not.toMatch(/bg-black|bg-night[ "]/);
    expect(markup).not.toContain(`${'#'}000`); // spelled so the colour guard does not see a hex value here
  });

  it('shows no photo by default and a photo with a scrim when `image` is given', () => {
    expect(html(<AuthSidePanel line="x" />)).not.toContain('<img');
    const withImage = html(<AuthSidePanel line="x" image="https://res.cloudinary.com/autoedge/image/upload/v1/autoedge/vehicles/a.jpg" />);
    expect(withImage).toContain('<img');
    expect(withImage).toContain('ar_3:4');
    expect(withImage).toContain('from-night via-night/80');
  });

  it('is the side panel of every auth page layout, with the page line', () => {
    const markup = html(<AuthLayout eyebrow="Customer account" title="Create account" aside="Your demo wallet is created with your account.">
      <form />
    </AuthLayout>);
    expect(markup).toContain('Drive your legacy');
    expect(markup).toContain('Your demo wallet is created with your account.');
    expect(markup).not.toContain('Your next car is waiting in the showroom.');
  });

  it('auth pages use the brand portrait by default: decorative, sized, lazy, desktop only, behind a token scrim', () => {
    const markup = html(<AuthLayout eyebrow="Customer account" title="Welcome back" aside="x"><form /></AuthLayout>);
    expect(markup).toContain('data-testid="panel-art"');
    expect(markup).toContain('srcSet="/brand/auth-panel-portrait.jpg"');
    expect(markup).toContain('media="(min-width: 1024px)"');            // phones (panel hidden) fetch nothing
    expect(markup).toMatch(/<img[^>]*alt=""[^>]*aria-hidden="true"/);
    expect(markup).toMatch(/<img[^>]*width="1600"[^>]*height="2000"/);
    expect(markup).toMatch(/<img[^>]*loading="lazy"/);
    expect(markup).toMatch(/<img[^>]*decoding="async"/);
    expect(markup).toMatch(/<img[^>]*fetchPriority="low"|<img[^>]*fetchpriority="low"/);
    expect(markup).toMatch(/<img[^>]*class="absolute inset-0 h-full w-full object-cover"/); // no layout shift
    expect(markup).toContain('object-position:62% 45%');
    // Readability: token scrims over the text at the top and bottom, and the panel is still hidden below 1024px.
    expect(markup).toContain('data-testid="panel-scrim"');
    expect(markup).toContain('from-night/90 via-night/60 to-transparent');
    expect(markup).toContain('from-night via-night/90 to-transparent');
    expect(markup).toContain('bg-gradient-to-r from-night/80 via-night/40 to-transparent'); // text side
    expect(markup).toMatch(/data-testid="auth-side-panel" class="relative hidden [^"]*lg:flex/);
    expect(markup).toContain('Drive your legacy');
    expect(markup).not.toMatch(/rgba?\(|#[0-9a-f]{3,6}\b/i); // token classes only in the scrims and panel
  });

  it('About uses the wide artwork whole, with the page line on a night strip and the brand words for screen readers', () => {
    const markup = html(<AuthSidePanel compact brandInImage image={PANEL_ART.wide} line="A university demo showroom." />);
    expect(markup).toContain('srcSet="/brand/panel-wide.jpg"');
    expect(markup).toMatch(/<img[^>]*width="2400"[^>]*height="1350"/);
    expect(markup).toContain('aspect-video');
    expect(markup).toMatch(/data-testid="auth-side-panel" class="relative hidden [^"]*bg-night[^"]*lg:flex/);
    expect(markup).toContain('data-testid="panel-scrim"');
    expect(markup).toContain('<p class="sr-only">AutoEdge. Drive your legacy.</p>');
    expect(markup).toContain('A university demo showroom.');
    expect(markup).not.toContain('ae-display');                     // no second, visible copy of the image's words
  });
});
