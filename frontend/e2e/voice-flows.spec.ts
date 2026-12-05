import { test, expect } from '@playwright/test';
import { setupMock, trackConsole, seedAgent, seedCampaign, seedCall } from './mockApi';

// Runs once per project (desktop 1280x800 and mobile Pixel 5). Every flow also asserts
// that the browser console stayed free of errors.

test.describe('voice calling user flows', () => {
  test('admin saves platform settings', async ({ page }) => {
    const errors = trackConsole(page);
    const state = await setupMock(page, 'admin');
    await page.goto('/admin/voice-calling');

    await expect(page.getByText('AI Phone Calling Settings')).toBeVisible();
    // saved secrets are masked and never placed in the input
    await expect(page.getByText(/Saved \(••••oken\)/)).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Auth token' })).toHaveValue('');

    const sid = page.getByLabel('Account SID');
    await sid.fill('ACnewsid999');
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(page.getByText('Settings saved')).toBeVisible();

    const saved = state.sent.find((s) => s.path === '/api/voice_call/admin/settings');
    expect(saved?.body.twilio_account_sid).toBe('ACnewsid999');
    expect(saved?.body.twilio_auth_token).toBe(''); // blank = keep the stored secret

    // connection test saves first, then reports the result
    await page.getByRole('button', { name: 'Test connection' }).first().click();
    await expect(page.getByText('Connection works').first()).toBeVisible();
    await expect(page.getByText('Connected', { exact: true })).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('user creates a voice agent', async ({ page }) => {
    const errors = trackConsole(page);
    const state = await setupMock(page, 'user');
    await page.goto('/user/voice-agents');

    await expect(page.getByText('No voice agents yet')).toBeVisible();
    await page.getByRole('button', { name: 'Create your first agent' }).click();

    await page.getByLabel('Agent / business name').fill('Sunrise Realty');
    await expect(page.getByText('Hello, this is your AI agent.')).toBeVisible(); // live preview
    await page.getByRole('button', { name: 'Save agent' }).click();

    await expect(page.getByText('Sunrise Realty')).toBeVisible();
    await expect(page.getByRole('button', { name: /Test call/ })).toBeVisible();
    expect(state.sent.find((s) => s.path === '/api/voice_call/agents')?.body.name).toBe('Sunrise Realty');
    expect(errors).toEqual([]);
  });

  test('user imports a CSV of leads', async ({ page }) => {
    const errors = trackConsole(page);
    const state = await setupMock(page, 'user');
    state.agents = [seedAgent()];
    state.campaigns = [seedCampaign()];
    await page.goto('/user/voice-leads');

    await expect(page.getByText('No leads yet')).toBeVisible();
    await page.getByRole('button', { name: 'Import CSV' }).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('button', { name: 'Import', exact: true })).toBeDisabled();

    await dialog.getByLabel('Choose CSV file').setInputFiles({
      name: 'leads.csv',
      mimeType: 'text/csv',
      buffer: Buffer.from('Full Name,Mobile,Email\nAsha,9876543210,a@x.com\nRavi,9123456789,r@x.com\n'),
    });
    await expect(dialog.getByText(/Match your columns \(2 rows found\)/)).toBeVisible();
    await expect(dialog.getByRole('table', { name: 'Import preview' })).toContainText('9876543210');

    await dialog.getByRole('checkbox').check(); // consent
    await dialog.getByRole('button', { name: 'Import', exact: true }).click();
    await expect(dialog.getByText(/Imported 2/)).toBeVisible();

    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByText('+919876543210')).toBeVisible();
    expect(state.sent.some((s) => s.path === '/api/voice_call/leads/import_csv')).toBe(true);
    expect(errors).toEqual([]);
  });

  test('user starts a campaign after confirming', async ({ page }) => {
    const errors = trackConsole(page);
    const state = await setupMock(page, 'user');
    state.agents = [seedAgent()];
    state.campaigns = [seedCampaign()];
    await page.goto('/user/voice-campaigns');

    await expect(page.getByText('Spring Launch')).toBeVisible();
    await expect(page.getByText('draft', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Start Spring Launch' }).click();
    await expect(page.getByRole('dialog').getByText('Start campaign?')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Start calling' }).click();

    await expect(page.getByText('running', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pause Spring Launch' })).toBeVisible();
    expect(state.sent.find((s) => s.path === '/api/voice_call/campaigns/start')?.body).toEqual({ campaign_id: 'camp1' });
    expect(errors).toEqual([]);
  });

  test('user views a call log with its transcript', async ({ page }) => {
    const errors = trackConsole(page);
    const state = await setupMock(page, 'user');
    state.agents = [seedAgent()];
    state.campaigns = [seedCampaign()];
    state.calls = [seedCall()];
    await page.goto('/user/voice-call-logs');

    await expect(page.getByText('Wants a site visit')).toBeVisible();
    await page.getByRole('row', { name: /Asha/ }).click();

    const log = page.getByRole('log', { name: 'Call transcript' });
    await expect(log.getByText('Hello Asha, this is Sunrise Realty.')).toBeVisible();
    await expect(log.getByText('Yes, tell me more.')).toBeVisible();
    await expect(page.getByText(/50 lakhs/)).toBeVisible();

    await page.getByRole('button', { name: 'Close call details' }).click();
    await expect(log).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('plan without AI voice sees the locked screen', async ({ page }) => {
    const errors = trackConsole(page);
    const state = await setupMock(page, 'user');
    state.planAllowed = false;
    await page.goto('/user/voice-agents');
    // The route is gated by the app-wide PlanGuard before the page loads
    await expect(page.getByText(/is not in your plan/).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('list failure shows an error with retry that recovers', async ({ page }) => {
    const state = await setupMock(page, 'user');
    state.agents = [seedAgent()];
    state.failLists = true;
    await page.goto('/user/voice-agents');
    await expect(page.getByText('Could not load agents.')).toBeVisible();
    state.failLists = false;
    await page.getByRole('button', { name: 'Retry' }).click();
    await expect(page.getByText('Sunrise Realty')).toBeVisible();
  });
});
