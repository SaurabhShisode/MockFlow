import { useSyncExternalStore } from 'react';

export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    onChange => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
  );
}

/**
 * How many table columns are showing. A detail row must span exactly these:
 * spanning hidden columns takes width away from the visible ones.
 */
export function useColumnCount(phone: number, sm: number, md: number): number {
  const isSm = useMedia('(min-width: 40rem)');
  const isMd = useMedia('(min-width: 48rem)');
  return isMd ? md : isSm ? sm : phone;
}
