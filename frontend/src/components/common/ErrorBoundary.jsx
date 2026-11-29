import { Component } from "react";
import BackButton from "./BackButton";
import { AlertTriangle, RotateCcw } from "lucide-react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center p-6">
          <div className="w-full max-w-md space-y-5 rounded-ae border border-line bg-surface p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-danger/10">
              <AlertTriangle className="w-7 h-7 text-status-cancelled" />
            </div>
            <div>
              <h2 className="ae-display mb-2 text-2xl uppercase text-ink">
                Something went wrong
              </h2>
              <p className="text-sm text-text-muted">
                An unexpected error occurred. Try going back or refreshing the
                page.
              </p>
            </div>
            <div className="flex gap-3 justify-center">
              <BackButton fallback="/dashboard" />
              <button
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-ae-sm bg-accent px-4 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                <RotateCcw className="w-4 h-4" />
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
