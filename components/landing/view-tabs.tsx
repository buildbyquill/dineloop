'use client';

import { ChartNoAxesCombined, ChefHat, Smartphone } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const views = [
  {
    id: 'guests',
    label: 'Guests',
    icon: Smartphone,
    title: 'Order from the table',
    body: 'Live order tracking, a simple bill with tip, quick requests for water or the bill, and a stamp card that rewards return visits.',
    dark: false,
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    icon: ChefHat,
    title: 'One board, no shouting',
    body: 'A dark, high-contrast board you can read from across the room, with delay flags and a sound alert for new orders.',
    dark: true,
  },
  {
    id: 'owners',
    label: 'Owners',
    icon: ChartNoAxesCombined,
    title: 'Run the whole floor',
    body: 'Orders, tables, menu, QR codes, customers, feedback and analytics in one admin panel, with roles for your team.',
    dark: false,
  },
] as const;

export function ViewTabs() {
  return (
    <Tabs defaultValue="guests" className="w-full">
      <TabsList className="grid w-full grid-cols-3 gap-1 rounded-2xl border-[#E6DACB] bg-[#FFFDF8] p-1 md:w-auto md:inline-flex">
        {views.map((view) => {
          const Icon = view.icon;
          return (
            <TabsTrigger
              key={view.id}
              value={view.id}
              className="min-h-11 gap-2 rounded-xl px-3 text-[13px] font-semibold text-[#5B4E45] data-[state=active]:bg-[#B5421F] data-[state=active]:text-white md:min-h-10 md:text-[14px]"
            >
              <Icon size={15} aria-hidden="true" />
              {view.label}
            </TabsTrigger>
          );
        })}
      </TabsList>

      {views.map((view) => (
        <TabsContent
          key={view.id}
          value={view.id}
          className={cn(
            'mt-4 min-h-[210px] rounded-[20px] border border-[#E6DACB] p-6 md:min-h-[190px] md:rounded-[24px] md:p-8',
            view.dark ? 'border-[#2A1F1A] bg-[#2A1F1A] text-[#F7F1E8]' : 'bg-[#FFFDF8] text-[#2A1F1A]',
          )}
        >
          <h3 className="m-0 font-serif text-[22px] font-medium md:text-[26px]">{view.title}</h3>
          <p className={cn('mt-2 max-w-xl leading-[1.6]', view.dark ? 'text-[#D9CCBA]' : 'text-[#5B4E45]')}>
            {view.body}
          </p>
        </TabsContent>
      ))}
    </Tabs>
  );
}
