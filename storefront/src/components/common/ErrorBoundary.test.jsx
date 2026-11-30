import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ErrorBoundary, { ERROR_TEXT, ERROR_TITLE, ErrorFallback } from './ErrorBoundary';

const html = (node) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

function crashedBoundary(props = {}) {
  const boundary = new ErrorBoundary({ children: <p>page</p>, ...props });
  const error = new Error('SECRET_DETAIL from the server: relation "customers" does not exist');
  error.stack = 'Error: SECRET_DETAIL\n    at CarDetailPage (CarDetailPage.jsx:42:7)';
  boundary.state = { ...boundary.state, ...ErrorBoundary.getDerivedStateFromError(error) };
  return boundary;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('storefront error boundary', () => {
  it('shows the kit error state with a heading, a message and two actions', () => {
    const markup = html(<ErrorFallback onRetry={() => {}} />);
    expect(markup).toContain('role="alert"');
    expect(markup).toMatch(new RegExp(`<h1[^>]*>${ERROR_TITLE}</h1>`));
    expect(markup).toContain(ERROR_TEXT);
    expect(markup).toMatch(/<button[^>]*type="button"[^>]*>[\s\S]*Try again/);
    expect(markup).toMatch(/<a[^>]*href="\/"[^>]*>[\s\S]*Back to home/);
  });

  it('uses sentence case and no technical words', () => {
    const sentences = [ERROR_TITLE, 'Try again', 'Back to home', ...ERROR_TEXT.split(/(?<=\.)\s+/)];
    for (const sentence of sentences) {
      const rest = sentence.slice(1);
      expect(rest).toBe(rest.replace(/\b[A-Z]/g, (c) => c.toLowerCase()));
    }
    expect(`${ERROR_TITLE} ${ERROR_TEXT}`).not.toMatch(/error|exception|stack|500/i);
  });

  it('renders the page normally when nothing failed', () => {
    const boundary = new ErrorBoundary({ children: <p>page</p> });
    expect(html(boundary.render())).toBe('<p>page</p>');
  });

  it('never shows the error message or stack trace', () => {
    const markup = html(crashedBoundary().render());
    expect(markup).toContain(ERROR_TITLE);
    expect(markup).not.toMatch(/SECRET_DETAIL|CarDetailPage|relation|\bat\s/);
  });

  it('"Try again" reloads the page', () => {
    const reload = vi.fn();
    vi.stubGlobal('window', { location: { reload } });
    crashedBoundary().retry();
    expect(reload).toHaveBeenCalledOnce();
  });

  it('clears itself when the visitor goes to another address', () => {
    const boundary = crashedBoundary({ resetKey: '/cars/9' });
    boundary.setState = vi.fn();
    boundary.componentDidUpdate({ resetKey: '/cars/9' });
    expect(boundary.setState).not.toHaveBeenCalled();
    boundary.componentDidUpdate({ resetKey: '/cars/8' });
    expect(boundary.setState).toHaveBeenCalledWith({ hasError: false });
  });
});
