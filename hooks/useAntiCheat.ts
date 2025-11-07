
import { useState, useEffect, useCallback, useRef } from 'react';
import { ANTI_CHEAT_VIOLATION_LIMIT } from '../constants';

const useAntiCheat = (onViolationLimit: () => void) => {
  const [violations, setViolations] = useState(0);
  const lastViolationTimestamp = useRef(0);

  const triggerViolation = useCallback(() => {
    const now = Date.now();
    // Debounce to prevent multiple events (e.g., blur and visibilitychange) firing for a single user action.
    if (now - lastViolationTimestamp.current > 500) {
      setViolations(v => v + 1);
      lastViolationTimestamp.current = now;
    }
  }, []);

  const handleVisibilityChange = useCallback(() => {
    if (document.hidden) {
      triggerViolation();
    }
  }, [triggerViolation]);

  const handleBlur = useCallback(() => {
    // When the window loses focus (e.g., user switches apps, opens dev tools),
    // document.hasFocus() will be false. This is a robust way to detect focus loss.
    if (!document.hasFocus()) {
        triggerViolation();
    }
  }, [triggerViolation]);

  const preventDefault = useCallback((e: Event) => e.preventDefault(), []);

  useEffect(() => {
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('contextmenu', preventDefault);
    document.addEventListener('copy', preventDefault);
    document.addEventListener('cut', preventDefault);
    document.addEventListener('paste', preventDefault);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('contextmenu', preventDefault);
      document.removeEventListener('copy', preventDefault);
      document.removeEventListener('cut', preventDefault);
      document.removeEventListener('paste', preventDefault);
    };
  }, [handleVisibilityChange, handleBlur, preventDefault]);

  useEffect(() => {
    if (violations >= ANTI_CHEAT_VIOLATION_LIMIT) {
      onViolationLimit();
    }
  }, [violations, onViolationLimit]);

  return { violations, limit: ANTI_CHEAT_VIOLATION_LIMIT };
};

export default useAntiCheat;
