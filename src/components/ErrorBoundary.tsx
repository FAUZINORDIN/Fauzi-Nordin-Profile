import { Component, ErrorInfo, ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
  };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught application error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAFAF8] text-[#111827] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5E4DF] rounded-2xl p-6 text-center space-y-4">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-[#0F223A]">
              Maaf, berlaku ralat teknikal
            </h1>
            <p className="text-sm text-[#4B5563] leading-relaxed">
              Sila muat semula halaman ini untuk meneruskan pelayaran.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#0F223A] hover:bg-[#8A2851] rounded-lg transition-colors cursor-pointer"
            >
              Muat Semula Halaman
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
