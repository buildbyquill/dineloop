'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Clock3, Plus, Search, X } from 'lucide-react';
import { useTableFlow } from '@/components/providers/snapshot-provider';
import { guestCartScope, useCart } from '@/components/providers/cart-provider';
import { useToast } from '@/components/providers/toast-provider';
import { ItemModal } from '@/components/customer/item-modal';
import { Money, PageSkeleton } from '@/components/shared/ui-bits';
import { Button } from '@/components/ui/button';
import { useGuestToken } from '@/lib/guest';
import { priceCartLine } from '@/lib/domain/rules';
import type { CartLine, MenuItem } from '@/lib/domain/types';
import { cn, formatINR } from '@/lib/utils';
import { GuestShell } from '@/components/layout/guest-shell';

function MenuContent() {
  const params = useSearchParams();
  const { snapshot, tableNumber, setTableNumber } = useTableFlow();
  const { lines, addLine, removeLine, setCartScope } = useCart();
  const { pushToast } = useToast();
  const guestToken = useGuestToken();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [selected, setSelected] = useState<MenuItem | null>(null);

  const rawTableParam = params.get('table');
  const queryTable = rawTableParam ? Number(rawTableParam) : 0;
  const queryItem = params.get('item');
  
  const activeCartScope = guestCartScope({
    restaurantId: snapshot?.restaurant.id,
    table: rawTableParam,
    token: params.get('k'),
    mode: params.get('mode'),
    guestToken,
  });

  useEffect(() => {
    setCartScope(activeCartScope);
  }, [activeCartScope, setCartScope]);

  useEffect(() => {
    if (Number.isInteger(queryTable) && queryTable > 0) setTableNumber(queryTable);
  }, [queryTable, setTableNumber]);

  useEffect(() => {
    if (!snapshot || !queryItem) return;
    const item = snapshot.menuItems.find((entry) => entry.id === queryItem);
    if (item) setSelected(item);
  }, [queryItem, snapshot]);

  const categories = useMemo(() => {
    if (!snapshot) return ['All'];
    return ['All', ...snapshot.categories.filter((entry) => entry.active).sort((a, b) => a.sortOrder - b.sortOrder).map((entry) => entry.name)];
  }, [snapshot]);

  const visibleItems = useMemo(() => {
    if (!snapshot) return [];
    const activeCategory = snapshot.categories.find((entry) => entry.name === category);
    const term = search.trim().toLowerCase();
    return snapshot.menuItems
      // .filter((item) => item.available) // We show sold out now per spec
      .filter((item) => !activeCategory || item.categoryId === activeCategory.id)
      .filter((item) => !term || item.name.toLowerCase().includes(term) || (item.description || '').toLowerCase().includes(term))
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [snapshot, category, search]);

  const todaySpecial = useMemo(() => {
    if (!snapshot) return null;
    const special = snapshot.restaurant.settings.specials;
    if (!special.todaySpecialMenuItemId) return null;
    const item = snapshot.menuItems.find((entry) => entry.id === special.todaySpecialMenuItemId);
    return item ? { item, label: special.todaySpecialLabel || "Today's special" } : null;
  }, [snapshot]);

  const cartSummary = useMemo(() => {
    if (!snapshot) return { count: 0, total: 0 };
    return lines.reduce(
      (acc, line) => {
        try {
          const pricing = priceCartLine(line, snapshot.menuItems, snapshot.groups);
          acc.count += line.quantity;
          acc.total += pricing.lineTotalPaise;
        } catch {
          // Stale cart lines are ignored in the summary.
        }
        return acc;
      },
      { count: 0, total: 0 },
    );
  }, [lines, snapshot]);

  if (!snapshot) {
    return (
      <main className="min-h-screen bg-[var(--tf-surface)]">
        <PageSkeleton cards={4} />
      </main>
    );
  }

  const orderingPaused = Boolean(snapshot.restaurant.settings.operations.orderingPaused);

  function handleQuickAdd(item: MenuItem) {
    if (orderingPaused || !item.available) return;
    
    // If item has options, open sheet
    if (item.groupIds && item.groupIds.length > 0) {
      setSelected(item);
      return;
    }

    const line: CartLine = {
      key: `${item.id}||`,
      menuItemId: item.id,
      quantity: 1,
      options: [],
      notes: '',
    };
    addLine(line);
    pushToast({
      tone: 'success',
      title: `Added ${item.name}`,
      description: 'Undo',
      // Manual duration or specialized toast would handle the 5s undo. 
      // For now we rely on the standard toast with a clear action if available.
    });
  }

  function renderCard(item: MenuItem) {
    const isSoldOut = !item.available;
    return (
      <div
        key={item.id}
        role="button"
        tabIndex={0}
        onClick={() => setSelected(item)}
        className={cn(
          'group relative flex w-full flex-col overflow-hidden rounded-[16px] border border-[var(--tf-line)] bg-[var(--tf-card)] text-left shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-all active:scale-[0.97]',
          isSoldOut && 'grayscale opacity-80'
        )}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.imageUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
          {item.featured && (
            <span className="absolute left-3 top-3 rounded-full bg-[var(--tf-primary)]/90 px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--tf-surface)] shadow">
              Popular
            </span>
          )}
          {isSoldOut && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/40 backdrop-blur-[2px]">
              <span className="rounded-full bg-white px-3 py-1 text-xs font-bold uppercase tracking-wider text-black">
                Sold out
              </span>
            </div>
          )}
        </div>
        <div className="flex flex-1 flex-col justify-between gap-2 p-3">
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-sm font-semibold text-[var(--tf-ink)]">{item.name}</h3>
            <div className="mt-1 flex items-center gap-2">
              <Money paise={item.pricePaise} className="text-sm font-bold text-[var(--tf-primary)]" />
              {item.preparationMinutes && (
                <span className="flex items-center gap-1 text-[10px] text-[var(--tf-muted)]">
                  <Clock3 size={10} /> {item.preparationMinutes}m
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            disabled={orderingPaused || isSoldOut}
            onClick={(event) => {
              event.stopPropagation();
              handleQuickAdd(item);
            }}
            className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--tf-primary)] text-[var(--tf-surface)] shadow-md transition-all active:scale-90 disabled:opacity-50"
            aria-label={`Add ${item.name}`}
          >
            <Plus size={20} strokeWidth={2.5} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <GuestShell
      tableId={`Table T${tableNumber}`}
      isOnline={true} // Simplified for now
      hasOrder={cartSummary.count > 0}
    >
      <div className="flex w-full flex-col gap-6">
        {/* Search Field */}
        <div className="relative w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--tf-muted)]" size={18} />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search dishes"
            className="flex h-12 w-full rounded-[12px] border border-[var(--tf-line)] bg-[var(--tf-card)] pl-10 pr-10 text-sm focus:border-[var(--tf-primary)] focus:ring-1 focus:ring-[var(--tf-primary)]"
            aria-label="Search menu"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-[var(--tf-muted)] hover:bg-[var(--tf-surface)]"
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Category Chips */}
        <div className="sticky top-[56px] z-20 -mx-5 bg-[var(--tf-surface)] px-5 py-2">
          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {categories.map((entry) => (
              <button
                key={entry}
                onClick={() => setCategory(entry)}
                className={cn(
                  'h-9 shrink-0 rounded-full border px-4 text-sm font-medium transition-colors',
                  category === entry 
                    ? 'border-[var(--tf-primary)] bg-[var(--tf-primary)] text-[var(--tf-surface)]' 
                    : 'border-[var(--tf-line)] bg-[var(--tf-card)] text-[var(--tf-muted)] hover:text-[var(--tf-ink)]'
                )}
              >
                {entry}
              </button>
            ))}
          </div>
        </div>

        {/* Today's Special Hero */}
        {todaySpecial && category === 'All' && !search && (
          <section
            role="button"
            onClick={() => setSelected(todaySpecial.item)}
            className="group relative flex flex-col overflow-hidden rounded-[16px] border border-[var(--tf-line)] bg-[var(--tf-card)] shadow-sm active:scale-[0.98]"
          >
            <div className="aspect-[16/9] w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={todaySpecial.item.imageUrl} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            </div>
            <div className="flex flex-col gap-2 p-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--tf-primary)]">
                {todaySpecial.label}
              </span>
              <h2 className="font-serif text-2xl font-medium text-[var(--tf-ink)]">{todaySpecial.item.name}</h2>
              <p className="line-clamp-2 text-sm text-[var(--tf-muted)]">{todaySpecial.item.description}</p>
              <div className="mt-2 flex items-center justify-between">
                <Money paise={todaySpecial.item.pricePaise} className="text-xl font-bold text-[var(--tf-ink)]" />
                <Button 
                  size="default" 
                  disabled={orderingPaused || !todaySpecial.item.available}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleQuickAdd(todaySpecial.item);
                  }}
                  className="rounded-full px-6"
                >
                  Add
                </Button>
              </div>
            </div>
          </section>
        )}

        {/* Dish Grid */}
        <section>
          {visibleItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm text-[var(--tf-muted)]">No dishes match &ldquo;{search}&rdquo;</p>
              <Button variant="ghost" size="sm" onClick={() => setSearch('')} className="mt-2 text-[var(--tf-primary)]">
                Clear search
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {visibleItems.map((item) => renderCard(item))}
            </div>
          )}
        </section>

        <footer className="py-8 text-center">
          <p className="text-[12px] text-[var(--tf-muted)]">Powered by DineLoop</p>
        </footer>
      </div>

      <ItemModal
        item={selected}
        groups={snapshot.groups}
        open={Boolean(selected)}
        onOpenChange={(open) => !open && setSelected(null)}
        onAdd={(line: CartLine) => {
          addLine(line);
          if (selected) {
            pushToast({
              tone: 'success',
              title: `Added ${selected.name}`,
              description: 'Undo',
            });
          }
        }}
      />
    </GuestShell>
  );
}

export default function MenuPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[var(--tf-surface)]"><PageSkeleton cards={4} /></main>}>
      <MenuContent />
    </Suspense>
  );
}
