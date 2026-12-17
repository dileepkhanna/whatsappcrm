import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderPage, ok, blocked } from '../../../test/utils';

const api = vi.hoisted(() => ({
  getCampaigns: vi.fn(),
  getLeads: vi.fn(),
  getSources: vi.fn(),
  importCsv: vi.fn(),
  addLead: vi.fn(),
  importPhonebook: vi.fn(),
  deleteLeads: vi.fn(),
  updateSource: vi.fn(),
  regenSource: vi.fn(),
  getPhonebooks: vi.fn(),
}));
vi.mock('../../../api/voiceCall.service', () => ({ voiceCallAPI: api }));

import VoiceLeads from '../VoiceLeads';

const campaigns = [{ campaign_id: 'c1', title: 'Spring Launch' }];
const lead = {
  id: 1, campaign_id: 'c1', name: 'Asha', phone_e164: '+919876543210', email: null, source: 'csv', language: 'te',
  status: 'queued', outcome: null, attempts: 0, next_attempt_at: null, createdAt: '2024-01-01T10:00:00Z',
};

beforeEach(() => {
  vi.resetAllMocks();
  api.getCampaigns.mockResolvedValue(ok(campaigns));
  api.getLeads.mockResolvedValue({ data: { success: true, data: [lead], total: 1 } });
});

