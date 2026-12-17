import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderPage, ok, blocked } from '../../../test/utils';

const api = vi.hoisted(() => ({
  getCampaigns: vi.fn(),
  getAgents: vi.fn(),
  createCampaign: vi.fn(),
  updateCampaign: vi.fn(),
  campaignAction: vi.fn(),
}));
vi.mock('../../../api/voiceCall.service', () => ({ voiceCallAPI: api }));

import VoiceCampaigns from '../VoiceCampaigns';

const agent = { agent_id: 'ag1', name: 'Sunrise Agent' };
const campaign = (over: Record<string, unknown> = {}) => ({
  campaign_id: 'c1', title: 'Spring Launch', agent_id: 'ag1', status: 'draft', auto_mode: 0, auto_delay_sec: 60,
  window_days: '1,2,3,4,5', window_start: '09:00', window_end: '20:00', timezone: 'Asia/Kolkata',
  country_code: '91', max_concurrent: 1, max_attempts: 2, retry_gap_min: 60, call_gap_sec: 5, pause_reason: null,
  stats: { leads: 10, queued: 6, calling: 0, retry: 1, done: 3, failed: 0, dnc: 0, calls: 4, answered: 3, interested: 2, minutes: 7 },
  ...over,
});

beforeEach(() => {
  vi.resetAllMocks();
  localStorage.clear();
  api.getAgents.mockResolvedValue(ok([agent]));
});

describe('VoiceCampaigns', () => {
  it('shows loading placeholders then the empty state', async () => {
    let resolve!: (v: unknown) => void;
    api.getCampaigns.mockReturnValue(new Promise((r) => { resolve = r; }));
    renderPage(<VoiceCampaigns />);
    expect(screen.getAllByLabelText('Loading').length).toBeGreaterThan(0);
    resolve(ok([]));
    expect(await screen.findByText('No campaigns yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create your first campaign' })).toBeInTheDocument();
  });

  it('shows an error state with retry', async () => {
    api.getCampaigns.mockRejectedValueOnce(new Error('x')).mockResolvedValue(ok([campaign()]));
    renderPage(<VoiceCampaigns />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load this page');
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Spring Launch')).toBeInTheDocument();
  });

  it('renders campaign cards with status and progress', async () => {
    api.getCampaigns.mockResolvedValue(ok([campaign({ status: 'paused', pause_reason: 'Monthly call minutes used up.' })]));
    renderPage(<VoiceCampaigns />);
    expect(await screen.findByText('Spring Launch')).toBeInTheDocument();
    expect(screen.getByText('paused')).toBeInTheDocument();
    expect(screen.getByText('Monthly call minutes used up.')).toBeInTheDocument();
    expect(screen.getByText(/10 leads · 2 interested · 7 min/)).toBeInTheDocument();
    expect(screen.getByLabelText('Answered: 3 of 10')).toBeInTheDocument();
  });

  it('switches to the table view and remembers it', async () => {
    api.getCampaigns.mockResolvedValue(ok([campaign()]));
    renderPage(<VoiceCampaigns />);
    await screen.findByText('Spring Launch');
    await userEvent.click(screen.getByRole('button', { name: 'Table view' }));
    expect(screen.getByRole('table', { name: 'Campaigns' })).toBeInTheDocument();
    expect(localStorage.getItem('vc-camp-view')).toBe('table');
  });

  it('shows the plan-locked screen', async () => {
    api.getCampaigns.mockResolvedValue(blocked());
    renderPage(<VoiceCampaigns />);
    expect(await screen.findByText('AI Phone Calling is not in your plan')).toBeInTheDocument();
  });

  it('confirms before starting and then calls the start action', async () => {
    api.getCampaigns.mockResolvedValue(ok([campaign()]));
    api.campaignAction.mockResolvedValue({ data: { success: true, msg: 'Campaign running' } });
    renderPage(<VoiceCampaigns />);
    await userEvent.click(await screen.findByRole('button', { name: 'Start Spring Launch' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Start campaign?')).toBeInTheDocument();
    expect(api.campaignAction).not.toHaveBeenCalled();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Start calling' }));
    await waitFor(() => expect(api.campaignAction).toHaveBeenCalledWith('start', 'c1'));
  });

  it('surfaces the server message when start is refused (minutes cap)', async () => {
    api.getCampaigns.mockResolvedValue(ok([campaign()]));
    api.campaignAction.mockResolvedValue({ data: { success: false, msg: 'Your monthly call minutes are used up.' } });
    renderPage(<VoiceCampaigns />);
    await userEvent.click(await screen.findByRole('button', { name: 'Start Spring Launch' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Start calling' }));
    expect(await screen.findByText('Your monthly call minutes are used up.')).toBeInTheDocument();
  });

  it('disables edit and delete while a campaign is running', async () => {
    api.getCampaigns.mockResolvedValue(ok([campaign({ status: 'running' })]));
    renderPage(<VoiceCampaigns />);
    expect(await screen.findByRole('button', { name: 'Pause Spring Launch' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Edit Spring Launch' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Delete Spring Launch' })).toBeDisabled();
  });

  it('creates a campaign from the dialog', async () => {
    api.getCampaigns.mockResolvedValue(ok([]));
    api.createCampaign.mockResolvedValue({ data: { success: true, msg: 'Campaign created' } });
    renderPage(<VoiceCampaigns />);
    await userEvent.click(await screen.findByRole('button', { name: 'Create your first campaign' }));
    const dialog = await screen.findByRole('dialog');
    const save = within(dialog).getByRole('button', { name: 'Save' });
    expect(save).toBeDisabled();
    await userEvent.type(within(dialog).getByRole('textbox', { name: /Title/ }), 'My Campaign');
    await userEvent.click(save);
    await waitFor(() => expect(api.createCampaign).toHaveBeenCalledTimes(1));
    expect(api.createCampaign.mock.calls[0][0]).toMatchObject({
      title: 'My Campaign', agent_id: 'ag1', window_start: '09:00', window_end: '20:00',
    });
  });
});
