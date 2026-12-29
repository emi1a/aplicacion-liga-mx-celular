import { Component, type ReactNode } from 'react';

/** Si algo falla, un botón claro para volver a empezar en lugar de una pantalla en blanco. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold">Algo salió mal</h1>
        <p className="mt-2">Toca el botón para volver a abrir la app.</p>
        <button
          type="button"
          onClick={() => window.location.replace('/')}
          className="mt-6 min-h-14 w-full rounded-xl bg-action text-lg font-bold text-on-action"
        >
          Volver a empezar
        </button>
      </main>
    );
  }
}
