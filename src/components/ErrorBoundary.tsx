import React, { Component, ErrorInfo, ReactNode } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  private handleReset = () => {
    (this as any).setState({ hasError: false, error: null });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[400px] w-full flex items-center justify-center p-8 bg-white font-sans">
          <div className="max-w-md w-full text-center flex flex-col items-center">
            <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center mb-6">
              <AlertCircle size={32} className="text-red-500" />
            </div>
            <h2 className="text-xl font-serif tracking-[0.2em] text-luxury-black uppercase mb-4">
              Something went wrong
            </h2>
            <p className="text-sm text-gray-500 mb-8 leading-relaxed">
              We encountered an unexpected error while weaving your experience. 
              Our artisans have been notified.
            </p>
            <button
              onClick={this.handleReset}
              className="flex items-center gap-2 px-6 py-3 bg-luxury-black text-white text-[10px] font-bold tracking-widest uppercase hover:bg-luxury-gold hover:text-luxury-black transition-all rounded shadow-lg"
            >
              <RotateCcw size={14} />
              <span>Retry Session</span>
            </button>
            {process.env.NODE_ENV === "development" && (
              <div className="mt-8 p-4 bg-gray-50 rounded border border-gray-100 text-left w-full overflow-auto max-h-40">
                <p className="text-[10px] font-mono text-red-600 uppercase mb-2 font-bold">Debug Info:</p>
                <p className="text-[10px] font-mono text-gray-600 leading-tight">
                  {this.state.error?.toString()}
                </p>
              </div>
            )}
          </div>
        </div>
      );
    }

    return (this as any).props.children;
  }
}
