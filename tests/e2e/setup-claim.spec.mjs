import { test, expect } from '@playwright/test';

test('claim flow shows the done-for-you option only for enabled codes', async ({ page }) => {
  await page.route('**/api/claim/verify', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ ok: true, token: 'verified-claim-token', doneForYouAllowed: true }),
    });
  });
  await page.route('**/api/claim', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'Set-Cookie': 'tf_session=test-session; Path=/; HttpOnly; SameSite=Lax' },
      body: JSON.stringify({
        ok: true,
        redirectTo: '/account/password',
        email: 'owner@example.test',
        name: 'Asha Rao',
        mustChangePassword: true,
        temporaryPassword: 'Tulip-Cloud-84!',
      }),
    });
  });

  await page.goto('/claim');
  await page.getByLabel('Claim code').fill('CAFE-AB12-CD34-EF56');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();
  await expect(page.getByText('Set this up for me')).toBeVisible();

  await page.getByLabel('Your name').fill('Asha Rao');
  await page.getByLabel('Mobile number').fill('9876543210');
  await page.getByLabel('Email (your login)').fill('owner@example.test');
  await page.getByLabel('Set this up for me').check();
  await page.getByRole('button', { name: 'Create my café account' }).click();

  await expect(page.getByText('Tulip-Cloud-84!')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copy login details' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continue to change password' })).toBeVisible();
});

test('claim form gives a clear error for an invalid code', async ({ page }) => {
  await page.route('**/api/claim/verify', async (route) => {
    await route.fulfill({
      status: 400,
      contentType: 'application/json',
      body: JSON.stringify({
        error: { code: 'INVALID_CLAIM', message: 'That code didn’t work. Check it or ask your Syntex Flow contact.' },
      }),
    });
  });

  await page.goto('/claim');
  await page.getByLabel('Claim code').fill('WRONG-CODE');
  await page.getByRole('button', { name: 'Continue' }).click();
  await expect(page.locator('p[role="alert"]')).toContainText('That code didn’t work');
  await expect(page.getByRole('heading', { name: 'Set up your café' })).toBeVisible();
});
