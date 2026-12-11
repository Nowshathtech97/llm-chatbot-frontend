import { useEffect } from 'react';

/**
 * Calls `handler` when a pointer interaction happens outside the referenced
 * element, or when Escape is pressed. Used to dismiss dropdown menus.
 */
export function useClickOutside(ref, handler, active = true) {
  useEffect(() => {
    if (!active) return undefined;

    function handlePointerDown(event) {
      if (ref.current && !ref.current.contains(event.target)) {
        handler(event);
      }
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        handler(event);
      }
    }

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [ref, handler, active]);
}

export default useClickOutside;
