import { Component } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState, SlantButton } from '../../ui/kit';

/*
 * Storefront error boundary (UI_GAP_AUDIT Q7). When a page or the site shell throws while rendering, the visitor sees
 * a kit error state with "Try again" (reloads the page, which also recovers from a failed page download after a
 * deploy) and "Back to home". Fixed copy only: no error message, stack or component names ever reach the screen.
 * The inner boundary (around the routes) clears itself when the address changes, so the header and menu keep working.
 */
export const ERROR_TITLE = 'Something went wrong';
export const ERROR_TEXT = 'This page could not be shown. Please try again, or go back to the home page.';

export function ErrorFallback({ onRetry }) {
  return (
    <div role="alert" className="ae-container py-12 sm:py-16">
      <EmptyState headingLevel={1} title={ERROR_TITLE} description={ERROR_TEXT} action={
        <div className="flex flex-col items-center gap-4 min-[480px]:flex-row">
          <SlantButton type="button" onClick={onRetry}>Try again</SlantButton>
          <SlantButton as={Link} to="/" variant="outline" arrow={false}>Back to home</SlantButton>
        </div>
      } />
    </div>
  );
}

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, resetKey: props.resetKey };
    this.retry = this.retry.bind(this);
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  // A new address (resetKey) clears the error, so the visitor can navigate away from a broken page.
  static getDerivedStateFromProps(props, state) {
    return props.resetKey !== state.resetKey ? { hasError: false, resetKey: props.resetKey } : null;
  }

  componentDidCatch(error, info) {
    // Developers see the details in the console while running locally; visitors never do.
    if (import.meta.env.DEV) console.error('Storefront error boundary caught:', error, info?.componentStack);
  }

  retry() {
    window.location.reload();
  }

  render() {
    return this.state.hasError ? <ErrorFallback onRetry={this.retry} /> : this.props.children;
  }
}
