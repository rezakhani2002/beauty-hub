'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).slice(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const dismiss = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const iconMap: Record<ToastType, string> = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ',
  };

  const colorMap: Record<ToastType, { bg: string; border: string; icon: string; text: string }> = {
    success: {
      bg: 'linear-gradient(135deg, #f0fdf4, #dcfce7)',
      border: '#16a34a',
      icon: '#16a34a',
      text: '#14532d',
    },
    error: {
      bg: 'linear-gradient(135deg, #fff1f2, #ffe4e6)',
      border: '#dc2626',
      icon: '#dc2626',
      text: '#7f1d1d',
    },
    warning: {
      bg: 'linear-gradient(135deg, #fffbeb, #fef3c7)',
      border: '#d97706',
      icon: '#d97706',
      text: '#78350f',
    },
    info: {
      bg: 'linear-gradient(135deg, #eff6ff, #dbeafe)',
      border: '#2563eb',
      icon: '#2563eb',
      text: '#1e3a8a',
    },
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Container */}
      <div
        style={{
          position: 'fixed',
          bottom: '1.5rem',
          left: '1.5rem',
          zIndex: 99999,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.75rem',
          pointerEvents: 'none',
        }}
      >
        {toasts.map(toast => {
          const colors = colorMap[toast.type];
          return (
            <div
              key={toast.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.875rem 1.25rem',
                background: colors.bg,
                border: `1.5px solid ${colors.border}`,
                borderRadius: '12px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.08)',
                minWidth: '280px',
                maxWidth: '400px',
                pointerEvents: 'all',
                cursor: 'pointer',
                animation: 'toastSlideIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1) forwards',
                backdropFilter: 'blur(8px)',
                direction: 'rtl',
              }}
              onClick={() => dismiss(toast.id)}
            >
              {/* Icon circle */}
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: colors.border,
                  color: '#fff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '1rem',
                  fontWeight: 'bold',
                  flexShrink: 0,
                }}
              >
                {iconMap[toast.type]}
              </div>
              {/* Message */}
              <p
                style={{
                  margin: 0,
                  fontSize: '0.9rem',
                  color: colors.text,
                  fontWeight: '500',
                  lineHeight: 1.5,
                  flex: 1,
                }}
              >
                {toast.message}
              </p>
              {/* Close X */}
              <button
                onClick={(e) => { e.stopPropagation(); dismiss(toast.id); }}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: colors.text,
                  opacity: 0.5,
                  fontSize: '1rem',
                  padding: '2px 4px',
                  lineHeight: 1,
                  flexShrink: 0,
                }}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>
      <style>{`
        @keyframes toastSlideIn {
          from {
            opacity: 0;
            transform: translateX(-30px) scale(0.95);
          }
          to {
            opacity: 1;
            transform: translateX(0) scale(1);
          }
        }
      `}</style>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextType {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
