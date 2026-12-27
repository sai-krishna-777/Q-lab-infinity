import { Component, type ReactNode } from 'react';

export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="glass p-6" role="alert">
        <h2 className="text-lg font-semibold">This section hit an error</h2>
        <p className="mt-2 text-sm text-indigo-200">{this.state.error.message}</p>
        <button type="button" className="btn mt-4" onClick={() => window.location.reload()}>Reload</button>
      </div>
    );
  }
}
