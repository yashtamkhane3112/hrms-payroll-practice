import { useEffect, useState } from 'react';

// CONCEPT: useDebouncedValue Hook
// What it does: Delays updating a value until after a specified wait time.
// Why we use it: Prevents excessive API calls or computations when user types rapidly.
// Problem it solves: Without debouncing, every keystroke triggers a search/filter request.
// Where else useful: Search inputs, autocomplete, window resize handlers, scroll events.

export function useDebouncedValue<T>(value: T, delay: number = 300): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    // Set a timer to update the debounced value after the delay
    const timer = setTimeout(() => setDebounced(value), delay);

    // CONCEPT: Cleanup function in useEffect
    // What it does: Runs before the next effect execution or on unmount.
    // Why we use it: Clears the previous timer when value changes before delay expires.
    // This ensures only the latest value triggers an update after the delay.
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}