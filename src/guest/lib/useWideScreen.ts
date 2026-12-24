import { useEffect, useState } from 'react';

// The ui-kit AppShell turns its sidebar into a drawer at 768px and below.
const QUERY = '(min-width: 769px)';

/** True on a tablet or laptop: the sidebar then stays open instead of being a drawer. */
export function useWideScreen(): boolean {
  const [wide, setWide] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(QUERY).matches,
  );
  useEffect(() => {
    const media = window.matchMedia?.(QUERY);
    if (!media) return;
    const onChange = () => setWide(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);
  return wide;
}
