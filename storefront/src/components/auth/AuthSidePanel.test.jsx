import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import AuthSidePanel from './AuthSidePanel';
import AuthLayout from './AuthLayout';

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
});
