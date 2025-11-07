// Fix: Import React to resolve 'Cannot find namespace React' error.
import React, { useState, useLayoutEffect, useCallback } from 'react';

const useFullScreen = (elementRef: React.RefObject<HTMLElement>) => {
  const [isFullScreen, setIsFullScreen] = useState(false);

  const requestFullScreen = useCallback(() => {
    if (elementRef.current) {
      if (elementRef.current.requestFullscreen) {
        elementRef.current.requestFullscreen();
      }
    }
  }, [elementRef]);

  const exitFullScreen = useCallback(() => {
    if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  }, []);

  useLayoutEffect(() => {
    const handleFullScreenChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullScreenChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullScreenChange);
    };
  }, []);

  return { isFullScreen, requestFullScreen, exitFullScreen };
};

export default useFullScreen;