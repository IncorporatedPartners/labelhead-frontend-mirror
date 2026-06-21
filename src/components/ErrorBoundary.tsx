import { Component, type ReactNode, type ErrorInfo } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<Props, State> {
  declare props: Props;
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ErrorBoundary] Caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '60vh',
          background: '#0A0A0A',
          gap: 16,
          padding: 24,
          textAlign: 'center'
        }}>
          <div style={{
            fontSize: 10,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: '#444'
          }}>
            Something went wrong
          </div>
          <div style={{
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 20,
            fontWeight: 700,
            color: '#F2F0EB'
          }}>
            This page failed to load.
          </div>
          <div style={{
            fontFamily: "'Cabinet Grotesk', sans-serif",
            fontSize: 14,
            color: '#555',
            maxWidth: 320
          }}>
            This has been logged. Try refreshing — if the problem persists,
            contact support.
          </div>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: 8,
              background: '#00E5FF',
              color: '#0A0A0A',
              border: 'none',
              padding: '10px 24px',
              borderRadius: 6,
              fontFamily: "'Cabinet Grotesk', sans-serif",
              fontWeight: 700,
              fontSize: 13,
              cursor: 'pointer',
              letterSpacing: '0.05em'
            }}
          >
            Reload Page
          </button>
          <a
            href="/home"
            style={{
              color: '#00E5FF',
              fontSize: 13,
              fontFamily: "'Cabinet Grotesk', sans-serif",
              textDecoration: 'none'
            }}
          >
            &larr; Back to home
          </a>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
