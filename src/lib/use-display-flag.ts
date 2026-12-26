import { useState } from 'react';

export function useDisplayFlag(key: string, fallback: boolean) {
  const [enabled, setEnabled] = useState(() => {
    try {
      const value = localStorage.getItem(key);
      return value === 'on' || (value !== 'off' && fallback);
    } catch {
      return fallback;
    }
  });
  function update(value: boolean) {
    setEnabled(value);
    try {
      localStorage.setItem(key, value ? 'on' : 'off');
    } catch {}
  }
  return [enabled, update] as const;
}
