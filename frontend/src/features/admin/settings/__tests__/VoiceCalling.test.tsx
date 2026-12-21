import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderPage, ok } from '../../../../test/utils';

const api = vi.hoisted(() => ({
  getAdminSettings: vi.fn(),
  getAdminOverview: vi.fn(),
  getUserNumbers: vi.fn(),
  setUserNumber: vi.fn(),
  saveAdminSettings: vi.fn(),
  testAdminSettings: vi.fn(),
}));
vi.mock('../../../../api/voiceCall.service', () => ({ voiceCallAPI: api }));

import AdminVoiceCalling from '../VoiceCalling';

const settings = {
  twilio_account_sid: 'ACabc', twilio_auth_token: '••••oken', twilio_auth_token_set: true,
  twilio_numbers: ['+15550000001', '+15550000002'],
  openrouter_api_key: '', openrouter_api_key_set: false, openrouter_model: 'openai/gpt-4o-mini',
  eleven_api_key: '••••key1', eleven_api_key_set: true, eleven_voice_en: 'v-en', eleven_voice_te: 'v-te',
  eleven_tts_model_en: 'eleven_flash_v2_5', eleven_tts_model_te: 'eleven_v3', eleven_stt_model: 'scribe_v3',
  global_max_concurrent: 4,
};

beforeEach(() => {
  vi.resetAllMocks();
  api.getAdminSettings.mockResolvedValue(ok(settings));
  api.getUserNumbers.mockResolvedValue(ok({ provider: 'twilio', pool: ['+15550000001'], users: [{ uid: 'u1', name: 'Asha', email: 'asha@x.com', phone: '' }] }));
  api.getAdminOverview.mockResolvedValue(ok({ live_calls: 1, calls_today: 5, total_calls: 50, minutes_this_month: 120 }));
});

describe('Admin Voice Calling settings', () => {
  it('shows a loader while settings load', () => {
    api.getAdminSettings.mockReturnValue(new Promise(() => {}));
    renderPage(<AdminVoiceCalling />);
    expect(screen.getByText('Loading voice calling settings…')).toBeInTheDocument();
  });

  it('shows saved values, masked secrets and status badges', async () => {
    renderPage(<AdminVoiceCalling />);
    expect(await screen.findByDisplayValue('ACabc')).toBeInTheDocument();
    expect(screen.getByText(/Saved \(••••oken\)/)).toBeInTheDocument();
    // only the masked value is shown, never the real secret
    expect(screen.getByLabelText('Auth token')).toHaveValue('••••oken');
    expect(screen.getByLabelText('Auth token')).toHaveAttribute('type', 'password');
    expect(screen.getAllByText('Configured').length).toBe(2); // twilio + elevenlabs
    expect(screen.getByText('Not configured')).toBeInTheDocument(); // openrouter
    expect(screen.getByText('Live calls: 1')).toBeInTheDocument();
    expect(screen.getByText('Minutes this month: 120')).toBeInTheDocument();
  });

  it('reveals and hides a secret field', async () => {
    renderPage(<AdminVoiceCalling />);
    await screen.findByDisplayValue('ACabc');
    await userEvent.click(screen.getByRole('button', { name: 'Show Auth token' }));
    expect(screen.getByLabelText('Auth token')).toHaveAttribute('type', 'text');
    expect(screen.getByRole('button', { name: 'Hide Auth token' })).toBeInTheDocument();
  });

  it('saves the form, sending blank secrets so the server keeps the stored ones', async () => {
    api.saveAdminSettings.mockResolvedValue({ data: { success: true } });
    renderPage(<AdminVoiceCalling />);
    await screen.findByDisplayValue('ACabc');
    await userEvent.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(api.saveAdminSettings).toHaveBeenCalledTimes(1));
    const payload = api.saveAdminSettings.mock.calls[0][0];
    expect(payload.twilio_account_sid).toBe('ACabc');
    expect(payload.twilio_auth_token).toBe('');
    expect(payload.eleven_api_key).toBe('');
    expect(payload.twilio_numbers).toBe('+15550000001\n+15550000002');
    expect(payload.global_max_concurrent).toBe(4);
  });

  it('shows a Connected badge when a provider test passes', async () => {
    api.saveAdminSettings.mockResolvedValue({ data: { success: true } });
    api.testAdminSettings.mockResolvedValue(ok({ twilio: { ok: true, msg: 'Twilio account is active' } }));
    renderPage(<AdminVoiceCalling />);
    await screen.findByDisplayValue('ACabc');
    const card = screen.getByText('TWILIO (phone calls)').closest('div')!.parentElement!.parentElement!;
    await userEvent.click(within(card).getByRole('button', { name: 'Test connection' }));
    expect(await within(card).findByText('Twilio account is active')).toBeInTheDocument();
    expect(within(card).getByText('Connected')).toBeInTheDocument();
    expect(api.testAdminSettings).toHaveBeenCalledWith('twilio');
  });

  it('shows a Failed badge and the error when a provider test fails', async () => {
    api.saveAdminSettings.mockResolvedValue({ data: { success: true } });
    api.testAdminSettings.mockResolvedValue(ok({ openrouter: { ok: false, msg: 'Invalid API key' } }));
    renderPage(<AdminVoiceCalling />);
    await screen.findByDisplayValue('ACabc');
    const card = screen.getByText('OPENROUTER (AI brain)').closest('div')!.parentElement!.parentElement!;
    await userEvent.click(within(card).getByRole('button', { name: 'Test connection' }));
    expect(await within(card).findByText('Invalid API key')).toBeInTheDocument();
    expect(within(card).getByText('Failed')).toBeInTheDocument();
  });

  it('does not run the test when saving first fails', async () => {
    api.saveAdminSettings.mockResolvedValue({ data: { success: false, msg: 'Bad number' } });
    renderPage(<AdminVoiceCalling />);
    await screen.findByDisplayValue('ACabc');
    await userEvent.click(screen.getAllByRole('button', { name: 'Test connection' })[0]);
    await screen.findByText('Bad number');
    expect(api.testAdminSettings).not.toHaveBeenCalled();
  });
});
