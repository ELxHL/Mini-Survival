import { Component, type ErrorInfo, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { registerAssetServiceWorker, startProgressiveAssetPreload } from './game/assetPreloader';
import './index.css';

registerAssetServiceWorker();
startProgressiveAssetPreload();

interface BoundaryState {
  hasError: boolean;
  message: string;
}

class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  public state: BoundaryState = { hasError: false, message: '' };

  public static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, message: error?.message || 'Lỗi hiển thị không xác định' };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Studio error:', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f4f5f2] p-6 text-stone-900">
          <div className="max-w-md rounded-xl border border-stone-200 bg-white p-6 text-center shadow-sm">
            <h1 className="text-lg font-bold">Không thể hiển thị trò chơi</h1>
            <p className="mt-2 text-xs text-stone-600">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 min-h-[40px] rounded-md bg-stone-900 px-5 text-sm font-semibold text-white"
            >
              Tải lại trang
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <App />
  </ErrorBoundary>,
);
