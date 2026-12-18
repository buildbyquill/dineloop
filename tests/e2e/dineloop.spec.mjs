import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1366', width: 1366, height: 768 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
];

const OWNER_PASSWORD = process.env.TF_SEED_OWNER_PASSWORD || 'demo-owner-pass';
const MANAGER_PASSWORD = process.env.TF_SEED_MANAGER_PASSWORD || 'demo-manager-pass';
const KITCHEN_PASSWORD = process.env.TF_SEED_KITCHEN_PASSWORD || 'demo-kitchen-pass';

const RESTAURANT_PROFILE = {
  name: 'The Olive Kitchen',
  slug: 'olive-kitchen',
  tagline: 'Warm food, unhurried moments.',
  logoText: 'OLIVE',
  address: '18 Olive Street, Indiranagar, Bengaluru',
  phone: '+91 80 4111 2244',
  email: 'hello@olivekitchen.example',
  gstin: '',
};

async function loginAs(page, username, password, expectedPath) {
  await page.goto(`/login?next=${encodeURIComponent(expectedPath)}`);
  await page.fill('input[name="username"]', username);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL((url) => url.pathname.startsWith(expectedPath), {
    timeout: 45_000,
    waitUntil: 'domcontentloaded',
  });
}

async function loginRequest(request, username) {
  const password = username === 'owner'
    ? OWNER_PASSWORD
    : username === 'manager'
      ? MANAGER_PASSWORD
      : KITCHEN_PASSWORD;
  const response = await request.post('/api/auth/login', {
    data: { username, password },
  });
  expect(response.ok(), `staff login failed for ${username}`).toBeTruthy();
}

async function resetState(request) {
  await loginRequest(request, 'owner');
  const response = await request.post('/api/mutations', { data: { type: 'RESET' } });
  expect(response.ok(), 'RESET failed').toBeTruthy();
}

async function completeSetup(request) {
  await loginRequest(request, 'owner');
  const response = await request.post('/api/mutations', {
    data: { type: 'UPDATE_RESTAURANT_PROFILE', profile: RESTAURANT_PROFILE },
  });
  expect(response.ok(), 'restaurant setup failed').toBeTruthy();
}

async function qrUrls(request) {
  const response = await request.get('/api/tables/qr');
  expect(response.ok(), 'QR fetch failed').toBeTruthy();
  const data = await response.json();
  return Object.fromEntries(
    data.items.map((item) => {
      const url = new URL(item.url);
      return [item.tableNumber, `${url.pathname}${url.search}`];
    }),
  );
}

async function prepareVenue(request) {
  await completeSetup(request);
  return qrUrls(request);
}

function tableSearch(url) {
  return new URL(url, 'http://localhost').search;
}

