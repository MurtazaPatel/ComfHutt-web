/** One small choice someone made, kept in this tab until it closes and never in an account. */
export function visitChoice<T extends string>(key: string, allowed: readonly T[]) {
  let value: T | null | undefined;
  const listeners = new Set<() => void>();
  return {
    get(): T | null {
      if (value === undefined) {
        try {
          const stored = sessionStorage.getItem(key);
          value = allowed.find((item) => item === stored) ?? null;
        } catch {
          value = null;
        }
      }
      return value;
    },
    server: (): T | null => null,
    set(next: T | null): void {
      value = next;
      try {
        if (next) sessionStorage.setItem(key, next);
        else sessionStorage.removeItem(key);
      } catch {
        // Storage can be blocked. The choice then lasts until the page is reloaded.
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    /** For tests: forget what is held in memory, as a reload does. */
    forget(): void { value = undefined; },
  };
}
