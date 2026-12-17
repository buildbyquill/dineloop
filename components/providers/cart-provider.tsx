'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MAX_QUANTITY_PER_ITEM } from '@/lib/domain/rules';
import type { CartLine } from '@/lib/domain/types';

const DEFAULT_SCOPE = 'default';
const STORAGE_PREFIX = 'tf_cart:';

interface CartContextValue {
  lines: CartLine[];
  /** Active cart bucket. Guest pages set this from table/QR/mode. */
  scope: string;
  /** False until localStorage has been read for the active bucket. */
  ready: boolean;
  setCartScope: (scope: string) => void;
  addLine: (line: CartLine) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeLine: (key: string) => void;
  replaceLine: (line: CartLine, previousKey?: string) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

/** Small stable hash so QR tokens are not written verbatim to localStorage keys. */
function hashPart(value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

/**
 * A cart belongs to one table QR (and therefore one visit), not to the device.
 * Non-table channels are scoped to the anonymous guest token so a pickup cart
 * is not inherited by a different browser.
 */
export function guestCartScope({
  restaurantId,
  table,
  token,
  mode,
  guestToken,
}: {
  restaurantId?: string | null;
  table?: string | number | null;
  token?: string | null;
  mode?: string | null;
  guestToken?: string | null;
}): string {
  const restaurant = (restaurantId ?? 'default').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60) || 'default';
  const tableNumber = Number(table);
  const validTable = Number.isInteger(tableNumber) && tableNumber > 0;
  const validMode = mode === 'table' || mode === 'counter' || mode === 'pickup';
  const channel = validTable && (validMode ? mode === 'table' : true)
    ? 'table'
    : validMode
      ? mode
      : 'default';

  if (channel === 'table') {
    const tokenPart =
      typeof token === 'string' && token.trim()
        ? hashPart(token.trim())
        : hashPart(guestToken || 'anon');
    return `${restaurant}|table:${tableNumber}:${tokenPart}`;
  }
  if (channel !== 'default') {
    return `${restaurant}|${channel}:${hashPart(guestToken || 'anon')}`;
  }
  return `${restaurant}|default`;
}

/** Keeps the stored cart inside the per-dish cap across every customization variant. */
function clampLines(lines: CartLine[]): CartLine[] {
  const used = new Map<string, number>();
  return lines.flatMap((line) => {
    const safeQuantity = Number.isFinite(line.quantity) ? Math.floor(line.quantity) : 0;
    const remaining = MAX_QUANTITY_PER_ITEM - (used.get(line.menuItemId) ?? 0);
    if (safeQuantity < 1 || remaining < 1) return [];
    const quantity = Math.min(safeQuantity, remaining);
    used.set(line.menuItemId, (used.get(line.menuItemId) ?? 0) + quantity);
    return [{ ...line, quantity }];
  });
}

function storageKey(scope: string): string {
  return `${STORAGE_PREFIX}${scope}`;
}

function load(scope: string): CartLine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(storageKey(scope));
    return raw ? clampLines(JSON.parse(raw) as CartLine[]) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<{ scope: string; lines: CartLine[]; ready: boolean }>({
    scope: DEFAULT_SCOPE,
    lines: [],
    ready: false,
  });
  const scope = state.scope;

  // Hydrate once after mount, using whichever scope the active page selected.
  useEffect(() => {
    setState((current) => ({ ...current, lines: load(current.scope), ready: true }));
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !state.ready) return;
    window.localStorage.setItem(storageKey(state.scope), JSON.stringify(state.lines));
  }, [state]);

  const setScopedLines = useCallback(
    (updater: (current: CartLine[]) => CartLine[]) => {
      setState((current) =>
        current.scope === scope ? { ...current, lines: updater(current.lines) } : current,
      );
    },
    [scope],
  );

  // Load the target bucket in the same state update as the scope change so a
  // fast tap cannot add an item to the previous table's cart.
  const setCartScope = useCallback((next: string) => {
    const normalized = next.trim() || DEFAULT_SCOPE;
    setState((current) =>
      current.scope === normalized
        ? { ...current, ready: true }
        : { scope: normalized, lines: load(normalized), ready: true },
    );
  }, []);

  const addLine = useCallback(
    (line: CartLine) => {
      setScopedLines((current) => {
        const capped = clampLines(current);
        const used = capped
          .filter((entry) => entry.menuItemId === line.menuItemId)
          .reduce((sum, entry) => sum + entry.quantity, 0);
        const room = MAX_QUANTITY_PER_ITEM - used;
        if (room < 1) return capped;
        const existing = capped.find((entry) => entry.key === line.key);
        if (existing) {
          const extra = Math.min(Math.max(0, Math.floor(line.quantity)), room);
          if (extra < 1) return capped;
          return capped.map((entry) =>
            entry.key === line.key ? { ...entry, quantity: entry.quantity + extra } : entry,
          );
        }
        return [...capped, { ...line, quantity: Math.min(Math.max(1, Math.floor(line.quantity)), room) }];
      });
    },
    [setScopedLines],
  );

  const updateQuantity = useCallback(
    (key: string, quantity: number) => {
      setScopedLines((current) => {
        const capped = clampLines(current);
        if (quantity < 1) return capped.filter((entry) => entry.key !== key);
        const target = capped.find((entry) => entry.key === key);
        if (!target) return capped;
        const others = capped
          .filter((entry) => entry.menuItemId === target.menuItemId && entry.key !== key)
          .reduce((sum, entry) => sum + entry.quantity, 0);
        const allowed = MAX_QUANTITY_PER_ITEM - others;
        if (allowed < 1) return capped.filter((entry) => entry.key !== key);
        return capped.map((entry) =>
          entry.key === key ? { ...entry, quantity: Math.min(Math.floor(quantity), allowed) } : entry,
        );
      });
    },
    [setScopedLines],
  );

  const removeLine = useCallback(
    (key: string) => setScopedLines((current) => current.filter((entry) => entry.key !== key)),
    [setScopedLines],
  );

  const replaceLine = useCallback(
    (line: CartLine, previousKey?: string) => {
      setScopedLines((current) => {
        const matchKey = previousKey || line.key;
        const capped = clampLines(current);
        const others = capped
          .filter((entry) => entry.menuItemId === line.menuItemId && entry.key !== matchKey)
          .reduce((sum, entry) => sum + entry.quantity, 0);
        const allowed = MAX_QUANTITY_PER_ITEM - others;
        if (allowed < 1) return capped.filter((entry) => entry.key !== matchKey);
        const clampedQty = Math.min(Math.max(1, Math.floor(line.quantity)), allowed);
        const duplicateTarget = matchKey !== line.key && capped.some((entry) => entry.key === line.key);
        if (duplicateTarget) {
          return capped
            .filter((entry) => entry.key !== matchKey)
            .map((entry) =>
              entry.key === line.key
                ? { ...entry, quantity: Math.min(entry.quantity + clampedQty, MAX_QUANTITY_PER_ITEM) }
                : entry,
            );
        }
        return capped.map((entry) =>
          entry.key === matchKey ? { ...line, quantity: clampedQty } : entry,
        );
      });
    },
    [setScopedLines],
  );

  const clear = useCallback(() => setScopedLines(() => []), [setScopedLines]);

  const value = useMemo(
    () => ({
      lines: state.lines,
      scope,
      ready: state.ready,
      setCartScope,
      addLine,
      updateQuantity,
      removeLine,
      replaceLine,
      clear,
    }),
    [state.lines, state.ready, scope, setCartScope, addLine, updateQuantity, removeLine, replaceLine, clear],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart must be used inside CartProvider');
  return context;
}
