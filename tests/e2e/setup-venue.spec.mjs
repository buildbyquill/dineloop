import { test, expect } from '@playwright/test';

test('café details include validated venue fields and persist a draft before continuing', async ({ page }) => {
  const login = await page.request.post('/api/auth/login', {
    data: {
      username: 'owner',
      password: process.env.TF_SEED_OWNER_PASSWORD || 'demo-owner-pass',
    },
  });
  expect(login.ok()).toBeTruthy();

  const stateResponse = await page.request.get('/api/state');
  expect(stateResponse.ok()).toBeTruthy();
  const snapshot = await stateResponse.json();
  const mutations = [];

  await page.route('**/api/auth/session', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ authenticated: true, session: { role: 'owner', name: 'Setup Owner' } }),
    });
  });
  await page.route('**/api/state**', async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snapshot) });
  });
  await page.route('**/api/setup/slug**', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ available: true }),
    });
  });
  await page.route('**/api/mutations', async (route) => {
    mutations.push(route.request().postDataJSON());
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snapshot) });
  });

  await page.goto('/setup');
  await expect(page.getByRole('heading', { name: 'Your café' })).toBeVisible();
  await expect(page.getByText('Address available')).toBeVisible();
  await expect(page.getByLabel('Monday opens')).toBeVisible();
  await expect(page.getByLabel('Sunday closed')).toBeVisible();

  await page.getByLabel('Café name').fill('Kaveri Café');
  await page.getByLabel('Street address').fill('14 Market Road');
  await page.getByLabel('City').fill('Bengaluru');
  await page.getByLabel('PIN code').fill('560001');
  await page.getByLabel('GSTIN').fill('27AAPFU0939F1ZV');
  await expect(page.getByText('GSTIN checksum verified.')).toBeVisible();

  await page.getByLabel('Monday opens').fill('08:15');
  await page.getByRole('button', { name: 'Same every day' }).click();
  await expect(page.getByLabel('Sunday opens')).toHaveValue('08:15');
  await page.getByLabel('Monday closes').fill('17:00');
  await page.getByRole('button', { name: 'Copy to all weekdays' }).click();
  await expect(page.getByLabel('Friday closes')).toHaveValue('17:00');

  await page.getByRole('button', { name: 'Save & continue' }).click();
  await expect(page.getByRole('heading', { name: 'Café logo' })).toBeVisible();

  const detailsMutation = mutations.find((mutation) => mutation.type === 'UPDATE_RESTAURANT_PROFILE' && mutation.requireVenueFields);
  expect(detailsMutation?.setupDraft).toBe(true);
  expect(detailsMutation?.profile.city).toBe('Bengaluru');
  expect(detailsMutation?.profile.pin).toBe('560001');
  expect(detailsMutation?.profile.gstin).toBe('27AAPFU0939F1ZV');
  expect(detailsMutation?.profile.hours.sunday.open).toBe('08:15');
  expect(detailsMutation?.profile.hours.friday.close).toBe('17:00');
});
