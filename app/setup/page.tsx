'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  ImagePlus,
  Table2,
  Upload,
  Utensils,
} from 'lucide-react';
import { DemoBanner } from '@/components/layout/demo-banner';
import { Logo } from '@/components/brand/logo';
import { useTableFlow } from '@/components/providers/snapshot-provider';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Textarea } from '@/components/ui/input';
import { isDemoBannerVisible } from '@/lib/auth/demo-mode';
import type { BusinessType, FulfilmentMode, RestaurantProfile } from '@/lib/domain/types';
import { DEFAULT_THEME } from '@/lib/setup/colors';
import { MENU_CSV_TEMPLATE, parseMenuCsv } from '@/lib/setup/csv';
import { defaultOpeningHours, isValidGstin, isValidOpeningHours, OPENING_DAYS, slugifyCafeName } from '@/lib/setup/venue';
import { cn } from '@/lib/utils';

const steps = [
  { id: 1, label: 'Your café', icon: Table2 },
  { id: 2, label: 'Brand', icon: ImagePlus },
  { id: 3, label: 'Tables & QR', icon: Table2 },
  { id: 4, label: 'Menu', icon: Utensils },
  { id: 5, label: 'Money & rules', icon: Check },
  { id: 6, label: 'Team', icon: ImagePlus },
  { id: 7, label: 'Review', icon: Check },
] as const;

