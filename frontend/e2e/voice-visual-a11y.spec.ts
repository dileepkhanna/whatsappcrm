import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { setupMock, trackConsole, seedAgent, seedCampaign, seedCall, type MockState } from './mockApi';

/**
 * Screenshots (light + dark) and an axe scan for every voice calling page.
 * Runs on both the desktop and mobile projects. Baselines are created with
 * `npm run e2e:update` and compared on later runs.
 */

interface PageCase {
  name: string;
  path: string;
  mode: 'user' | 'admin';
  /** text that proves the page finished loading with data */
  ready: string | RegExp;
  seed?: (s: MockState) => void;
}

const seedAll = (s: MockState) => {
  s.agents = [seedAgent(), seedAgent({ agent_id: 'ag2', name: 'Telugu Sales', default_language: 'te' })];
  s.campaigns = [
    seedCampaign({ stats: { leads: 10, queued: 6, calling: 0, retry: 1, done: 3, failed: 0, dnc: 0, calls: 4, answered: 3, interested: 2, minutes: 7 } }),
    seedCampaign({ campaign_id: 'camp2', title: 'Auto Ads', status: 'running', auto_mode: 1 }),
    seedCampaign({ campaign_id: 'camp3', title: 'Paused One', status: 'paused', pause_reason: 'Monthly call minutes used up.' }),
  ];
  s.leads = [
    { id: 1, campaign_id: 'camp1', name: 'Asha', phone_e164: '+919876543210', email: null, source: 'csv', language: 'te', status: 'queued', outcome: null, attempts: 0, next_attempt_at: null, createdAt: '2024-01-01T10:00:00Z' },
    { id: 2, campaign_id: 'camp1', name: 'Ravi', phone_e164: '+919123456789', email: null, source: 'meta', language: null, status: 'done', outcome: 'interested', attempts: 1, next_attempt_at: null, createdAt: '2024-01-01T11:00:00Z' },
  ];
  s.calls = [seedCall(), seedCall({ id: 2, call_id: 'call2', status: 'no-answer', outcome: 'no_answer', duration_sec: 0, summary: null, lead_name: 'Ravi', language: 'en' })];
  s.dnc = [{ id: 1, phone_e164: '+919000000000', reason: 'Asked to stop', createdAt: '2024-01-01T10:00:00Z' }];
};

const PAGES: PageCase[] = [
  { name: 'dashboard', path: '/user/voice-dashboard', mode: 'user', ready: 'Calls per day (last 14 days)', seed: seedAll },
  { name: 'agents', path: '/user/voice-agents', mode: 'user', ready: 'Telugu Sales', seed: seedAll },
  { name: 'campaigns', path: '/user/voice-campaigns', mode: 'user', ready: 'Auto Ads', seed: seedAll },
  { name: 'leads', path: '/user/voice-leads', mode: 'user', ready: '+919876543210', seed: seedAll },
  { name: 'call-logs', path: '/user/voice-call-logs', mode: 'user', ready: 'Wants a site visit', seed: seedAll },
  { name: 'usage-dnc', path: '/user/voice-usage', mode: 'user', ready: '+919000000000', seed: seedAll },
  { name: 'admin-settings', path: '/admin/voice-calling', mode: 'admin', ready: 'AI Phone Calling Settings' },
];

async function open(page: Page, c: PageCase, dark: boolean) {
  const errors = trackConsole(page);
  const state = await setupMock(page, c.mode, { dark });
  c.seed?.(state);
  await page.goto(c.path);
  await expect(page.getByText(c.ready).first()).toBeVisible();
  // let charts, fonts and transitions settle
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  return { errors, state };
}

for (const dark of [false, true]) {
  const theme = dark ? 'dark' : 'light';
  test.describe(`${theme} mode`, () => {
    for (const c of PAGES) {
      test(`${c.name}: screenshot, axe scan, no console errors`, async ({ page }) => {
        const { errors } = await open(page, c, dark);

        // the theme really switched
        const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        const lum = bg.match(/\d+/g)!.slice(0, 3).map(Number).reduce((a, b) => a + b, 0) / 3;
        if (dark) expect(lum, `body background ${bg}`).toBeLessThan(90);
        else expect(lum, `body background ${bg}`).toBeGreaterThan(165);

        await expect(page).toHaveScreenshot(`${c.name}-${theme}.png`, {
          fullPage: false,
          mask: [page.locator('[role="status"]')], // toasts
        });

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();
        const summary = results.violations.map((v) => ({
          rule: v.id, impact: v.impact, help: v.help,
          nodes: v.nodes.slice(0, 4).map((n) => `${n.target.join(' ')} :: ${(n.failureSummary || '').split('\n')[1] ?? ''}`),
        }));
        expect(summary, `axe violations on ${c.name} (${theme})`).toEqual([]);
        expect(errors).toEqual([]);
      });
    }
  });
}

test('locked plan screen: axe scan', async ({ page }) => {
  const state = await setupMock(page, 'user');
  state.planAllowed = false;
  await page.goto('/user/voice-agents');
  await expect(page.getByText(/is not in your plan/).first()).toBeVisible();
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});

test('dialogs and drawers: axe scan', async ({ page }) => {
  const state = await setupMock(page, 'user');
  seedAll(state);
  // call detail drawer
  await page.goto('/user/voice-call-logs');
  await page.getByRole('row', { name: /Asha/ }).click();
  await expect(page.getByRole('log', { name: 'Call transcript' })).toBeVisible();
  await page.waitForTimeout(400);
  let r = await new AxeBuilder({ page }).include('.MuiDrawer-paper').withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`), 'call drawer').toEqual([]);

  // campaign dialog
  await page.goto('/user/voice-campaigns');
  await page.getByRole('button', { name: 'New campaign' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.waitForTimeout(400);
  r = await new AxeBuilder({ page }).include('[role="dialog"]').withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`), 'campaign dialog').toEqual([]);

  // agent editor
  await page.goto('/user/voice-agents');
  await page.getByRole('button', { name: 'New agent' }).click();
  await expect(page.getByText('Live preview')).toBeVisible();
  await page.waitForTimeout(400);
  r = await new AxeBuilder({ page }).include('.MuiDrawer-paper').withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`), 'agent editor').toEqual([]);
});