describe('VoiceLeads', () => {
  it('shows loading placeholders while campaigns load', () => {
    api.getCampaigns.mockReturnValue(new Promise(() => {}));
    renderPage(<VoiceLeads />);
    expect(screen.getAllByLabelText('Loading').length).toBeGreaterThan(0);
  });

  it('shows the plan-locked screen', async () => {
    api.getCampaigns.mockResolvedValue(blocked());
    renderPage(<VoiceLeads />);
    expect(await screen.findByText('AI Phone Calling is not in your plan')).toBeInTheDocument();
  });

  it('lists leads', async () => {
    renderPage(<VoiceLeads />);
    expect(await screen.findByText('+919876543210')).toBeInTheDocument();
    expect(screen.getByText('Telugu')).toBeInTheDocument();
    expect(screen.getByText('Spring Launch', { selector: 'td' })).toBeInTheDocument();
  });

  it('shows the empty state', async () => {
    api.getLeads.mockResolvedValue({ data: { success: true, data: [], total: 0 } });
    renderPage(<VoiceLeads />);
    expect(await screen.findByText('No leads yet')).toBeInTheDocument();
  });

  it('shows an error state with retry', async () => {
    api.getLeads.mockRejectedValueOnce(new Error('x')).mockResolvedValue({ data: { success: true, data: [lead], total: 1 } });
    renderPage(<VoiceLeads />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this page');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('+919876543210')).toBeInTheDocument();
  });

  it('asks the user to create a campaign first when there are none', async () => {
    api.getCampaigns.mockResolvedValue(ok([]));
    api.getLeads.mockResolvedValue({ data: { success: true, data: [], total: 0 } });
    renderPage(<VoiceLeads />);
    expect(await screen.findByText(/Create a campaign first/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Import CSV' })).toBeDisabled();
  });

  it('imports a CSV: maps columns, requires consent, uploads and shows the report', async () => {
    api.importCsv.mockResolvedValue({
      data: { success: true, msg: 'Import done', data: { imported: 2, duplicates: 0, dnc: 0, invalid: [{ row: 3, reason: 'Invalid phone number' }] } },
    });
    renderPage(<VoiceLeads />);
    await screen.findByText('+919876543210');
    await userEvent.click(screen.getByRole('button', { name: 'Import CSV' }));
    const dialog = await screen.findByRole('dialog');
    const importBtn = within(dialog).getByRole('button', { name: 'Import' });
    expect(importBtn).toBeDisabled();

    const csv = 'Full Name,Mobile,Email\nAsha,9876543210,a@x.com\nRavi,9123456789,r@x.com\nBad,12,b@x.com\n';
    const file = new File([csv], 'leads.csv', { type: 'text/csv' });
    // jsdom's File has no text() in some versions
    if (!file.text) Object.defineProperty(file, 'text', { value: () => Promise.resolve(csv) });
    await userEvent.upload(within(dialog).getByLabelText('Choose CSV file'), file);

    expect(await within(dialog).findByText(/Match your columns \(3 rows found\)/)).toBeInTheDocument();
    // auto-mapped columns appear in the preview
    expect(within(dialog).getByRole('table', { name: 'Import preview' })).toHaveTextContent('9876543210');
    expect(importBtn).toBeDisabled(); // still needs consent
    await userEvent.click(within(dialog).getByRole('checkbox'));
    expect(importBtn).toBeEnabled();
    await userEvent.click(importBtn);

    await waitFor(() => expect(api.importCsv).toHaveBeenCalledTimes(1));
    const form = api.importCsv.mock.calls[0][0] as FormData;
    expect(form.get('campaign_id')).toBe('c1');
    expect(form.get('consent')).toBe('true');
    expect(form.get('file')).toBeInstanceOf(Blob);
    expect(await within(dialog).findByText(/Imported 2/)).toBeInTheDocument();
    expect(within(dialog).getByText(/Row 3: Invalid phone number/)).toBeInTheDocument();
  });

  it('rejects a non-CSV file without calling the API', async () => {
    renderPage(<VoiceLeads />);
    await screen.findByText('+919876543210');
    await userEvent.click(screen.getByRole('button', { name: 'Import CSV' }));
    const dialog = await screen.findByRole('dialog');
    const input = within(dialog).getByLabelText('Choose CSV file') as HTMLInputElement;
    const { fireEvent } = await import('@testing-library/react');
    fireEvent.change(input, { target: { files: [new File(['x'], 'notes.txt', { type: 'text/plain' })] } });
    expect(await screen.findByText('Please choose a .csv file')).toBeInTheDocument();
    expect(api.importCsv).not.toHaveBeenCalled();
  });

  it('adds a lead manually only after consent is given', async () => {
    api.addLead.mockResolvedValue({ data: { success: true, msg: 'Lead added' } });
    renderPage(<VoiceLeads />);
    await screen.findByText('+919876543210');
    await userEvent.click(screen.getByRole('button', { name: 'Add lead' }));
    const dialog = await screen.findByRole('dialog');
    await userEvent.type(within(dialog).getByRole('textbox', { name: /^Phone/ }), '9000011111');
    const btn = within(dialog).getByRole('button', { name: 'Import' });
    expect(btn).toBeDisabled();
    await userEvent.click(within(dialog).getByRole('checkbox'));
    await userEvent.click(btn);
    await waitFor(() => expect(api.addLead).toHaveBeenCalledWith(expect.objectContaining({ campaign_id: 'c1', phone: '9000011111', consent: true })));
  });

  it('sources tab shows webhook URLs, and regenerating needs confirmation', async () => {
    api.getSources.mockResolvedValue(ok([
      { source: 'webhook', url: 'https://x.test/api/voice_call/hook/webhook/u1/tok', campaign_id: null, default_language: null, google_key: '', meta_page_token_set: false },
    ]));
    api.regenSource.mockResolvedValue({ data: { success: true, msg: 'Token regenerated' } });
    renderPage(<VoiceLeads />);
    await screen.findByText('+919876543210');
    await userEvent.click(screen.getByRole('tab', { name: /Lead sources/ }));
    expect(await screen.findByDisplayValue('https://x.test/api/voice_call/hook/webhook/u1/tok')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Regenerate token' }));
    expect(api.regenSource).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'Regenerate' }));
    await waitFor(() => expect(api.regenSource).toHaveBeenCalledWith('webhook'));
  });

  it('sources tab shows an error with retry', async () => {
    api.getSources.mockRejectedValue(new Error('x'));
    renderPage(<VoiceLeads />);
    await screen.findByText('+919876543210');
    await userEvent.click(screen.getByRole('tab', { name: /Lead sources/ }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this page');
  });
});
