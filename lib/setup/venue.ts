import type { OpeningHours } from '@/lib/domain/types';

export const OPENING_DAYS = [
  { key: 'monday', label: 'Monday' },
  { key: 'tuesday', label: 'Tuesday' },
  { key: 'wednesday', label: 'Wednesday' },
  { key: 'thursday', label: 'Thursday' },
  { key: 'friday', label: 'Friday' },
  { key: 'saturday', label: 'Saturday' },
  { key: 'sunday', label: 'Sunday' },
] as const;

export function defaultOpeningHours(): OpeningHours {
  return {
    monday: { open: '09:00', close: '18:00', closed: false },
    tuesday: { open: '09:00', close: '18:00', closed: false },
    wednesday: { open: '09:00', close: '18:00', closed: false },
    thursday: { open: '09:00', close: '18:00', closed: false },
    friday: { open: '09:00', close: '18:00', closed: false },
    saturday: { open: '09:00', close: '18:00', closed: false },
    sunday: { open: '09:00', close: '18:00', closed: false },
    acceptOrdersOnlyDuringOpeningHours: false,
  };
}

export function slugifyCafeName(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

function gstinValue(character: string): number {
  const code = character.charCodeAt(0);
  if (code >= 48 && code <= 57) return code - 48;
  return code - 55;
}

export function gstinCheckCharacter(firstFourteen: string): string {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let sum = 0;
  let factor = 2;
  for (let index = firstFourteen.length - 1; index >= 0; index -= 1) {
    const product = gstinValue(firstFourteen[index]) * factor;
    sum += Math.floor(product / 36) + (product % 36);
    factor = factor === 2 ? 1 : 2;
  }
  return alphabet[(36 - (sum % 36)) % 36];
}

export function isValidGstin(value: string): boolean {
  const gstin = value.trim().toUpperCase();
  return (
    /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9][Z][A-Z0-9]$/.test(gstin) &&
    gstinCheckCharacter(gstin.slice(0, 14)) === gstin[14]
  );
}

export function isValidOpeningHours(value: unknown): value is OpeningHours {
  if (!value || typeof value !== 'object') return false;
  const hours = value as Record<string, unknown>;
  if (typeof hours.acceptOrdersOnlyDuringOpeningHours !== 'boolean') return false;
  return OPENING_DAYS.every(({ key }) => {
    const day = hours[key];
    if (!day || typeof day !== 'object') return false;
    const entry = day as Record<string, unknown>;
    if (typeof entry.closed !== 'boolean') return false;
    if (entry.closed) return true;
    return (
      typeof entry.open === 'string' &&
      typeof entry.close === 'string' &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(entry.open) &&
      /^([01]\d|2[0-3]):[0-5]\d$/.test(entry.close) &&
      entry.open !== entry.close
    );
  });
}
