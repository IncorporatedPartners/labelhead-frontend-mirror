import React, { createContext, useContext, useState, useCallback } from 'react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).slice(2);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const colors = {
    success: '#00E5FF',
    error: '#ef4444',
    info: '#888'
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {/* Toast container — bottom 80px on mobile (above tab bar), bottom 24px on desktop */}
      <div style={{
        position: 'fixed',
        bottom: 80,
        right: 24,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        pointerEvents: 'none'
      }}
        className="md:!bottom-6"
      >
        {toasts.map(t => (
          <div
            key={t.id}
            style={{
              background: '#1a1a1a',
              border: `1px solid ${colors[t.type]}40`,
              borderLeft: `3px solid ${colors[t.type]}`,
              borderRadius: 6,
              padding: '10px 16px',
              fontFamily: "'Cabinet Grotesk', sans-serif",
              fontSize: 13,
              color: '#F2F0EB',
              maxWidth: 320,
              boxShadow: '0 4px 12px rgba(0,0,0,0.4)',
              animation: 'toastSlideIn 0.2s ease',
              pointerEvents: 'all' as const
            }}
          >
            {t.message}
          </div>
        ))}
      </div>

      <style>{`
        @keyframes toastSlideIn {
          from { transform: translateX(20px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
