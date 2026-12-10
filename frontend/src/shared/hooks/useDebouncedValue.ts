import { useEffect, useState } from "react";

/**
 * The value as it was once it stopped changing for `delayMs`.
 *
 * For text boxes that drive a fetch: the box shows every keystroke,
 * while the fetch only follows the value the user settled on.
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return settled;
}
