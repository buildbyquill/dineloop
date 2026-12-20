import { redirect } from 'next/navigation';
import { LandingPage } from '@/components/landing/landing-page';
import { isDemoEntryAllowed } from '@/lib/auth/demo-mode';
import { getAdapter } from '@/lib/data';

export const dynamic = 'force-dynamic';

async function getCompletedVenueName(): Promise<string | null> {
  try {
    const adapter = await getAdapter();
    const snapshot = await adapter.getSnapshot();
    const name = snapshot.restaurant.name.trim();
    return snapshot.restaurant.setupCompleted && name ? name : null;
  } catch {
    return null;
  }
}

export default async function LandingRoute() {
  if (
    isDemoEntryAllowed({
      NODE_ENV: process.env.NODE_ENV,
      NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE,
    })
  ) {
    redirect('/demo');
  }

  return <LandingPage venueName={await getCompletedVenueName()} />;
}
