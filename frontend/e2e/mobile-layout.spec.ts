import { expect, test, type Page } from '@playwright/test';

const stages = ['ORDERED', 'AT_SUPPLIER', 'CHINA_WAREHOUSE', 'IN_TRANSIT', 'ARRIVED', 'DELIVERED'];
const totals = { goods: 10, units: 20, landedCost: '100.00', revenue: '300.00', profit: '200.00', margin: '66.67' };

async function expectNoHorizontalOverflow(page: Page) {
  const size = await page.evaluate(() => ({ width: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
  expect(size.scroll).toBeLessThanOrEqual(size.width + 1);
}

test('Home Screen metadata and manifest are available before sign-in', async ({ page, request }) => {
  const response = await request.get('/manifest.webmanifest', { maxRedirects: 0 });
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('manifest+json');
  const manifest = await response.json();
  expect(manifest).toMatchObject({ name: 'WonderImport', start_url: '/dashboard', display: 'standalone' });
  expect((await request.get(manifest.icons[0].src)).status()).toBe(200);
  await page.goto('/login');
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', '/wonderimport-logo-transparent.png');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/);
  await expectNoHorizontalOverflow(page);
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  expect(await page.getByLabel('Email', { exact: true }).evaluate((input) => parseFloat(getComputedStyle(input).fontSize))).toBeGreaterThanOrEqual(16);
});

for (const colorScheme of ['light', 'dark'] as const) {
  test(`dashboard and touch navigation fit the phone (${colorScheme})`, async ({ page, context, baseURL }, testInfo) => {
    // This placeholder only lets the local page render; every API request is intercepted below.
    // It does not authenticate against Supabase or the real API.
    await context.addCookies([{ name: 'sb-mobile-layout-auth-token', value: 'layout-fixture', url: baseURL! }]);
    const unexpected: string[] = [];
    await page.route('**/api/**', async (route) => {
      const path = new URL(route.request().url()).pathname;
      const responses: Record<string, unknown> = {
        '/api/auth/me': { data: { id: 'mobile-fixture', authId: 'mobile-fixture', name: 'Papa_Sam', email: 'mobile@example.test', role: 'ADMIN' } },
        '/api/settings/pricing': { data: { defaultExchangeRate: '1.887', priceMultiplier: '3', baseCurrency: 'GHS', sourceCurrency: 'CNY', updatedAt: null, updatedBy: null } },
        '/api/dashboard/summary': { data: {
          period: { key: 'all', from: null, to: null, label: 'All time', definition: 'By order date.' },
          totals: { ...totals, inTransit: { goods: 10, units: 20, landedCost: '100.00' }, checkInMissing: 0 },
          pipeline: stages.map((status) => ({ ...totals, status, goods: status === 'IN_TRANSIT' ? 10 : 0, checkInMissing: 0 })),
          recent: [], leadingClients: { revenue: [], profit: [], items: [], namedClients: 0 }, unassigned: null,
        } },
      };
      if (route.request().method() !== 'GET' || !responses[path]) {
        unexpected.push(`${route.request().method()} ${path}`);
        await route.fulfill({ status: 501, json: { error: { code: 'TEST_UNEXPECTED_REQUEST' } } });
        return;
      }
      await route.fulfill({ json: responses[path] });
    });
    await page.emulateMedia({ colorScheme });
    await page.goto('/dashboard');
    await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: /Company default exchange rate/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /In transit: 10 goods/ })).toBeVisible();
    await expectNoHorizontalOverflow(page);
    await page.screenshot({ path: testInfo.outputPath(`dashboard-${colorScheme}.png`), fullPage: true });

    const mobileNav = page.getByRole('button', { name: 'Open navigation' });
    if ((page.viewportSize()?.width ?? 0) < 768) {
      await mobileNav.tap();
      const dialog = page.getByRole('dialog', { name: 'Main navigation' });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('link', { name: 'Goods', exact: true })).toBeVisible();
      await dialog.getByRole('button', { name: 'Close navigation' }).tap();
      await expect(dialog).not.toBeVisible();
    } else {
      const settings = page.getByRole('navigation', { name: 'Main', exact: true }).getByRole('link', { name: 'Settings', exact: true });
      await settings.scrollIntoViewIfNeeded();
      await expect(settings).toBeInViewport({ ratio: 1 });
    }
    await page.getByRole('button', { name: 'User menu for Papa Sam' }).tap();
    await expect(page.getByRole('menu', { name: 'Your account' })).toBeVisible();
    await expect(page.getByText('Welcome, Papa Sam', { exact: false }).last()).toBeVisible();
    await expectNoHorizontalOverflow(page);
    expect(unexpected).toEqual([]);
  });
}