export default function SetupPage() {
  const { snapshot, mutate, role, setRole, tableNumber } = useTableFlow();
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [stepRestored, setStepRestored] = useState(false);
  const restoredForRestaurant = useRef<string | null>(null);
  const [profile, setProfile] = useState<RestaurantProfile | null>(null);
  const [profileReady, setProfileReady] = useState(false);
  const [tableCount, setTableCount] = useState(8);
  const [tableTouched, setTableTouched] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('cafe');
  const [fulfilmentModes, setFulfilmentModes] = useState<FulfilmentMode[]>(['table']);
  const [reviewUrl, setReviewUrl] = useState('');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [slugEdited, setSlugEdited] = useState(false);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const [csv, setCsv] = useState('');
  const [replaceMenu, setReplaceMenu] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [origin, setOrigin] = useState('');
  const logoInput = useRef<HTMLInputElement>(null);
  const csvInput = useRef<HTMLInputElement>(null);

  useEffect(() => setRole('owner'), [setRole]);
  useEffect(() => setOrigin(window.location.origin), []);

  useEffect(() => {
    if (!snapshot) return;
    if (!profile) {
      const { name, slug, tagline, logoText, address, phone, email, gstin, city, pin, description, instagram, fssai, hours } = snapshot.restaurant;
      setProfile({
        name,
        slug,
        tagline,
        logoText,
        address,
        phone,
        email,
        gstin,
        city: city ?? '',
        pin: pin ?? '',
        description: description ?? '',
        instagram: instagram ?? '',
        fssai: fssai ?? '',
        hours: hours && isValidOpeningHours(hours) ? hours : defaultOpeningHours(),
      });
      setBusinessType(snapshot.restaurant.businessType);
      setFulfilmentModes(snapshot.restaurant.fulfilmentModes);
      setReviewUrl(snapshot.restaurant.settings.reviewUrl);
      setWifiSsid(snapshot.restaurant.settings.wifi.ssid);
      setWifiPassword(snapshot.restaurant.settings.wifi.password);
      setProfileReady(true);
    }
    if (!logoUrl && snapshot.restaurant.logoUrl) setLogoUrl(snapshot.restaurant.logoUrl);
    if (!tableTouched) setTableCount(snapshot.tables.length);
  }, [snapshot, profile, logoUrl, tableTouched]);

  // Restore the saved step once per restaurant. Running this on every snapshot
  // poll would read a stale localStorage value and jump the wizard backwards
  // immediately after advancing a step.
  useEffect(() => {
    if (!snapshot || restoredForRestaurant.current === snapshot.restaurant.id) return;
    restoredForRestaurant.current = snapshot.restaurant.id;
    const savedStep = Number(window.localStorage.getItem(`dineloop.setup.step.${snapshot.restaurant.id}`));
    setStep(Number.isInteger(savedStep) && savedStep >= 1 && savedStep <= steps.length ? savedStep : 1);
    setStepRestored(true);
  }, [snapshot]);

  useEffect(() => {
    if (!snapshot || !stepRestored) return;
    window.localStorage.setItem(`dineloop.setup.step.${snapshot.restaurant.id}`, String(step));
  }, [snapshot, step, stepRestored]);

  useEffect(() => {
    if (!profile || !profileReady) return;
    const timer = window.setTimeout(async () => {
      if (profile.name.trim().length < 2 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(profile.slug)) return;
      if (profile.gstin && !isValidGstin(profile.gstin)) return;
      if (profile.pin && !/^\d{6}$/.test(profile.pin)) return;
      if (profile.hours && !isValidOpeningHours(profile.hours)) return;
      const result = await mutate({ type: 'UPDATE_RESTAURANT_PROFILE', role, profile, setupDraft: true });
      if (!result.ok) setError(result.error ?? 'Your draft could not be saved.');
    }, 900);
    return () => window.clearTimeout(timer);
  }, [profile, profileReady, role, mutate]);

  const profileSlug = profile?.slug;
  useEffect(() => {
    if (!profileSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(profileSlug)) {
      setSlugAvailable(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/setup/slug?slug=${encodeURIComponent(profileSlug)}`, { cache: 'no-store' });
        const data = (await response.json()) as { available?: boolean };
        if (!cancelled) setSlugAvailable(response.ok ? data.available === true : null);
      } catch {
        if (!cancelled) setSlugAvailable(null);
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [profileSlug]);

  const parsedMenu = useMemo(() => (csv.trim() ? parseMenuCsv(csv) : null), [csv]);
  const customerTable = snapshot?.tables.find((table) => table.tableNumber === tableNumber);
  const customerUrl =
    origin && customerTable?.active && customerTable.qrToken
      ? `${origin}/menu/${profile?.slug ?? snapshot?.restaurant.slug ?? 'olive-kitchen'}?table=${tableNumber}&k=${encodeURIComponent(customerTable.qrToken)}`
      : '';

  async function run(label: string, mutation: Parameters<typeof mutate>[0]) {
    setBusy(label);
    setError('');
    setMessage('');
    const result = await mutate(mutation);
    setBusy(null);
    if (!result.ok) {
      setError(result.error ?? `${label} could not be saved.`);
      return false;
    }
    setMessage(`${label} saved.`);
    return true;
  }

  async function saveDetails() {
    if (!profile) return;
    if (profile.name.trim().length < 2 || profile.name.trim().length > 50) {
      setError('Café name must be 2–50 characters.');
      return;
    }
    if (profile.tagline.length > 60) {
      setError('Tagline must be 60 characters or fewer.');
      return;
    }
    if (!profile.address.trim() || !profile.city?.trim() || !/^\d{6}$/.test(profile.pin ?? '')) {
      setError('Enter the street address, city and six-digit PIN code.');
      return;
    }
    if (fulfilmentModes.length === 0) {
      setError('Choose at least one way for guests to order.');
      return;
    }
    if (slugAvailable !== true) {
      setError(slugAvailable === false ? 'That web address is already in use. Choose another slug.' : 'Wait for the web address check to finish.');
      return;
    }
    if (profile.gstin && !isValidGstin(profile.gstin)) {
      setError('Enter a valid GSTIN, including its checksum.');
      return;
    }
    if (!profile.hours || !isValidOpeningHours(profile.hours)) {
      setError('Set valid opening hours for all seven days.');
      return;
    }
    if (reviewUrl && !/^https?:\/\/[^\s]+$/i.test(reviewUrl)) {
      setError('Enter a valid Google review link starting with https://.');
      return;
    }
    const saved = await run('Café details', {
      type: 'UPDATE_RESTAURANT_PROFILE',
      role,
      profile,
      setupDraft: true,
      requireVenueFields: true,
    });
    if (!saved) return;
    const businessSaved = await run('Business type', { type: 'UPDATE_BUSINESS_PROFILE', role, businessType, fulfilmentModes });
    if (!businessSaved) return;
    const settingsSaved = await run('Guest preferences', {
      type: 'UPDATE_SETTINGS',
      role,
      settings: {
        ...snapshot!.restaurant.settings,
        reviewUrl,
        wifi: {
          ...snapshot!.restaurant.settings.wifi,
          enabled: Boolean(wifiSsid.trim()),
          ssid: wifiSsid.trim(),
          password: wifiPassword,
        },
      },
    });
    if (!settingsSaved) return;
    setStep(2);
  }

  async function saveAndFinishLater() {
    if (!profile) return;
    const result = await mutate({ type: 'UPDATE_RESTAURANT_PROFILE', role, profile, setupDraft: true });
    if (!result.ok) {
      setError(result.error ?? 'Your setup draft could not be saved.');
      return;
    }
    const businessResult = await mutate({ type: 'UPDATE_BUSINESS_PROFILE', role, businessType, fulfilmentModes });
    if (!businessResult.ok) {
      setError(businessResult.error ?? 'Your business details could not be saved.');
      return;
    }
    const settingsResult = await mutate({
      type: 'UPDATE_SETTINGS',
      role,
      settings: {
        ...snapshot!.restaurant.settings,
        reviewUrl,
        wifi: {
          ...snapshot!.restaurant.settings.wifi,
          enabled: Boolean(wifiSsid.trim()),
          ssid: wifiSsid.trim(),
          password: wifiPassword,
        },
      },
    });
    if (!settingsResult.ok) {
      setError(settingsResult.error ?? 'Your guest preferences could not be saved.');
      return;
    }
    router.push('/admin');
  }

  async function saveTableLayout() {
    if (!Number.isInteger(tableCount) || tableCount < 1 || tableCount > 60) {
      setError('Choose between 1 and 60 tables.');
      return;
    }
    const saved = await run('Table layout', { type: 'SET_TABLE_COUNT', role, count: tableCount, setupDraft: true });
    if (saved) setStep(4);
  }

  async function uploadLogo(file: File) {
    setError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setError('Choose a PNG, JPEG or WebP logo.');
      return;
    }
    if (file.size > 2_000_000) {
      setError('Logo must be under 2 MB before resizing.');
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 256;
      const context = canvas.getContext('2d');
      if (!context) {
        setError('This browser cannot resize the logo.');
        URL.revokeObjectURL(objectUrl);
        return;
      }
      context.fillStyle = '#FFFFFF';
      context.fillRect(0, 0, 256, 256);
      const scale = Math.min(256 / image.width, 256 / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      context.drawImage(image, (256 - width) / 2, (256 - height) / 2, width, height);
      setLogoUrl(canvas.toDataURL('image/png'));
      setMessage('Logo resized and ready to save.');
      URL.revokeObjectURL(objectUrl);
    };
    image.onerror = () => {
      setError('The logo could not be opened.');
      URL.revokeObjectURL(objectUrl);
    };
    image.src = objectUrl;
  }

  async function saveBranding() {
    const saved = await run('Branding', {
      type: 'UPDATE_BRANDING',
      role,
      logoUrl,
      theme: snapshot?.restaurant.theme ?? DEFAULT_THEME,
      themePreset: snapshot?.restaurant.themePreset ?? 'neutral',
      setupDraft: true,
    });
    if (saved) setStep(3);
  }

  async function readCsv(file: File) {
    setError('');
    if (file.size > 1_500_000) {
      setError('Menu CSV must be under 1.5 MB.');
      return;
    }
    setCsv(await file.text());
  }

  async function saveMenu() {
    if (!csv.trim()) {
      setError('Upload a CSV or paste menu rows first.');
      return;
    }
    if (!parsedMenu || parsedMenu.errors.length > 0) {
      setError('Fix the CSV errors shown below before importing.');
      return;
    }
    const saved = await run('Menu', { type: 'IMPORT_MENU', role, csv, mode: replaceMenu ? 'replace' : 'merge', setupDraft: true });
    if (saved) setStep(5);
  }

  function downloadTemplate() {
    downloadFile(`${profile?.slug ?? 'cafe'}-menu-template.csv`, MENU_CSV_TEMPLATE, 'text/csv;charset=utf-8');
  }

  function exportSetup() {
    if (!snapshot) return;
    const config = {
      exportedAt: new Date().toISOString(),
      restaurant: snapshot.restaurant,
      tables: snapshot.tables,
      categories: snapshot.categories,
      groups: snapshot.groups,
      menuItems: snapshot.menuItems,
      settings: snapshot.restaurant.settings,
      menuCsv: csv || undefined,
    };
    downloadFile(`${snapshot.restaurant.slug}-setup.json`, JSON.stringify(config, null, 2), 'application/json');
  }

  const demoVisible = isDemoBannerVisible({
    NODE_ENV: process.env.NODE_ENV,
    NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE,
  });

  if (!snapshot || !profile) {
    return <main className="min-h-screen bg-surface p-8 text-sm text-muted">Loading café setup…</main>;
  }

  return (
    <main className="min-h-screen bg-surface pb-16">
      <DemoBanner compact />
      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Link href={demoVisible ? '/demo' : '/admin'} className="inline-flex items-center gap-1 text-xs font-semibold text-muted hover:text-ink">
              <ArrowLeft size={14} /> {demoVisible ? 'Back to demo home' : 'Back to admin'}
            </Link>
            <div className="mt-3 flex items-center gap-3">
              <Logo variant="mark" theme="auto" size={36} />
              <h1 className="text-3xl font-semibold tracking-tight text-ink">Café setup</h1>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
              Build your café profile and menu. Your progress is saved as you work, so you can finish setup later.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => void saveAndFinishLater()}>Save and finish later</Button>
            <Button variant="secondary" onClick={exportSetup}><Download size={16} /> Export setup</Button>
          </div>
        </div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <section className="min-w-0">
            <div className="mb-4 rounded-xl border border-line bg-card p-4">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-semibold text-ink">Step {step} of 7</span>
                <span className="text-muted">About {Math.max(2, (7 - step) * 2)} minutes left</span>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface" role="progressbar" aria-label="Setup progress" aria-valuenow={step} aria-valuemin={1} aria-valuemax={7}>
                <div className="h-full rounded-full bg-forest transition-[width]" style={{ width: `${(step / steps.length) * 100}%` }} />
              </div>
            </div>

            <nav className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-7" aria-label="Setup steps">
              {steps.map((item) => {
                const Icon = item.icon;
                const active = step === item.id;
                const done = step > item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    onClick={() => setStep(item.id)}
                    className={cn(
                      'flex min-h-14 items-center gap-2 rounded-card border px-3 text-left text-xs font-semibold transition-colors',
                      active ? 'border-forest bg-forest text-white' : done ? 'border-success/30 bg-success/10 text-success' : 'border-line bg-card text-muted hover:bg-card',
                    )}
                  >
                    <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', active ? 'bg-card/15' : 'bg-surface')}>
                      {done ? <Check size={15} /> : <Icon size={15} />}
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {message && <p className="mt-5 rounded-xl bg-success/10 px-4 py-3 text-sm font-semibold text-success">{message}</p>}
            {error && <p className="mt-5 rounded-xl bg-terracotta/10 px-4 py-3 text-sm text-terracotta" role="alert">{error}</p>}

            <div className="mt-6">
          {step === 1 && (
            <Card className="p-5 md:p-7">
              <SectionTitle title="Your café" description="Add the details guests need to find you, visit, and place an order." />
              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <Field label="Café name" htmlFor="cafe-name">
                  <Input id="cafe-name" value={profile.name} maxLength={50} required onChange={(event) => {
                    const name = event.target.value;
                    setProfile({ ...profile, name, ...(!slugEdited ? { slug: slugifyCafeName(name) } : {}) });
                  }} />
                </Field>
                <Field label="Web address" htmlFor="cafe-slug" hint="Lowercase letters, numbers and hyphens.">
                  <Input id="cafe-slug" value={profile.slug} maxLength={60} required onChange={(event) => {
                    setSlugEdited(true);
                    setProfile({ ...profile, slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') });
                  }} />
                  <p className={`mt-1 text-xs ${slugAvailable === true ? 'text-success' : slugAvailable === false ? 'text-terracotta' : 'text-muted'}`} aria-live="polite">
                    {slugAvailable === true ? 'Address available' : slugAvailable === false ? 'Address already in use' : 'Checking address…'}
                  </p>
                </Field>
                <Field label="Tagline" htmlFor="cafe-tagline" hint={`${profile.tagline.length}/60 characters`}>
                  <Input id="cafe-tagline" value={profile.tagline} maxLength={60} onChange={(event) => setProfile({ ...profile, tagline: event.target.value })} />
                  <div className="mt-2 flex flex-wrap gap-2">
                    {['Slow mornings, good coffee', 'Fresh, simple, made today', 'Come hungry. Leave happy.'].map((sample) => (
                      <button key={sample} type="button" className="rounded-full border border-line px-2.5 py-1 text-xs text-muted hover:text-ink" onClick={() => setProfile({ ...profile, tagline: sample })}>
                        {sample}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Business type" htmlFor="business-type">
                  <select id="business-type" className="tf-input mt-1.5 w-full" value={businessType} onChange={(event) => {
                    const nextType = event.target.value as BusinessType;
                    setBusinessType(nextType);
                    setFulfilmentModes(nextType === 'restaurant' ? ['table'] : nextType === 'bakery' ? ['pickup'] : ['counter']);
                  }}>
                    <option value="cafe">Café</option>
                    <option value="restaurant">Restaurant</option>
                    <option value="bakery">Bakery</option>
                  </select>
                </Field>
                <div className="sm:col-span-2">
                  <Label>How guests can order</Label>
                  <div className="mt-2 flex flex-wrap gap-3">
                    {([
                      ['table', 'Table QR'],
                      ['counter', 'Counter'],
                      ['pickup', 'Pickup or preorder'],
                    ] as const).map(([mode, label]) => (
                      <label key={mode} className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink">
                        <input
                          type="checkbox"
                          checked={fulfilmentModes.includes(mode)}
                          onChange={(event) => setFulfilmentModes((current) =>
                            event.target.checked
                              ? [...current, mode]
                              : current.filter((entry) => entry !== mode),
                          )}
                          className="h-4 w-4 accent-[rgb(var(--tf-primary))]"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </div>
                <Field label="Short description" htmlFor="cafe-description" className="sm:col-span-2" hint={`${(profile.description ?? '').length}/140 characters`}>
                  <Textarea id="cafe-description" value={profile.description ?? ''} maxLength={140} rows={2} onChange={(event) => setProfile({ ...profile, description: event.target.value })} />
                </Field>
                <Field label="Street address" htmlFor="cafe-address">
                  <Input id="cafe-address" value={profile.address} required onChange={(event) => setProfile({ ...profile, address: event.target.value })} />
                </Field>
                <Field label="City" htmlFor="cafe-city">
                  <Input id="cafe-city" value={profile.city ?? ''} required onChange={(event) => setProfile({ ...profile, city: event.target.value })} />
                </Field>
                <Field label="PIN code" htmlFor="cafe-pin" hint="Six digits">
                  <Input id="cafe-pin" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={profile.pin ?? ''} required onChange={(event) => setProfile({ ...profile, pin: event.target.value.replace(/\D/g, '') })} />
                </Field>
                <div className="flex items-end">
                  <a
                    className="mb-1 text-sm font-semibold text-forest underline-offset-2 hover:underline"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([profile.address, profile.city, profile.pin].filter(Boolean).join(', '))}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Check address in Maps
                  </a>
                </div>
                <Field label="Public phone" htmlFor="cafe-phone">
                  <Input id="cafe-phone" type="tel" value={profile.phone} placeholder="+91 …" onChange={(event) => setProfile({ ...profile, phone: event.target.value })} />
                </Field>
                <Field label="Instagram handle" htmlFor="cafe-instagram" hint="Without the @">
                  <Input id="cafe-instagram" value={profile.instagram ?? ''} maxLength={30} onChange={(event) => setProfile({ ...profile, instagram: event.target.value.replace(/^@/, '') })} />
                </Field>
                <Field label="Google review link" htmlFor="cafe-review-url">
                  <Input id="cafe-review-url" type="url" value={reviewUrl} placeholder="https://maps.google.com/…" onChange={(event) => setReviewUrl(event.target.value)} />
                </Field>
                <Field label="GSTIN" htmlFor="cafe-gstin" hint="Add this to show GST on bills.">
                  <Input id="cafe-gstin" value={profile.gstin} maxLength={15} autoCapitalize="characters" aria-invalid={Boolean(profile.gstin && !isValidGstin(profile.gstin))} onChange={(event) => setProfile({ ...profile, gstin: event.target.value.toUpperCase() })} />
                </Field>
                {profile.gstin && (
                  <p className={`text-xs sm:col-span-2 ${isValidGstin(profile.gstin) ? 'text-success' : 'text-terracotta'}`}>
                    {isValidGstin(profile.gstin) ? 'GSTIN checksum verified.' : 'Check the GSTIN format and final checksum character.'}
                  </p>
                )}
                <Field label="FSSAI licence number" htmlFor="cafe-fssai">
                  <Input id="cafe-fssai" value={profile.fssai ?? ''} maxLength={20} onChange={(event) => setProfile({ ...profile, fssai: event.target.value })} />
                </Field>
                <Field label="Wi-Fi network name" htmlFor="cafe-wifi-name">
                  <Input id="cafe-wifi-name" value={wifiSsid} maxLength={120} onChange={(event) => setWifiSsid(event.target.value)} />
                </Field>
                <Field label="Wi-Fi password" htmlFor="cafe-wifi-password" hint="Only shown to guests seated at a table.">
                  <Input id="cafe-wifi-password" type="password" value={wifiPassword} maxLength={120} onChange={(event) => setWifiPassword(event.target.value)} />
                </Field>
              </div>

              <div className="mt-7">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-ink">Opening hours</h3>
                    <p className="mt-1 text-xs text-muted">Set each day, or copy one schedule across the week.</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => {
                      const hours = profile.hours ?? defaultOpeningHours();
                      setProfile({
                        ...profile,
                        hours: {
                          monday: { ...hours.monday },
                          tuesday: { ...hours.monday },
                          wednesday: { ...hours.monday },
                          thursday: { ...hours.monday },
                          friday: { ...hours.monday },
                          saturday: { ...hours.monday },
                          sunday: { ...hours.monday },
                          acceptOrdersOnlyDuringOpeningHours: hours.acceptOrdersOnlyDuringOpeningHours,
                        },
                      });
                    }}>Same every day</Button>
                    <Button size="sm" variant="secondary" onClick={() => {
                      const hours = profile.hours ?? defaultOpeningHours();
                      setProfile({ ...profile, hours: { ...hours, tuesday: { ...hours.monday }, wednesday: { ...hours.monday }, thursday: { ...hours.monday }, friday: { ...hours.monday } } });
                    }}>Copy to all weekdays</Button>
                  </div>
                </div>
                <div className="mt-3 overflow-x-auto rounded-xl border border-line">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="bg-surface text-xs text-muted"><tr><th className="px-3 py-2">Day</th><th className="px-3 py-2">Open</th><th className="px-3 py-2">Close</th><th className="px-3 py-2">Closed</th></tr></thead>
                    <tbody className="divide-y divide-line">
                      {OPENING_DAYS.map(({ key, label }) => {
                        const hours = profile.hours ?? defaultOpeningHours();
                        const day = hours[key];
                        return (
                          <tr key={key}>
                            <th className="px-3 py-2 font-medium text-ink">{label}</th>
                            <td className="px-3 py-2"><Input type="time" aria-label={`${label} opens`} value={day.open} disabled={day.closed} onChange={(event) => setProfile({ ...profile, hours: { ...hours, [key]: { ...day, open: event.target.value } } })} /></td>
                            <td className="px-3 py-2"><Input type="time" aria-label={`${label} closes`} value={day.close} disabled={day.closed} onChange={(event) => setProfile({ ...profile, hours: { ...hours, [key]: { ...day, close: event.target.value } } })} /></td>
                            <td className="px-3 py-2"><input type="checkbox" aria-label={`${label} closed`} checked={day.closed} onChange={(event) => setProfile({ ...profile, hours: { ...hours, [key]: { ...day, closed: event.target.checked } } })} className="h-4 w-4 accent-[rgb(var(--tf-primary))]" /></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <label className="mt-3 flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={profile.hours?.acceptOrdersOnlyDuringOpeningHours ?? false}
                    onChange={(event) => setProfile({
                      ...profile,
                      hours: { ...(profile.hours ?? defaultOpeningHours()), acceptOrdersOnlyDuringOpeningHours: event.target.checked },
                    })}
                    className="h-4 w-4 accent-[rgb(var(--tf-primary))]"
                  />
                  Accept orders only during opening hours
                </label>
              </div>

              <StepActions onNext={() => void saveDetails()} busy={busy !== null} />
            </Card>
          )}

          {step === 2 && (
            <Card className="p-5 md:p-7">
              <SectionTitle title="Café logo" description="Upload a logo shown across the menu, admin and bill. No colour analysis is needed." />
              <div className="mt-6 grid gap-6 md:grid-cols-[220px_1fr]">
                <div>
                  <div className="flex h-44 items-center justify-center overflow-hidden rounded-card border border-line bg-card">
                    {logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logoUrl} alt="Uploaded café logo" className="h-full w-full object-contain p-3" />
                    ) : (
                      <span className="text-2xl font-bold tracking-widest text-forestText">{profile.logoText.slice(0, 4) || 'LOGO'}</span>
                    )}
                  </div>
                  <input
                    ref={logoInput}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void uploadLogo(file);
                    }}
                  />
                  <Button variant="secondary" className="mt-3 w-full" onClick={() => logoInput.current?.click()}>
                    <ImagePlus size={16} /> Upload logo
                  </Button>
                  {logoUrl && (
                    <Button variant="ghost" size="sm" className="mt-2 w-full" onClick={() => setLogoUrl('')}>
                      Remove logo
                    </Button>
                  )}
                </div>

                <div className="rounded-card border border-line bg-surface p-5 text-sm leading-relaxed text-muted">
                  <div className="text-base font-semibold text-ink">Brand presets, two appearances</div>
                  <p className="mt-2">
                    DineLoop starts with a neutral platform identity. Pick a restaurant, café or bakery brand preset later in Settings → Appearance. The logo is resized locally to 256px and stored with your setup — no image is sent to an external service.
                  </p>
                  <p className="mt-3">
                    Use the <strong className="text-ink">appearance control</strong> in the top bar to switch light, dark or system mode. The whole interface updates without a reload.
                  </p>
                </div>
              </div>

              <StepActions onBack={() => setStep(1)} onNext={() => void saveBranding()} busy={busy === 'Branding'} />
            </Card>
          )}

          {step === 3 && (
            <Card className="p-5 md:p-7">
              <SectionTitle title="Tables and QR" description="Choose how many tables you have. Each table gets its own secure QR link." />
              <div className="mt-6 max-w-sm">
                <Field label="Number of tables" htmlFor="table-count" hint="Choose between 1 and 60.">
                  <Input id="table-count" type="number" min={1} max={60} value={tableCount} onChange={(event) => { setTableCount(Number(event.target.value)); setTableTouched(true); }} />
                </Field>
              </div>
              <div className="mt-5 rounded-xl bg-surface p-4 text-sm">
                <div className="font-semibold text-ink">Guest menu link</div>
                <div className="mt-1 break-all text-muted">{customerUrl || 'Save your table layout to generate a verified QR link.'}</div>
                <Button size="sm" variant="ghost" className="mt-2" disabled={!customerUrl} onClick={() => void navigator.clipboard?.writeText(customerUrl)}>
                  <Copy size={13} /> Copy link
                </Button>
              </div>
              <StepActions onBack={() => setStep(2)} onNext={() => void saveTableLayout()} busy={busy === 'Table layout'} />
            </Card>
          )}

          {step === 4 && (
            <Card className="p-5 md:p-7">
              <SectionTitle title="Menu upload" description="Use the CSV template. Add an Image URL per dish so cards show real food photos; prices are rupees and modifiers are added to the item price." />
              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Button variant="secondary" onClick={downloadTemplate}><Download size={16} /> Download template</Button>
                <input
                  ref={csvInput}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void readCsv(file);
                  }}
                />
                <Button variant="secondary" onClick={() => csvInput.current?.click()}><Upload size={16} /> Upload CSV</Button>
                <span className="text-xs text-muted">or paste rows below</span>
              </div>

              <div className="mt-4">
                <Label htmlFor="menu-csv">Menu CSV</Label>
                <Textarea
                  id="menu-csv"
                  className="min-h-52 font-mono text-xs"
                  value={csv}
                  onChange={(event) => setCsv(event.target.value)}
                  placeholder={MENU_CSV_TEMPLATE.split('\n').slice(0, 3).join('\n')}
                />
              </div>

              {parsedMenu && (
                <div className="mt-5 rounded-card border border-line bg-card p-4">
                  <div className="flex flex-wrap items-center gap-3 text-sm font-semibold text-ink">
                    <span>{parsedMenu.items.length} items</span>
                    <span className="text-muted">·</span>
                    <span>{parsedMenu.categories.length} categories</span>
                    <span className="text-muted">·</span>
                    <span>{parsedMenu.items.reduce((sum, item) => sum + item.groups.length, 0)} customization groups</span>
                  </div>
                  {parsedMenu.errors.length > 0 && (
                    <ul className="mt-3 space-y-1 text-xs text-terracotta">
                      {parsedMenu.errors.slice(0, 8).map((entry) => <li key={`${entry.row}-${entry.message}`}>Row {entry.row}: {entry.message}</li>)}
                    </ul>
                  )}
                  {parsedMenu.warnings.length > 0 && (
                    <ul className="mt-3 space-y-1 text-xs text-muted">
                      {parsedMenu.warnings.slice(0, 5).map((entry) => <li key={entry}>{entry}</li>)}
                    </ul>
                  )}
                  {parsedMenu.errors.length === 0 && parsedMenu.items.length > 0 && (
                    <div className="mt-4 overflow-x-auto">
                      <table className="w-full min-w-[520px] text-left text-xs">
                        <thead className="border-b border-line text-muted"><tr><th className="py-2">Image</th><th>Category</th><th>Item</th><th>Price</th><th>Prep</th><th>Options</th></tr></thead>
                        <tbody className="divide-y divide-line">
                          {parsedMenu.items.slice(0, 6).map((item) => (
                            <tr key={`${item.category}-${item.name}`}>
                              <td className="py-2">
                                {item.imageUrl ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img src={item.imageUrl} alt="" className="h-9 w-9 rounded-lg border border-line object-cover" />
                                ) : <span className="text-muted">—</span>}
                              </td>
                              <td className="text-muted">{item.category}</td>
                              <td className="font-semibold text-ink">{item.name}</td>
                              <td className="text-ink">₹{(item.pricePaise / 100).toFixed(0)}</td>
                              <td className="text-muted">{item.preparationMinutes ? `${item.preparationMinutes}m` : '—'}</td>
                              <td className="text-muted">{item.groups.length}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              <label className="mt-5 flex items-start gap-3 rounded-xl border border-line bg-surface p-4 text-sm">
                <input
                  type="checkbox"
                  checked={replaceMenu}
                  onChange={(event) => setReplaceMenu(event.target.checked)}
                  className="mt-1 h-4 w-4 accent-[rgb(var(--tf-primary))]"
                />
                <span>
                  <span className="font-semibold text-ink">Replace the current menu</span>
                  <span className="mt-1 block text-xs text-muted">Uncheck to add to the existing menu. Historical orders are always preserved as inactive archive rows.</span>
                </span>
              </label>

              <StepActions onBack={() => setStep(3)} onNext={() => void saveMenu()} busy={busy === 'Menu'} nextLabel="Import menu" />
            </Card>
          )}

          {step === 5 && (
            <Card className="p-5 md:p-7">
              <SectionTitle title="Money and rules" description="Payment settings and tax rules will be configured in this step." />
              <p className="mt-4 rounded-xl bg-surface p-4 text-sm text-muted">Defaults remain unchanged for now. You can continue and revisit this step when money and rules setup is enabled.</p>
              <StepActions onBack={() => setStep(4)} onNext={() => setStep(6)} nextLabel="Skip for now" />
            </Card>
          )}

          {step === 6 && (
            <Card className="p-5 md:p-7">
              <SectionTitle title="Team" description="Invite managers and kitchen staff after your café account is ready." />
              <p className="mt-4 rounded-xl bg-surface p-4 text-sm text-muted">Team account setup is optional. Continue now and add staff later from Admin Settings.</p>
              <StepActions onBack={() => setStep(5)} onNext={() => setStep(7)} nextLabel="Skip for now" />
            </Card>
          )}

          {step === 7 && (
            <Card className="p-5 md:p-7">
              <SectionTitle title="Setup overview" description="Review your café profile and open the guest menu, admin, or kitchen." />
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <LaunchCard href={customerUrl || null} title="Guest menu" description="Open the table menu with the current QR token." />
                <LaunchCard href="/admin" title="Admin" description="Orders, table requests, menu and analytics." />
                <LaunchCard href="/kitchen" title="Kitchen" description="Live preparation display." />
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button onClick={exportSetup}><Download size={16} /> Download setup file</Button>
                <Button variant="secondary" onClick={() => setStep(1)}>Edit setup again</Button>
              </div>
            </Card>
          )}
            </div>
          </section>

          <aside className="sticky top-6 hidden lg:block" aria-label="Live café preview">
            <SetupPreview profile={profile} logoUrl={logoUrl} businessType={businessType} />
          </aside>
        </div>

        {demoVisible && (
          <p className="mt-8 text-xs text-muted">
            Demo mode: role switching is not authentication. For production use, add Supabase Auth, RLS-verified staff membership, and a real logo/asset upload path.
          </p>
        )}
      </div>
      <button type="button" className="fixed bottom-4 right-4 z-30 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-white shadow-elevated lg:hidden" onClick={() => setShowMobilePreview(true)}>
        Preview
      </button>
      {showMobilePreview && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 p-3 lg:hidden" role="dialog" aria-modal="true" aria-label="Café preview">
          <div className="max-h-[85vh] w-full overflow-y-auto rounded-2xl bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-semibold text-ink">Live preview</h2>
              <Button variant="ghost" onClick={() => setShowMobilePreview(false)}>Close</Button>
            </div>
            <SetupPreview profile={profile} logoUrl={logoUrl} businessType={businessType} />
          </div>
        </div>
      )}
    </main>
  );
}

function SectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div>
      <h2 className="text-xl font-semibold text-ink">{title}</h2>
      <p className="mt-1 text-sm text-muted">{description}</p>
    </div>
  );
}

function Field({ label, htmlFor, hint, className, children }: { label: string; htmlFor?: string; hint?: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function SetupPreview({
  profile,
  logoUrl,
  businessType,
}: {
  profile: RestaurantProfile;
  logoUrl: string;
  businessType: BusinessType;
}) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-ink">Live preview</h2>
        <span className="text-xs text-muted">Guest view</span>
      </div>
      <div className="mx-auto max-w-[240px] rounded-[30px] border-[7px] border-ink/80 bg-white p-3 shadow-elevated">
        <div className="mx-auto mb-3 h-1 w-12 rounded-full bg-ink/20" />
        <div className="flex items-center gap-2">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
          ) : (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-forest text-xs font-bold text-white">{profile.logoText.slice(0, 3) || 'CAF'}</span>
          )}
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-ink">{profile.name || 'Your café'}</p>
            <p className="truncate text-[10px] text-muted">{businessType}</p>
          </div>
        </div>
        <div className="mt-3 rounded-xl bg-[#F5F0E8] p-3">
          <p className="text-sm font-semibold leading-snug text-ink">{profile.tagline || 'Your welcome message goes here.'}</p>
          <p className="mt-1 text-[10px] text-muted">{profile.city || 'City'}{profile.pin ? ` · ${profile.pin}` : ''}</p>
        </div>
        <div className="mt-3 space-y-2">
          <div className="h-16 rounded-xl bg-[#F5F0E8] p-2">
            <div className="h-7 w-12 rounded-lg bg-forest/15" />
            <div className="mt-2 h-2 w-24 rounded bg-ink/15" />
          </div>
          <div className="h-16 rounded-xl bg-[#F5F0E8] p-2">
            <div className="h-7 w-12 rounded-lg bg-forest/15" />
            <div className="mt-2 h-2 w-20 rounded bg-ink/15" />
          </div>
        </div>
        <div className="mt-3 rounded-full bg-forest px-3 py-2 text-center text-[10px] font-semibold text-white">View menu</div>
      </div>
      <p className="mt-3 text-center text-xs text-muted">Changes are saved as you work.</p>
    </div>
  );
}

function StepActions({
  onBack,
  onNext,
  busy,
  nextLabel = 'Save & continue',
}: {
  onBack?: () => void;
  onNext: () => void;
  busy?: boolean;
  nextLabel?: string;
}) {
  return (
    <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
      {onBack ? <Button variant="ghost" onClick={onBack}>Back</Button> : <span />}
      <Button onClick={onNext} disabled={busy}>{busy ? 'Saving…' : nextLabel} <ArrowRight size={16} /></Button>
    </div>
  );
}

function LaunchCard({ href, title, description }: { href: string | null; title: string; description: string }) {
  const content = (
    <>
      <div className="text-sm font-semibold text-ink">{title}</div>
      <p className="mt-1 text-xs text-muted">{href ? description : 'Save an active table to generate its verified QR link.'}</p>
    </>
  );
  return href ? (
    <Link href={href} className="rounded-card border border-line bg-card p-5 transition-colors hover:border-forest/40">
      {content}
    </Link>
  ) : (
    <div className="rounded-card border border-line bg-card p-5">{content}</div>
  );
}

function downloadFile(name: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(url);
}
