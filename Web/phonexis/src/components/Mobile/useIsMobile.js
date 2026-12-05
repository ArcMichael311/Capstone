import { useEffect, useState } from 'react';

// Phones (Android / iPhone) get the bottom tab bar instead of the sidebar.
export const MOBILE_QUERY = '(max-width: 768px)';

const matches = () => typeof window !== 'undefined' && Boolean(window.matchMedia?.(MOBILE_QUERY).matches);

export default function useIsMobile() {
  const [isMobile, setIsMobile] = useState(matches);

  useEffect(() => {
    const media = window.matchMedia?.(MOBILE_QUERY);
    if (!media) {
      return undefined;
    }
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, []);

  return isMobile;
}
