import { useEffect, useState } from 'react';

/** True once `ms` has passed since `key` last changed. Simulates a loading state in the prototype. */
export function useDelay(key: string, ms: number): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setReady(false);
    const id = setTimeout(() => setReady(true), ms);
    return () => clearTimeout(id);
  }, [key, ms]);
  return ready;
}
