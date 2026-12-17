import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderPage, ok, blocked } from '../../../test/utils';

const api = vi.hoisted(() => ({
  getCalls: vi.fn(),
  getCampaigns: vi.fn(),
  getCall: vi.fn(),
  exportCalls: vi.fn(),
}));
vi.mock('../../../api/voiceCall.service', () => ({ voiceCallAPI: api }));

import VoiceCallLogs from '../VoiceCallLogs';

const row = {
  id: 1, call_id: 'call1', campaign_id: 'c1', is_test: 0, to_number: '+919876543210', status: 'completed',
  language: 'te', duration_sec: 125, billed_minutes: 3, summary: 'Wants a site visit', outcome: 'interested',
  error: null, startedAt: '2024-01-01T10:00:00Z', lead_name: 'Asha',
};
const detail = {
  ...row,
  answers: { 'Budget?': '50 lakhs', 'Location?': null },
  transcript: [
    { role: 'assistant', text: 'Hello Asha, this is Sunrise.', lang: 'te', t: 0 },
    { role: 'user', text: 'Yes, tell me more.', lang: 'te', t: 4 },
  ],
};

beforeEach(() => {
  vi.resetAllMocks();
  api.getCampaigns.mockResolvedValue(ok([{ campaign_id: 'c1', title: 'Spring Launch' }]));
  api.getCalls.mockResolvedValue({ data: { success: true, data: [row], total: 1 } });
});

describe('VoiceCallLogs', () => {
  it('shows a loading skeleton', () => {
    api.getCalls.mockReturnValue(new Promise(() => {}));
    renderPage(<VoiceCallLogs />);
    expect(screen.getByLabelText('Loading')).toBeInTheDocument();
  });

  it('shows the empty state', async () => {
    api.getCalls.mockResolvedValue({ data: { success: true, data: [], total: 0 } });
    renderPage(<VoiceCallLogs />);
    expect(await screen.findByText('No calls yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Go to campaigns' })).toBeInTheDocument();
  });

  it('shows an error state with retry', async () => {
    api.getCalls.mockRejectedValueOnce(new Error('x')).mockResolvedValue({ data: { success: true, data: [row], total: 1 } });
    renderPage(<VoiceCallLogs />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this page');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Wants a site visit')).toBeInTheDocument();
  });

  it('shows the plan-locked screen', async () => {
    api.getCalls.mockResolvedValue(blocked());
    renderPage(<VoiceCallLogs />);
    expect(await screen.findByText('AI Phone Calling is not in your plan')).toBeInTheDocument();
  });

  it('lists calls with status, language, duration and outcome', async () => {
    renderPage(<VoiceCallLogs />);
    expect(await screen.findByText('Asha')).toBeInTheDocument();
    expect(screen.getByText('completed')).toBeInTheDocument();
    expect(screen.getByText('Telugu')).toBeInTheDocument();
    expect(screen.getByText('2m 5s')).toBeInTheDocument();
    expect(screen.getByText('Interested')).toBeInTheDocument();
  });

  it('opens the drawer with a chat transcript, summary and answers', async () => {
    api.getCall.mockResolvedValue(ok(detail));
    renderPage(<VoiceCallLogs />);
    await userEvent.click(await screen.findByText('Asha'));
    const drawer = await screen.findByRole('presentation', {}, { timeout: 3000 }).catch(() => null);
    expect(drawer).not.toBeNull();
    expect(await screen.findByText('Hello Asha, this is Sunrise.')).toBeInTheDocument();
    expect(api.getCall).toHaveBeenCalledWith('call1');
    const log = screen.getByRole('log', { name: 'Call transcript' });
    expect(within(log).getByText('AI agent')).toBeInTheDocument();
    expect(within(log).getByText('Caller')).toBeInTheDocument();
    expect(within(log).getByText('Yes, tell me more.')).toBeInTheDocument();
    expect(screen.getByText('50 lakhs', { exact: false })).toBeInTheDocument();
    expect(screen.getByText(/Not answered/)).toBeInTheDocument();
  });

  it('shows an error inside the drawer when the detail request fails', async () => {
    api.getCall.mockRejectedValue(new Error('x'));
    renderPage(<VoiceCallLogs />);
    await userEvent.click(await screen.findByText('Asha'));
    const alerts = await screen.findAllByRole('alert');
    expect(alerts.some((a) => /Could not load this page/.test(a.textContent || ''))).toBe(true);
  });

  it('shows the failure reason of a failed call', async () => {
    api.getCall.mockResolvedValue(ok({ ...detail, status: 'failed', error: 'Twilio rejected the number', transcript: [] }));
    renderPage(<VoiceCallLogs />);
    await userEvent.click(await screen.findByText('Asha'));
    expect(await screen.findByText('Twilio rejected the number')).toBeInTheDocument();
    expect(screen.getByText('No conversation was recorded.')).toBeInTheDocument();
  });

  it('closes the drawer from the close button', async () => {
    api.getCall.mockResolvedValue(ok(detail));
    renderPage(<VoiceCallLogs />);
    await userEvent.click(await screen.findByText('Asha'));
    await screen.findByText('Hello Asha, this is Sunrise.');
    await userEvent.click(screen.getByRole('button', { name: 'Close call details' }));
    await vi.waitFor(() => expect(screen.queryByText('Hello Asha, this is Sunrise.')).not.toBeInTheDocument());
  });

  it('empty filtered result offers to clear filters', async () => {
    api.getCalls.mockImplementation(async (p: Record<string, unknown>) =>
      p.status ? { data: { success: true, data: [], total: 0 } } : { data: { success: true, data: [row], total: 1 } });
    renderPage(<VoiceCallLogs />);
    await screen.findByText('Asha');
    await userEvent.click(screen.getByRole('combobox', { name: 'Status' }));
    await userEvent.click(await screen.findByRole('option', { name: 'failed' }));
    expect(await screen.findByText('No calls match these filters')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(await screen.findByText('Asha')).toBeInTheDocument();
  });
});
