import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { SchoolProvider } from './context/SchoolContext';
import { ThemeProvider } from './context/ThemeContext';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <ThemeProvider>
        <SchoolProvider>
          <AuthProvider>
            <ToastProvider>
              <App />
            </ToastProvider>
          </AuthProvider>
        </SchoolProvider>
      </ThemeProvider>
    </React.StrictMode>
  );
} else {
  console.error('Root element not found. Please ensure you have an element with id="root" in your index.html');
}
