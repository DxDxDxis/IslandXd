/**
 * @file ErrorBoundary.tsx
 * @description 面板错误边界：单个面板抛错不应让整块灵动岛变白
 */

import { Component, type ErrorInfo, type ReactNode } from 'react';

export interface ErrorBoundaryProps {
  label: string;
  children: ReactNode;
  onError?(error: Error): void;
}

export interface ErrorBoundaryState {
  message: string | null;
}

export function toErrorState(error: unknown): ErrorBoundaryState {
  if (error instanceof Error) return { message: error.message || '未知错误' };
  if (typeof error === 'string' && error.length > 0) return { message: error };
  return { message: '未知错误' };
}

export function shouldRenderFallback(state: ErrorBoundaryState): boolean {
  return state.message !== null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { message: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return toErrorState(error);
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error);
    if (typeof console !== 'undefined') {
      console.error(`[${this.props.label}] ${error.message}`, info.componentStack);
    }
  }

  private reset = (): void => {
    this.setState({ message: null });
  };

  override render(): ReactNode {
    if (!shouldRenderFallback(this.state)) return this.props.children;
    return (
      <div className="panel panel-error">
        <span className="panel-error-label">{this.props.label} 出错</span>
        <span className="panel-error-detail">{this.state.message}</span>
        <button type="button" className="ghost-button" onClick={this.reset}>
          重试
        </button>
      </div>
    );
  }
}
