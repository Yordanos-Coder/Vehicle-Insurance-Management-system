import React from 'react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    this.setState({ error, info });
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div style={{ padding: 24, fontFamily: 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial' }}>
        <h1 style={{ color: '#b91c1c', marginBottom: 8 }}>Something went wrong</h1>
        <p style={{ color: '#374151', marginBottom: 12 }}>The app encountered an error during rendering. The error details are shown below.</p>

        <div style={{ background: '#111827', color: '#f9fafb', padding: 12, borderRadius: 6, overflow: 'auto', maxHeight: '40vh' }}>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 12, margin: 0 }}>
            {String(this.state.error && this.state.error.toString())}
            {this.state.info && this.state.info.componentStack}
          </pre>
        </div>

        <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
          <button onClick={() => window.location.reload()} style={{ padding: '8px 12px', background: '#2563eb', color: 'white', borderRadius: 6, border: 'none' }}>Reload</button>
          <button onClick={() => { localStorage.clear(); window.location.reload(); }} style={{ padding: '8px 12px', background: '#ef4444', color: 'white', borderRadius: 6, border: 'none' }}>Clear storage & Reload</button>
        </div>
      </div>
    );
  }
}

export default ErrorBoundary;
