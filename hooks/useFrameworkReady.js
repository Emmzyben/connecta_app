import { useEffect } from 'react';

export function useFrameworkReady() {
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (!window.frameworkReady) {
        window.frameworkReady = () => {
          const event = new Event('frameworkReady');
          window.dispatchEvent(event);
        };
      }
      window.frameworkReady();
    }
  }, []);
}
