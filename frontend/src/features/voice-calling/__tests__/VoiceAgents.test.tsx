import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderPage, ok, blocked } from '../../../test/utils';

const api = vi.hoisted(() => ({
  getAgents: vi.fn(),
  createAgent: vi.fn(),
  updateAgent: vi.fn(),
  deleteAgent: vi.fn(),
  duplicateAgent: vi.fn(),
  previewAgent: vi.fn(),
  testCall: vi.fn(),
  getCall: vi.fn(),
}));
vi.mock('../../../api/voiceCall.service', () => ({ voiceCallAPI: api }));

import VoiceAgents from '../VoiceAgents';

const agent = {
  agent_id: 'ag1', name: 'Sunrise Realty', business_context: 'Plots in Hyderabad', goal: 'Qualify buyers',
  questions: ['Budget?', 'Location?'], greeting_en: null, greeting_te: null, default_language: 'en',
  tone: 'friendly', max_duration_sec: 300,
};

beforeEach(() => {
  vi.resetAllMocks();
  api.previewAgent.mockResolvedValue(ok({ greeting: 'Hello from preview', system_prompt: 'SAFETY RULES...' }));
});

describe('VoiceAgents', () => {
  it('shows a loading skeleton while the request is pending', () => {
    api.getAgents.mockReturnValue(new Promise(() => {}));
    renderPage(<VoiceAgents />);
    expect(screen.getByRole('heading', { name: 'Voice Agents' })).toBeInTheDocument();
    expect(screen.queryByText('No voice agents yet')).not.toBeInTheDocument();
  });

  it('shows the empty state with a call to action', async () => {
    api.getAgents.mockResolvedValue(ok([]));
    renderPage(<VoiceAgents />);
    expect(await screen.findByText('No voice agents yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Create your first agent' })).toBeInTheDocument();
  });

  it('shows an error with retry, and recovers on retry', async () => {
    api.getAgents.mockRejectedValueOnce(new Error('network')).mockResolvedValue(ok([agent]));
    renderPage(<VoiceAgents />);
    expect(await screen.findByText('Could not load agents.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Sunrise Realty')).toBeInTheDocument();
  });

  it('lists agents with language chips and question counts', async () => {
    api.getAgents.mockResolvedValue(ok([agent]));
    renderPage(<VoiceAgents />);
    expect(await screen.findByText('Sunrise Realty')).toBeInTheDocument();
    expect(screen.getByText('EN')).toBeInTheDocument();
    expect(screen.getByText('TE')).toBeInTheDocument();
    expect(screen.getByText('2 questions')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Test call/ })).toBeInTheDocument();
  });

  it('shows the plan-locked screen when the plan lacks AI voice', async () => {
    api.getAgents.mockResolvedValue(blocked());
    renderPage(<VoiceAgents />);
    expect(await screen.findByText('AI Phone Calling is not in your plan')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'View plans and upgrade' })).toBeInTheDocument();
  });

  it('creates an agent from the editor', async () => {
    api.getAgents.mockResolvedValue(ok([]));
    api.createAgent.mockResolvedValue({ data: { success: true, msg: 'Agent created' } });
    renderPage(<VoiceAgents />);
    await userEvent.click(await screen.findByRole('button', { name: 'Create your first agent' }));
    const name = await screen.findByRole('textbox', { name: /Agent \/ business name/ });
    const save = screen.getByRole('button', { name: 'Save agent' });
    expect(save).toBeDisabled(); // name is required
    await userEvent.type(name, 'Test Agent');
    expect(save).toBeEnabled();
    // live preview comes from the server
    expect(await screen.findByText('Hello from preview')).toBeInTheDocument();
    await userEvent.click(save);
    await waitFor(() => expect(api.createAgent).toHaveBeenCalledTimes(1));
    expect(api.createAgent.mock.calls[0][0]).toMatchObject({ name: 'Test Agent', default_language: 'en', questions: [] });
  });

  it('asks for confirmation before deleting an agent', async () => {
    api.getAgents.mockResolvedValue(ok([agent]));
    api.deleteAgent.mockResolvedValue({ data: { success: true } });
    renderPage(<VoiceAgents />);
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Sunrise Realty' }));
    expect(api.deleteAgent).not.toHaveBeenCalled();
    await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(api.deleteAgent).toHaveBeenCalledWith('ag1'));
  });

  it('starts a test call and shows the live phase', async () => {
    api.getAgents.mockResolvedValue(ok([agent]));
    api.testCall.mockResolvedValue({ data: { success: true, msg: 'Calling you now', call_id: 'c1' } });
    api.getCall.mockResolvedValue(ok({ call_id: 'c1', status: 'ringing', transcript: [], billed_minutes: null }));
    renderPage(<VoiceAgents />);
    await userEvent.click(await screen.findByRole('button', { name: /Test call/ }));
    await userEvent.click(await screen.findByRole('button', { name: 'Call me' }));
    expect(await screen.findByText('Ringing')).toBeInTheDocument();
    expect(api.testCall).toHaveBeenCalledWith('ag1', '');
  });
});