test.describe('DineLoop Browser E2E & Responsive Verification', () => {
  test.beforeEach(async ({ request }) => {
    // Every test starts from the same seed: fresh setup state and fresh QR tokens.
    await resetState(request);
  });

  test('responsive layout has zero horizontal overflow across 375px–1920px viewports', async ({ page, request }) => {
    const tableUrls = await prepareVenue(request);
    const routes = ['/', `/menu/olive-kitchen${tableSearch(tableUrls[7])}`, `/cart${tableSearch(tableUrls[7])}`, '/login'];
    for (const vp of VIEWPORTS) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      for (const route of routes) {
        await page.goto(route, { waitUntil: 'networkidle' });
        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth - window.innerWidth;
        });
        expect(overflow, `Horizontal overflow on ${route} at ${vp.name} (${vp.width}px)`).toBeLessThanOrEqual(1);
      }
    }
  });

  test('post-sign-in browser redirects route owner/manager to /setup or /admin and kitchen to /kitchen', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();

    try {
      // Incomplete setup: owner -> /setup
      await page.goto('/login');
      await page.fill('input[name="username"]', 'owner');
      await page.fill('input[name="password"]', OWNER_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL((url) => url.pathname === '/setup', { timeout: 45_000 });

      // Incomplete setup: manager -> /setup
      await page.goto('/login');
      await page.fill('input[name="username"]', 'manager');
      await page.fill('input[name="password"]', MANAGER_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL((url) => url.pathname === '/setup', { timeout: 45_000 });

      // Kitchen -> /kitchen
      await page.goto('/login');
      await page.fill('input[name="username"]', 'kitchen');
      await page.fill('input[name="password"]', KITCHEN_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL((url) => url.pathname === '/kitchen', { timeout: 45_000 });

      // Mark setup completed via owner mutation
      const ownerLogin = await page.request.post('/api/auth/login', {
        data: { username: 'owner', password: OWNER_PASSWORD },
      });
      expect(ownerLogin.ok()).toBeTruthy();
      const setupSave = await page.request.post('/api/mutations', {
        data: {
          type: 'UPDATE_RESTAURANT_PROFILE',
          profile: RESTAURANT_PROFILE,
        },
      });
      expect(setupSave.ok()).toBeTruthy();

      // Completed setup: owner -> /admin
      await page.goto('/login');
      await page.fill('input[name="username"]', 'owner');
      await page.fill('input[name="password"]', OWNER_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL((url) => url.pathname === '/admin', { timeout: 45_000 });

      // Completed setup: manager -> /admin
      await page.goto('/login');
      await page.fill('input[name="username"]', 'manager');
      await page.fill('input[name="password"]', MANAGER_PASSWORD);
      await page.click('button[type="submit"]');
      await page.waitForURL((url) => url.pathname === '/admin', { timeout: 45_000 });

      // Landing page footer shows completed venue name
      await page.goto('/');
      await expect(page.locator('footer')).toContainText('The Olive Kitchen');
    } finally {
      await context.close();
    }
  });

  test('Table 9 requires its current QR and accepts orders from its valid QR URL', async ({ page, request }) => {
    const tableUrls = await prepareVenue(request);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Scan. Order. Come back.' })).toBeVisible();
    await expect(page.getByText('Guest? Scan the QR code on your table.')).toBeVisible();
    await expect(page.getByRole('link', { name: /Open customer/i })).toHaveCount(0);

    const demoResponse = await page.goto('/demo');
    expect(demoResponse?.status()).toBe(404);

    await page.goto('/cart?table=9');
    await expect(page.getByText('Verify your table before placing the order')).toBeVisible();
    await expect(page.getByText(/Scan the current QR code at your table/i)).toBeVisible();

    await page.goto(tableUrls[9]);
    await expect(page.getByText('Table T9 · Change')).toBeVisible();
    await page.getByLabel('Add Chocolate Brownie').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: /Add to cart/i }).click();

    await page.goto(`/cart${tableSearch(tableUrls[9])}`);
    await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
    await page.getByRole('button', { name: 'Place order' }).click();
    await page.waitForURL(/\/orders\/.+\?table=9&k=[^&]+&placed=1/, { timeout: 20_000 });
  });

  test('complete guest order -> kitchen -> not yet -> admin serve -> customer receive -> cash confirm -> review lifecycle', async ({ browser, request }) => {
    test.setTimeout(300_000);
    const tableUrls = await prepareVenue(request);
    const customerContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const kitchenContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const adminContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });

    const customer = await customerContext.newPage();
    const kitchen = await kitchenContext.newPage();
    const admin = await adminContext.newPage();

    try {
      // 1. Customer opens QR menu for Table 4, searches, customizes, adds to cart
      await customer.goto(tableUrls[4]);
      await expect(customer.getByRole('heading', { name: 'The Olive Kitchen' })).toBeVisible();
      await expect(customer.getByText('Table T4 · Change')).toBeVisible();

      const searchBox = customer.getByLabel('Search menu');
      await searchBox.fill('Margherita');
      await expect(customer.getByText('Margherita Pizza')).toBeVisible();
      await customer.getByLabel('Clear search').click();

      // Open Margherita Pizza modal
      await customer.getByLabel('Add Margherita Pizza').first().click();
      await expect(customer.getByRole('dialog')).toBeVisible();

      // Margherita has optional add-ons only; increase qty to 2 and add a note.
      await customer.getByLabel('Increase quantity').click();
      await customer.fill('#item-notes', 'Light basil');
      await customer.getByRole('button', { name: /Add to cart/i }).click();

      // Toast confirms cart add
      await expect(customer.getByText(/Added 2 × Margherita Pizza/i)).toBeVisible();

      // 2. Cart: edit item line to verify replaceLine fix, add order note, place order
      await customer.goto(`/cart${tableSearch(tableUrls[4])}`);
      await expect(customer.getByRole('heading', { name: 'Your cart' })).toBeVisible();
      await customer.getByRole('button', { name: 'Edit' }).first().click();
      await expect(customer.getByRole('dialog')).toBeVisible();
      await customer.fill('#item-notes', 'Extra crispy crust');
      await customer.getByRole('button', { name: /Save changes/i }).click();
      await expect(customer.getByText('“Extra crispy crust”')).toBeVisible();

      await customer.fill('#order-notes', 'Table near window');
      await customer.getByRole('button', { name: 'Place order' }).click();
      await customer.waitForURL(/\/orders\/.+\?table=4&k=[^&]+&placed=1/, { timeout: 20_000 });

      const orderUrl = new URL(customer.url());
      const orderId = orderUrl.pathname.split('/').pop();
      expect(orderId).toBeTruthy();

      const headingText = await customer.locator('div', { hasText: /^Order #\d+$/ }).first().textContent();
      const orderNumMatch = headingText?.match(/#(\d+)/);
      expect(orderNumMatch).toBeTruthy();
      const orderNum = orderNumMatch[1];

      await expect(customer.getByText(`Your ticket is #${orderNum}`)).toBeVisible();

      // 3. Kitchen logs in to one board (no filters) and moves the ticket New -> Preparing -> Ready
      await loginAs(kitchen, 'kitchen', KITCHEN_PASSWORD, '/kitchen');
      await expect(kitchen.getByRole('button', { name: /^Active \(/ })).toHaveCount(0);
      await expect(kitchen.locator('[data-kitchen-lane="new"]')).toBeVisible();
      await expect(kitchen.locator('[data-kitchen-lane="preparing"]')).toBeVisible();
      await expect(kitchen.locator('[data-kitchen-lane="ready"]')).toBeVisible();

      const ticket = kitchen.locator('article', { hasText: `#${orderNum}` });
      await expect(ticket).toBeVisible();
      await expect(ticket.getByText('Extra crispy crust')).toBeVisible();
      await expect(ticket.getByText('Table near window')).toBeVisible();

      await ticket.getByRole('button', { name: 'Start preparation' }).click();
      await expect(kitchen.locator('[data-kitchen-lane="preparing"]').locator(`[data-order-number="${orderNum}"]`)).toBeVisible();
      await expect(ticket.getByRole('button', { name: 'Mark ready' })).toBeVisible();
      await ticket.getByRole('button', { name: 'Mark ready' }).click();
      await expect(kitchen.locator('[data-kitchen-lane="ready"]').locator(`[data-order-number="${orderNum}"]`)).toBeVisible();
      await expect(ticket.getByText('Ready for service')).toBeVisible();

      // 4. Customer sees Ready prompt, taps "Not yet", then Admin marks Served
      await expect(customer.getByText(`Order #${orderNum} is ready — has it been served?`)).toBeVisible();
      await customer.getByRole('button', { name: 'Not yet' }).click();
      await expect(customer.getByText(/staff have been alerted/i)).toBeVisible();

      await loginAs(admin, 'manager', MANAGER_PASSWORD, '/admin');
      await expect(admin.getByRole('heading', { name: 'Good day, Manager' })).toBeVisible();

      // Verify Admin responsive layout at 375px and 768px without horizontal overflow
      for (const vp of [{ width: 375, height: 812 }, { width: 768, height: 1024 }]) {
        await admin.setViewportSize(vp);
        // Let the responsive layout commit after a desktop -> mobile resize.
        await admin.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))));
        const overflow = await admin.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `Admin overflow at ${vp.width}px`).toBeLessThanOrEqual(1);
      }
      await admin.setViewportSize({ width: 1366, height: 768 });

      const adminCard = admin.locator('article', { hasText: `Order #${orderNum}` }).filter({ has: admin.getByRole('button', { name: 'Mark served' }) });
      await adminCard.getByRole('button', { name: 'Mark served' }).click();

      // 5. Customer confirms "Yes, I've received it"; the tracker fills Ready -> Served -> Received
      await expect(customer.getByText(`Order #${orderNum} — have you received it?`)).toBeVisible();
      await expect(customer.locator('[data-step="ready"]')).toHaveAttribute('data-state', 'complete');
      await expect(customer.locator('[data-step="served"]')).toHaveAttribute('data-state', 'active');
      await customer.getByRole('button', { name: /Yes, I've received it/i }).click();
      await expect(customer.getByText(/Received — thank you!/i).first()).toBeVisible();
      await expect(customer.locator('[data-step="served"]')).toHaveAttribute('data-state', 'complete');
      await expect(customer.locator('[data-step="received"]')).toHaveAttribute('data-state', 'complete');

      // 6. Customer goes to Bill & chooses "Pay cash at reception"
      await customer.goto(`/bill/${orderId}${tableSearch(tableUrls[4])}`);
      await expect(customer.getByRole('heading', { name: 'Pay for your table' })).toBeVisible();
      await customer.getByRole('button', { name: 'Pay cash at reception' }).click();
      await expect(customer.getByText('Cash payment requested').first()).toBeVisible();

      // 7. Admin confirms Cash payment
      await admin.reload();
      await expect(admin.getByRole('heading', { name: /Cash awaiting confirmation/i })).toBeVisible();
      await admin.locator('article', { hasText: 'Table T4' }).getByRole('button', { name: 'Confirm cash received' }).first().click();

      // 8. Customer Bill shows Paid receipt & Review prompt -> submits 5-star review
      await expect(customer.getByRole('heading', { name: 'Payment confirmed' })).toBeVisible();
      await customer.getByLabel('5 stars').click();
      await customer.fill('textarea[placeholder*="What went well"]', 'Fast service and delicious crust!');
      await customer.getByRole('button', { name: 'Submit review' }).click();
      await expect(customer.getByRole('heading', { name: 'Thanks for your review' })).toBeVisible();

      // Admin Feedback page shows the review
      await admin.goto('/admin/feedback');
      await expect(admin.getByText('Fast service and delicious crust!')).toBeVisible();
    } finally {
      await customerContext.close();
      await kitchenContext.close();
      await adminContext.close();
    }
  });

  test('bakery preorder / pickup workflow without a table & admin pickup completion', async ({ browser, request }) => {
    await completeSetup(request);
    const adminContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    const customerContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const kitchenContext = await browser.newContext({ viewport: { width: 1366, height: 768 } });

    const admin = await adminContext.newPage();
    const customer = await customerContext.newPage();
    const kitchen = await kitchenContext.newPage();

    try {
      // 1. Configure bakery with pickup & counter fulfilment (no table required)
      await loginAs(admin, 'manager', MANAGER_PASSWORD, '/admin/settings');
      const res = await admin.request.post('/api/mutations', {
        data: {
          type: 'UPDATE_BUSINESS_PROFILE',
          businessType: 'bakery',
          fulfilmentModes: ['pickup', 'counter'],
        },
      });
      expect(res.ok()).toBeTruthy();

      // 2. Customer opens menu without ?table= and does NOT get forced into selecting a table
      await customer.goto('/menu/olive-kitchen?mode=pickup');
      await expect(customer.getByText('Pickup / preorder')).toBeVisible();
      await expect(customer.getByText('Choose your table before ordering')).toHaveCount(0);

      await customer.getByLabel('Add Chocolate Cake').first().click();
      await customer.getByRole('button', { name: /Add to cart/i }).click();

      // 3. Cart: schedule bakery pickup preorder & place order
      await customer.goto('/cart?mode=pickup');
      await customer.fill('#guest-name', 'Sonia Bakery');
      await customer.getByRole('button', { name: /Schedule pickup \/ Preorder/i }).click();
      // `datetime-local` expects a local wall-clock value. Building it from the
      // UTC ISO string made the time appear ~5.5h in the past on IST machines,
      // so the form correctly rejected it. Format local components instead.
      const future = new Date(Date.now() + 3 * 60 * 60_000);
      const pad = (value) => String(value).padStart(2, '0');
      const futureLocal = `${future.getFullYear()}-${pad(future.getMonth() + 1)}-${pad(future.getDate())}T${pad(future.getHours())}:${pad(future.getMinutes())}`;
      await customer.fill('#pickup-datetime', futureLocal);
      await customer.getByRole('button', { name: 'Place preorder' }).click();
      await customer.waitForURL(/\/orders\/.+\?mode=pickup&placed=1/, { timeout: 30_000 });

      // The preorder badge sits in the same container as the order number, so a
      // container-level exact-text match misses it. Read the number span itself.
      const headingText = await customer.getByText(/^Order #\d+$/).first().textContent();
      const orderNumMatch = headingText?.match(/#(\d+)/);
      expect(orderNumMatch).toBeTruthy();
      const orderNum = orderNumMatch[1];

      await expect(customer.getByText('Preorder').first()).toBeVisible();

      // 4. Kitchen sees Preorder ticket without table number & marks ready
      await loginAs(kitchen, 'kitchen', KITCHEN_PASSWORD, '/kitchen');
      const ticket = kitchen.locator('article', { hasText: `#${orderNum}` });
      await expect(ticket).toBeVisible();
      await expect(ticket.getByText('Preorder')).toBeVisible();
      await ticket.getByRole('button', { name: 'Start preparation' }).click();
      await ticket.getByRole('button', { name: 'Mark ready' }).click();

      // 5. Customer confirms pickup handoff & requests cash payment on standalone order bill
      await expect(customer.getByText(`Order #${orderNum} is ready for pickup`)).toBeVisible();
      await customer.getByRole('button', { name: 'Yes, picked up' }).click();

      const orderId = new URL(customer.url()).pathname.split('/').pop();
      await customer.goto(`/bill/${orderId}?mode=pickup`);
      await expect(customer.getByRole('heading', { name: 'Pay for your order' })).toBeVisible();
      await customer.getByRole('button', { name: 'Pay cash at reception' }).click();
      await expect(customer.getByText('Cash payment requested').first()).toBeVisible();

      // 6. Admin confirms the cash payment for the pickup order
      await admin.goto('/admin');
      await expect(admin.getByRole('heading', { name: 'Cash awaiting confirmation' })).toBeVisible();
      await admin.getByRole('button', { name: 'Confirm cash received' }).first().click();
      await expect(customer.getByRole('heading', { name: 'Payment confirmed' })).toBeVisible();
    } finally {
      await customerContext.close();
      await kitchenContext.close();
      await adminContext.close();
    }
  });
});
