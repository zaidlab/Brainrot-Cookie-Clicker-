import {Component, type ErrorInfo, type ReactNode} from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {hasError: false};

  static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled bakery UI error:', error, info);
  }

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#EAD5B8] p-6">
          <div className="toy-card w-full max-w-sm space-y-3 rounded-3xl bg-[#FFF8EB] p-5 text-center">
            <h1 className="font-display text-lg font-bold text-[#3B2114]">
              Oven Hiccup
            </h1>
            <p className="text-xs font-semibold leading-relaxed text-[#6E4731]">
              Something unexpected happened in the bakery. Your local cookie
              save is safe — tap below to reload.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="toy-btn min-h-12 w-full rounded-2xl bg-[#FFC83D] px-4 py-2 font-display text-sm font-bold text-[#3B2114]"
            >
              Reload Bakery
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
