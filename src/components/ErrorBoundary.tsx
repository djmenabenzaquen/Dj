import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  detail: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '', detail: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error.message || 'Error inesperado en la cabina.';
    let detail = '';
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && parsed.error) {
        message = `Operación en nube bloqueada (${parsed.operationType || 'sync'})`;
        detail = `${parsed.error}${parsed.path ? ` · Ruta: ${parsed.path}` : ''}`;
      }
    } catch {
      // Plain error message
    }
    return { hasError: true, message, detail };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--cabin-bg)] text-[var(--cabin-text)]">
          <div className="max-w-lg w-full rounded-xl border border-red-500/40 bg-[var(--cabin-surface)] p-6 shadow-xl">
            <h2 className="font-display text-lg font-bold text-red-500">
              Protección de Cabina · Recuperación Segura
            </h2>
            <p className="mt-2 text-sm font-medium">{this.state.message}</p>
            {this.state.detail && (
              <p className="mt-2 text-xs text-[var(--cabin-muted)] font-mono-tech break-all">
                {this.state.detail}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-500 transition-colors cursor-pointer"
            >
              Recargar Cabina Menahem
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
