import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import AuthLayout from './AuthLayout';

const html = () => renderToStaticMarkup(
  <AuthLayout eyebrow="Staff portal" title="Sign in" intro="Enter your credentials to continue."><form /></AuthLayout>);

describe('Staff AuthLayout brand panel (staff-panel-art)', () => {
  it('keeps its real content: shield lockup, tricolour edge, "Staff portal" and the system line', () => {
    const markup = html();
    expect(markup).toContain('<svg');
    expect(markup).toContain('Staff portal');
    expect(markup).toContain('Car showroom management system.');
    expect(markup).toMatch(/<span class="w-1 bg-stripe"><\/span><span class="w-0.5 bg-white"><\/span><span class="w-0.5 bg-accent">/);
  });

  it('renders the brand portrait: decorative, sized, lazy, low priority, desktop only, object-fit cover', () => {
    const markup = html();
    expect(markup).toContain('data-testid="panel-art" class="absolute inset-0"'); // not a flex item: the lockup stays at the top
    expect(markup).toContain('srcSet="/brand/auth-panel-portrait.jpg"');
    expect(markup).toContain('media="(min-width: 1024px)"');            // below 1024px nothing is fetched
    expect(markup).toMatch(/<img src="data:image\/gif;base64,/);       // the <img> itself is a blank pixel
    expect(markup).toMatch(/<img[^>]*alt=""[^>]*aria-hidden="true"/);
    expect(markup).toMatch(/<img[^>]*width="1600"[^>]*height="2000"/);
    expect(markup).toMatch(/<img[^>]*loading="lazy"/);
    expect(markup).toMatch(/<img[^>]*decoding="async"/);
    expect(markup).toMatch(/<img[^>]*fetchPriority="low"|<img[^>]*fetchpriority="low"/);
    expect(markup).toMatch(/<img[^>]*class="absolute inset-0 h-full w-full object-cover"/); // no layout shift
    expect(markup).toContain('object-position:62% 45%');                // shield stays in view on the right
  });

  it('is hidden below 1024px and keeps the token night panel under the image', () => {
    const markup = html();
    expect(markup).toMatch(/data-testid="auth-side-panel" aria-label="AutoEdge" class="relative hidden [^"]*bg-night[^"]*lg:flex/);
    expect(markup).toContain('ae-hatch absolute inset-0');               // what shows if the image fails
    expect(markup.indexOf('ae-hatch')).toBeLessThan(markup.indexOf('panel-art'));
  });

  it('puts token scrims over the text side, the top and the bottom', () => {
    const markup = html();
    expect(markup).toContain('data-testid="panel-scrim"');
    expect(markup).toContain('bg-gradient-to-r from-night/80 via-night/40 to-transparent');
    expect(markup).toContain('bg-gradient-to-b from-night/90 via-night/60 to-transparent');
    expect(markup).toContain('bg-gradient-to-t from-night via-night/90 to-transparent');
    // The scrims come after the artwork and before the text, so the text sits on top of them.
    expect(markup.indexOf('panel-art')).toBeLessThan(markup.indexOf('panel-scrim'));
    expect(markup.indexOf('panel-scrim')).toBeLessThan(markup.lastIndexOf('Staff portal</p>'));
    expect(markup).not.toMatch(/rgba?\(|#[0-9a-f]{3,6}\b/i);              // token classes only
  });

  it('serves the same portrait file as the storefront (copied, not regenerated)', () => {
    const staff = readFileSync(resolve(process.cwd(), 'public/brand/auth-panel-portrait.jpg'));
    const store = readFileSync(resolve(process.cwd(), '../storefront/public/brand/auth-panel-portrait.jpg'));
    expect(staff.equals(store)).toBe(true);
  });
});
