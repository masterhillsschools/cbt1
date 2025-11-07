import React, { useEffect } from 'react';

export interface ToastProps {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  onDismiss: (id: string) => void;
  duration?: number;
}

const Toast: React.FC<ToastProps> = ({ id, type, title, message, onDismiss, duration = 5000 }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss(id);
    }, duration);

    return () => {
      clearTimeout(timer);
    };
  }, [id, duration, onDismiss]);

  const baseClasses = 'w-full max-w-sm p-4 rounded-lg shadow-lg flex items-start space-x-4 animate-fade-in-right';
  const typeClasses = {
    success: 'bg-green-100 dark:bg-green-800 text-green-800 dark:text-green-100',
    error: 'bg-red-100 dark:bg-red-800 text-red-800 dark:text-red-100',
    warning: 'bg-yellow-100 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-100',
    info: 'bg-blue-100 dark:bg-blue-800 text-blue-800 dark:text-blue-100',
  };

  const Icon: React.FC<{ type: ToastProps['type'] }> = ({ type }) => {
    const iconStyle = "w-6 h-6";
    switch (type) {
        case 'success': return <svg className={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>;
        case 'error': return <svg className={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>;
        case 'warning': return <svg className={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>;
        case 'info': return <svg className={iconStyle} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>;
        default: return null;
    }
  };

  return (
    <div className={`${baseClasses} ${typeClasses[type]}`}>
      <Icon type={type}/>
      <div className="flex-1">
        <h4 className="font-bold">{title}</h4>
        <p className="text-sm">{message}</p>
      </div>
      <button onClick={() => onDismiss(id)} className="font-bold p-1 rounded-full hover:bg-black/10">&times;</button>
    </div>
  );
};

export default Toast;
