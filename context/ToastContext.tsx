import React, { createContext, useState, useCallback, ReactNode } from 'react';
import Toast, { ToastProps } from '../components/common/Toast';
import { createPortal } from 'react-dom';

type ToastData = Omit<ToastProps, 'onDismiss'>;

interface ToastContextType {
  addToast: (toast: ToastData) => void;
}

export const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Omit<ToastProps, 'onDismiss'>[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts(prevToasts => prevToasts.filter(toast => toast.id !== id));
  }, []);

  const addToast = useCallback((toast: ToastData) => {
    const id = toast.id || Date.now().toString();
    setToasts(prevToasts => [
      ...prevToasts,
      { ...toast, id },
    ]);
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      {createPortal(
        <div className="fixed top-5 right-5 z-50 space-y-2">
          {toasts.map(toast => (
            <Toast key={toast.id} {...toast} onDismiss={removeToast} />
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
};
