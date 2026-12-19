import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface BoundaryState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  public state: BoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, message: error?.message || 'Lỗi không xác định' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('TerraBlock runtime error:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex items-center justify-center p-6 bg-[#1b2e3d] text-[#faf5e6]">
          <div className="mc-panel rounded-lg max-w-md p-6 text-center flex flex-col items-center gap-3">
            <h1 className="font-display text-xl font-bold">Đã xảy ra sự cố hiển thị</h1>
            <p className="text-xs text-[#cfc7b4] break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mc-btn-primary h-10 px-5 rounded-md text-sm font-bold mt-1"
            >
              Tải lại trò chơi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

declare global {
  interface Window {
    __TERRABLOCK_READY__?: boolean;
    __TERRABLOCK_FALLBACK_SHOWN__?: boolean;
  }
}

if (!window.__TERRABLOCK_FALLBACK_SHOWN__) {
  window.__TERRABLOCK_READY__ = true;
  createRoot(document.getElementById('root')!).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>,
  );
}
